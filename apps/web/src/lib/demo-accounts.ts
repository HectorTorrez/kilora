import type { components } from "@kilora/contracts";
import { queryOptions } from "@tanstack/react-query";
import { api } from "./api";

type DemoInfo = components["schemas"]["DemoInfo"];
const disabled: DemoInfo = { enabled: false, accounts: [] };

async function getDemo(): Promise<DemoInfo> {
	try {
		const { data, error } = await api.GET("/api/v1/public/demo");
		return error ? disabled : (data ?? disabled);
	} catch {
		return disabled;
	}
}

export const demoQuery = () =>
	queryOptions({ queryKey: ["demo"], queryFn: getDemo, retry: false });

const LANDING_DEMO_TIMEOUT_MS = 800;

async function getDemoAvailability(): Promise<boolean> {
	let timer: ReturnType<typeof setTimeout> | undefined;
	const timeout = new Promise<DemoInfo>((resolve) => {
		timer = setTimeout(() => resolve(disabled), LANDING_DEMO_TIMEOUT_MS);
	});
	const demo = await Promise.race([getDemo(), timeout]);
	clearTimeout(timer);
	return demo.enabled;
}

export const demoAvailabilityQuery = () =>
	queryOptions({
		queryKey: ["demo", "availability"],
		queryFn: getDemoAvailability,
		retry: false,
		staleTime: 5 * 60_000,
	});
