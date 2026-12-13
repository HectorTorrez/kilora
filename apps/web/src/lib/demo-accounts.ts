import type { components } from "@kilora/contracts";
import { queryOptions } from "@tanstack/react-query";
import { api } from "./api";
import { queryKeys } from "./query-keys";

type DemoInfo = components["schemas"]["DemoInfo"];
const disabled: DemoInfo = { enabled: false, accounts: [] };

async function getDemo({
	signal,
}: {
	signal?: AbortSignal;
} = {}): Promise<DemoInfo> {
	try {
		const { data, error } = await api.GET("/api/v1/public/demo", { signal });
		return error ? disabled : (data ?? disabled);
	} catch {
		return disabled;
	}
}

export const demoQuery = () =>
	queryOptions({
		queryKey: queryKeys.demo.info(),
		queryFn: getDemo,
		retry: false,
	});

const LANDING_DEMO_TIMEOUT_MS = 800;

async function getDemoAvailability({
	signal,
}: {
	signal?: AbortSignal;
} = {}): Promise<boolean> {
	let timer: ReturnType<typeof setTimeout> | undefined;
	const timeout = new Promise<DemoInfo>((resolve) => {
		timer = setTimeout(() => resolve(disabled), LANDING_DEMO_TIMEOUT_MS);
	});
	const demo = await Promise.race([getDemo({ signal }), timeout]);
	clearTimeout(timer);
	return demo.enabled;
}

export const demoAvailabilityQuery = () =>
	queryOptions({
		queryKey: queryKeys.demo.availability(),
		queryFn: getDemoAvailability,
		retry: false,
		staleTime: 5 * 60_000,
	});
