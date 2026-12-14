import handler, { createServerEntry } from "@tanstack/react-start/server-entry";
import { compressResponse } from "@/lib/compress-response";

export default createServerEntry({
	async fetch(request, options) {
		const response = await handler.fetch(request, options);
		return import.meta.env.PROD
			? compressResponse(request, response)
			: response;
	},
});
