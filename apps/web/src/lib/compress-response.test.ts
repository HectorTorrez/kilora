import assert from "node:assert/strict";
import { test } from "node:test";
import { brotliDecompressSync, gunzipSync } from "node:zlib";
import { compressResponse, pickEncoding } from "./compress-response.ts";

const html = `<!doctype html>${"<p>Kilora</p>".repeat(500)}`;

const requestWith = (acceptEncoding?: string, method = "GET") =>
	new Request("http://localhost/", {
		method,
		headers: acceptEncoding ? { "accept-encoding": acceptEncoding } : {},
	});
const page = (headers: Record<string, string> = {}) =>
	new Response(html, {
		status: 201,
		headers: { "content-type": "text/html; charset=utf-8", ...headers },
	});

test("prefers brotli and respects disabled encodings", () => {
	assert.equal(pickEncoding("gzip, deflate, br, zstd"), "br");
	assert.equal(pickEncoding("gzip, br;q=0"), "gzip");
	assert.equal(pickEncoding("identity"), null);
	assert.equal(pickEncoding(null), null);
});

test("compresses html and keeps its contents, status and cookies", async () => {
	for (const [encoding, decode] of [
		["br", brotliDecompressSync],
		["gzip", gunzipSync],
	] as const) {
		const original = page({ "content-length": String(html.length) });
		original.headers.append("set-cookie", "a=1");
		original.headers.append("set-cookie", "b=2");
		const response = compressResponse(requestWith(encoding), original);
		const body = Buffer.from(await response.arrayBuffer());
		assert.equal(response.status, 201);
		assert.equal(response.headers.get("content-encoding"), encoding);
		assert.equal(response.headers.get("content-length"), null);
		assert.deepEqual(response.headers.getSetCookie(), ["a=1", "b=2"]);
		assert.ok(body.length < html.length / 5);
		assert.equal(decode(body).toString(), html);
	}
});

test("flushes each streamed chunk without waiting for the end", async () => {
	let finish = () => {};
	const stream = new ReadableStream({
		start(controller) {
			controller.enqueue(new TextEncoder().encode(html));
			finish = () => controller.close();
		},
	});
	const response = compressResponse(
		requestWith("br"),
		new Response(stream, { headers: { "content-type": "text/html" } }),
	);
	const reader = response.body?.getReader();
	const first = await reader?.read();
	assert.ok(first?.value?.length);
	finish();
	while (!(await reader?.read())?.done);
});

test("leaves streams, images, HEAD and encoded responses untouched", () => {
	const untouched = [
		[requestWith("br"), page({ "content-type": "text/event-stream" })],
		[requestWith("br"), page({ "content-type": "image/png" })],
		[requestWith("br"), page({ "content-encoding": "gzip" })],
		[requestWith("br", "HEAD"), page()],
	] as const;
	for (const [request, response] of untouched)
		assert.equal(compressResponse(request, response), response);
});
