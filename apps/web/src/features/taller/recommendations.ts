import type { components } from "@kilora/contracts";
import { queryOptions } from "@tanstack/react-query";
import { api, unwrap } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";

type S = components["schemas"];

export const vehicleRecommendationsQuery = (
	workshopID: string,
	vehicleID: string,
) =>
	queryOptions({
		queryKey: queryKeys.workshop.vehicleRecommendations(workshopID, vehicleID),
		queryFn: async ({ signal }) =>
			unwrap(
				await api.GET(
					"/api/v1/workshops/{workshopID}/vehicles/{vehicleID}/recommendations",
					{ params: { path: { workshopID, vehicleID } }, signal },
				),
			),
	});
export const recommendationsQuery = (
	workshopID: string,
	status?: S["RecommendationStatus"],
) =>
	queryOptions({
		queryKey: queryKeys.workshop.recommendations(workshopID, status),
		queryFn: async ({ signal }) =>
			unwrap(
				await api.GET("/api/v1/workshops/{workshopID}/recommendations", {
					params: { path: { workshopID }, query: { status } },
					signal,
				}),
			),
	});
export const recommendationActions = (workshopID: string) => ({
	suggest: async (vehicleID: string) =>
		unwrap(
			await api.POST(
				"/api/v1/workshops/{workshopID}/vehicles/{vehicleID}/recommendations/suggest",
				{ params: { path: { workshopID, vehicleID } } },
			),
		),
	recommend: async ({
		vehicleID,
		body,
	}: {
		vehicleID: string;
		body: S["RecommendationInput"];
	}) =>
		unwrap(
			await api.POST(
				"/api/v1/workshops/{workshopID}/vehicles/{vehicleID}/recommendations",
				{ params: { path: { workshopID, vehicleID } }, body },
			),
		),
	resolve: async ({
		id,
		status,
	}: {
		id: string;
		status: S["RecommendationResolve"]["status"];
	}) =>
		unwrap(
			await api.PATCH(
				"/api/v1/workshops/{workshopID}/recommendations/{recommendationID}",
				{
					params: { path: { workshopID, recommendationID: id } },
					body: { status },
				},
			),
		),
});
