import { resolveBreakUiGet } from "./fixtures";
import { getBreakUiMode } from "./mode";

export async function breakUiFetch(
	input: RequestInfo | URL,
	init?: RequestInit,
): Promise<Response> {
	const mode = getBreakUiMode();
	if (mode === "demo") {
		return fetch(input, init);
	}

	const method = (
		init?.method ?? (input instanceof Request ? input.method : "GET")
	).toUpperCase();

	if (method !== "GET") {
		return fetch(input, init);
	}

	const rawUrl =
		typeof input === "string"
			? input
			: input instanceof URL
				? input.toString()
				: input.url;
	const parsed = new URL(rawUrl, window.location.origin);
	const mocked = resolveBreakUiGet(parsed.pathname, parsed.searchParams, mode);

	if (mocked === undefined) {
		return fetch(input, init);
	}

	return new Response(JSON.stringify(mocked), {
		status: 200,
		headers: { "content-type": "application/json" },
	});
}
