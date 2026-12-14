import { useCallback, useSyncExternalStore } from "react";

export const phoneQuery = "(max-width: 639px)";

export const hasFinePointer = () =>
	typeof window !== "undefined" && window.matchMedia("(pointer: fine)").matches;

export function useMediaQuery(query: string, serverFallback = false) {
	const subscribe = useCallback(
		(onChange: () => void) => {
			const media = window.matchMedia(query);
			media.addEventListener("change", onChange);
			return () => media.removeEventListener("change", onChange);
		},
		[query],
	);
	return useSyncExternalStore(
		subscribe,
		() => window.matchMedia(query).matches,
		() => serverFallback,
	);
}
