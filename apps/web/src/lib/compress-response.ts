import { Readable, type Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream as NodeReadableStream } from "node:stream/web";
import { constants, createBrotliCompress, createGzip } from "node:zlib";

const COMPRESSIBLE =
	/^(text\/(?!event-stream)|application\/(json|javascript|xml|manifest\+json)|image\/svg\+xml)/;

type Encoding = "br" | "gzip";

export function pickEncoding(header: string | null): Encoding | null {
	const accepted = new Set(
		(header ?? "")
			.toLowerCase()
			.split(",")
			.map((part) => part.trim().split(";"))
			.filter(([, quality]) => !/^\s*q=0(\.0+)?$/.test(quality ?? ""))
			.map(([name]) => name.trim()),
	);
	if (accepted.has("br")) return "br";
	if (accepted.has("gzip")) return "gzip";
	return null;
}

function createCompressor(encoding: Encoding): Transform {
	if (encoding === "gzip")
		return createGzip({ level: 6, flush: constants.Z_SYNC_FLUSH });
	return createBrotliCompress({
		flush: constants.BROTLI_OPERATION_FLUSH,
		params: {
			[constants.BROTLI_PARAM_QUALITY]: 4,
			[constants.BROTLI_PARAM_MODE]: constants.BROTLI_MODE_TEXT,
		},
	});
}

export function compressResponse(
	request: Request,
	response: Response,
): Response {
	const type = response.headers.get("content-type") ?? "";
	if (
		!response.body ||
		request.method === "HEAD" ||
		response.headers.has("content-encoding") ||
		!COMPRESSIBLE.test(type)
	)
		return response;

	const headers = new Headers(response.headers);
	headers.append("vary", "Accept-Encoding");
	const encoding = pickEncoding(request.headers.get("accept-encoding"));
	let body: BodyInit = response.body;
	if (encoding) {
		const compressor = createCompressor(encoding);
		const source = Readable.fromWeb(response.body as NodeReadableStream);
		pipeline(source, compressor).catch(() => undefined);
		headers.set("content-encoding", encoding);
		headers.delete("content-length");
		body = Readable.toWeb(compressor) as unknown as ReadableStream;
	}
	return new Response(body, {
		status: response.status,
		statusText: response.statusText,
		headers,
	});
}
