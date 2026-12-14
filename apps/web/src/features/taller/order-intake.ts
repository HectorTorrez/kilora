import type { components } from "@kilora/contracts";
import { queryOptions } from "@tanstack/react-query";
import { api, unwrap } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";

export const orderIntakeQuery = (workshopID: string, orderID: string) =>
	queryOptions({
		queryKey: queryKeys.workshop.orderIntake(workshopID, orderID),
		queryFn: async ({ signal }) =>
			unwrap(
				await api.GET(
					"/api/v1/workshops/{workshopID}/work-orders/{orderID}/intake",
					{ params: { path: { workshopID, orderID } }, signal },
				),
			),
	});

export const intakeActions = (workshopID: string, orderID: string) => {
	const path = { workshopID, orderID };
	return {
		create: async (body: components["schemas"]["WorkOrderIntakeInput"]) =>
			unwrap(
				await api.POST(
					"/api/v1/workshops/{workshopID}/work-orders/{orderID}/intake",
					{ params: { path }, body },
				),
			),
	};
};

export async function readDashboardPhoto(
	workshopID: string,
	image: string,
	signal?: AbortSignal,
) {
	return unwrap(
		await api.POST("/api/v1/workshops/{workshopID}/ai/dashboard-read", {
			params: { path: { workshopID } },
			body: { image },
			signal,
		}),
	);
}
