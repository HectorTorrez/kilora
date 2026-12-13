import type { components } from "@kilora/contracts";
import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import type { DateRange } from "@/components/kilora/date-range-filter";
import { api, unwrap } from "@/lib/api";
import { LIST_PAGE_SIZE } from "@/lib/pagination";
import { queryKeys } from "@/lib/query-keys";

type S = components["schemas"];

export function matchesVehicle(vehicle: S["Vehicle"], query: string) {
	const normalize = (value: string) =>
		value.toLowerCase().replace(/[\s-]/g, "");
	return normalize(
		[
			vehicle.plate,
			vehicle.make,
			vehicle.model,
			vehicle.customer?.full_name,
			vehicle.customer?.phone,
			vehicle.vin,
		]
			.filter(Boolean)
			.join(" "),
	).includes(normalize(query.trim()));
}

export const vehiclesQuery = (workshopID: string) =>
	queryOptions({
		queryKey: queryKeys.workshop.vehiclesAll(workshopID),
		queryFn: async ({ signal }) =>
			unwrap(
				await api.GET("/api/v1/workshops/{workshopID}/vehicles", {
					params: { path: { workshopID } },
					signal,
				}),
			),
	});
export const vehicleQuery = (workshopID: string, vehicleID: string) =>
	queryOptions({
		queryKey: queryKeys.workshop.vehicle(workshopID, vehicleID),
		queryFn: async ({ signal }) =>
			unwrap(
				await api.GET("/api/v1/workshops/{workshopID}/vehicles/{vehicleID}", {
					params: { path: { workshopID, vehicleID } },
					signal,
				}),
			),
	});
export const historyQuery = (workshopID: string, vehicleID: string) =>
	queryOptions({
		queryKey: queryKeys.workshop.history(workshopID, vehicleID),
		queryFn: async ({ signal }) =>
			unwrap(
				await api.GET(
					"/api/v1/workshops/{workshopID}/vehicles/{vehicleID}/history",
					{ params: { path: { workshopID, vehicleID } }, signal },
				),
			),
	});
export const invitationsQuery = (workshopID: string, vehicleID: string) =>
	queryOptions({
		queryKey: queryKeys.workshop.invitations(workshopID, vehicleID),
		queryFn: async ({ signal }) =>
			unwrap(
				await api.GET(
					"/api/v1/workshops/{workshopID}/vehicles/{vehicleID}/invitations",
					{ params: { path: { workshopID, vehicleID } }, signal },
				),
			),
	});
export const createVehicleAction =
	(workshopID: string) => async (body: S["CreateVehicle"]) =>
		unwrap(
			await api.POST("/api/v1/workshops/{workshopID}/vehicles", {
				params: { path: { workshopID } },
				body,
			}),
		);
export const inviteOwnerAction =
	(workshopID: string, vehicleID: string) => async (email: string) =>
		unwrap(
			await api.POST(
				"/api/v1/workshops/{workshopID}/vehicles/{vehicleID}/invitations",
				{ params: { path: { workshopID, vehicleID } }, body: { email } },
			),
		);

export const vehiclesPageQuery = (
	workshopID: string,
	q = "",
	statuses: Exclude<S["VehicleStatus"], "archivado">[] = [],
	offset = 0,
	range: DateRange = {},
	limit = LIST_PAGE_SIZE,
) =>
	queryOptions({
		queryKey: queryKeys.workshop.vehiclesPage(
			workshopID,
			q,
			statuses,
			offset,
			range,
			limit,
		),
		placeholderData: keepPreviousData,
		queryFn: async ({ signal }) =>
			unwrap(
				await api.GET("/api/v1/workshops/{workshopID}/vehicles/page", {
					params: {
						path: { workshopID },
						query: {
							q: q || undefined,
							status: statuses.length ? statuses : undefined,
							limit,
							offset,
							from: range.from,
							to: range.to,
						},
					},
					signal,
				}),
			),
	});
