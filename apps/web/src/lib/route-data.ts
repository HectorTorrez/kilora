import { useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import type { FileRouteTypes } from "@/routeTree.gen";

export function warm(pending: Promise<unknown>): Promise<void> | undefined {
	if (import.meta.env.SSR) return pending.then(() => undefined);
	pending.catch(() => undefined);
	return undefined;
}

function whenIdle(run: () => void): () => void {
	if (typeof window.requestIdleCallback === "function") {
		const handle = window.requestIdleCallback(run, { timeout: 3000 });
		return () => window.cancelIdleCallback(handle);
	}
	const handle = window.setTimeout(run, 1200);
	return () => window.clearTimeout(handle);
}

function savesData(): boolean {
	const { connection } = navigator as Navigator & {
		connection?: { saveData?: boolean; effectiveType?: string };
	};
	return (
		connection?.saveData === true ||
		Boolean(connection?.effectiveType?.includes("2g"))
	);
}

export function useIdlePreload(
	pages: readonly FileRouteTypes["to"][],
	screens: readonly FileRouteTypes["id"][],
) {
	const router = useRouter();
	useEffect(() => {
		if (savesData()) return;
		let cancelled = false;
		const tasks: (() => unknown)[] = [
			...pages.map((to) => () => router.preloadRoute({ to } as never)),
			...screens.map(
				(id) => () => router.loadRouteChunk(router.routesById[id]),
			),
		];
		const runInSequence = () =>
			tasks.reduce<Promise<unknown>>(
				(previous, task) =>
					previous
						.then(() => (cancelled ? undefined : task()))
						.catch(() => undefined),
				Promise.resolve(),
			);
		const cancelIdle = whenIdle(() => void runInSequence());
		return () => {
			cancelled = true;
			cancelIdle();
		};
	}, [router, pages, screens]);
}
