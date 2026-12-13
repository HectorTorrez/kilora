import { createApiClient } from "@kilora/contracts";
import { createServerFn } from "@tanstack/react-start";

const fallbackMessage = "No se pudo completar la solicitud. Intenta de nuevo.";
const ssrBaseUrl = "http://kilora.invalid";

const serverGet = createServerFn({ method: "GET" })
	.validator((path: string) => {
		if (!path.startsWith("/api/v1/")) throw new Error("Ruta inválida");
		return path;
	})
	.handler(async ({ data: path }) => {
		const { appendResponseHeader, getRequest } = await import(
			"@tanstack/react-start/server"
		);
		const request = getRequest();
		const response = await fetch(
			new URL(
				path,
				process.env.API_INTERNAL_URL ||
					import.meta.env.VITE_API_URL ||
					request.url,
			),
			{ headers: { cookie: request.headers.get("cookie") || "" } },
		);
		const setCookies =
			typeof response.headers.getSetCookie === "function"
				? response.headers.getSetCookie()
				: (() => {
						const header = response.headers.get("set-cookie");
						return header ? [header] : [];
					})();
		for (const cookie of setCookies) {
			appendResponseHeader("set-cookie", cookie);
		}
		return {
			status: response.status,
			body: response.status === 204 ? "" : await response.text(),
			contentType: response.headers.get("content-type"),
		};
	});

async function ssrFetch(input: RequestInfo | URL) {
	const url = new URL(input instanceof Request ? input.url : String(input));
	const { status, body, contentType } = await serverGet({
		data: url.pathname + url.search,
	});
	const headers = new Headers();
	if (status !== 204 && contentType) {
		headers.set("content-type", contentType);
	}
	return new Response(status === 204 ? null : body, {
		status,
		headers,
	});
}

const devFetch: typeof fetch = async (input, init) => {
	const { breakUiFetch } = await import("@/lib/break-ui/interceptor");
	return breakUiFetch(input, init);
};

export const api = import.meta.env.SSR
	? createApiClient(ssrBaseUrl, ssrFetch)
	: createApiClient(
			import.meta.env.VITE_API_URL ?? "",
			import.meta.env.DEV ? devFetch : undefined,
		);

export class ApiError extends Error {
	constructor(
		message: string,
		readonly status: number,
	) {
		super(message);
	}
}

export function apiError(
	error: { error?: string } | undefined,
	status = 0,
): ApiError {
	return new ApiError(error?.error ?? fallbackMessage, status);
}

export function unwrap<T>(result: {
	data?: T;
	error?: { error?: string };
	response: Response;
}): T {
	if (result.error || !result.response.ok) {
		throw apiError(result.error, result.response.status);
	}
	return result.data as T;
}

export function errorMessage(error: unknown): string {
	if (typeof error === "string" && error) return error;
	return error instanceof Error && error.message
		? error.message
		: fallbackMessage;
}

export const isNotFound = (error: unknown) =>
	error instanceof ApiError && error.status === 404;
