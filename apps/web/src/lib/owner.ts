import type { components } from "@kilora/contracts";
import {
	keepPreviousData,
	type QueryClient,
	type QueryKey,
	queryOptions,
	useMutation,
	useQueryClient,
} from "@tanstack/react-query";
import { api, unwrap } from "./api";
import { queryKeys } from "./query-keys";

type S = components["schemas"];

export const ownerVehiclesQuery = () =>
	queryOptions({
		queryKey: queryKeys.owner.vehicles(),
		queryFn: async ({ signal }) =>
			unwrap(await api.GET("/api/v1/me/vehicles", { signal })),
	});
export const ownerVehicleQuery = (vehicleID: string) =>
	queryOptions({
		queryKey: queryKeys.owner.vehicle(vehicleID),
		queryFn: async ({ signal }) =>
			unwrap(
				await api.GET("/api/v1/me/vehicles/{vehicleID}", {
					params: { path: { vehicleID } },
					signal,
				}),
			),
	});
export const OWNER_HISTORY_PAGE_SIZE = 10;
export type OwnerHistoryFilters = {
	q?: string;
	from?: string;
	to?: string;
	workshop?: string;
	category?: S["PartCategory"];
};
export const ownerHistoryQuery = (
	vehicleID: string,
	page = 1,
	filters: OwnerHistoryFilters = {},
) =>
	queryOptions({
		queryKey: queryKeys.owner.history(vehicleID, page, filters),
		queryFn: async ({ signal }) =>
			unwrap(
				await api.GET("/api/v1/me/vehicles/{vehicleID}/history", {
					signal,
					params: {
						path: { vehicleID },
						query: {
							...filters,
							limit: OWNER_HISTORY_PAGE_SIZE,
							offset: (page - 1) * OWNER_HISTORY_PAGE_SIZE,
						},
					},
				}),
			),
		placeholderData: keepPreviousData,
	});
export const ownerPartsMapQuery = (vehicleID: string) =>
	queryOptions({
		queryKey: queryKeys.owner.partsMap(vehicleID),
		queryFn: async ({ signal }) =>
			unwrap(
				await api.GET("/api/v1/me/vehicles/{vehicleID}/history", {
					params: { path: { vehicleID }, query: { limit: 100, offset: 0 } },
					signal,
				}),
			),
	});
export const invitationQuery = (token: string) =>
	queryOptions({
		queryKey: queryKeys.public.invitation(token),
		queryFn: async ({ signal }) =>
			unwrap(
				await api.GET("/api/v1/public/invitations/{token}", {
					params: { path: { token } },
					signal,
				}),
			),
		retry: false,
	});
export const ownerReportQuery = (vehicleID: string) =>
	queryOptions({
		queryKey: queryKeys.owner.report(vehicleID),
		queryFn: async ({ signal }) =>
			unwrap(
				await api.GET("/api/v1/me/vehicles/{vehicleID}/report", {
					params: { path: { vehicleID } },
					signal,
				}),
			),
	});
export const ownerMaintenanceQuery = (vehicleID: string) =>
	queryOptions({
		queryKey: queryKeys.owner.maintenance(vehicleID),
		queryFn: async ({ signal }) =>
			unwrap(
				await api.GET("/api/v1/me/vehicles/{vehicleID}/maintenance", {
					params: { path: { vehicleID } },
					signal,
				}),
			),
	});

export class DuplicateServiceError extends Error {
	duplicates: S["DuplicateService"][];
	constructor(message: string, duplicates: S["DuplicateService"][]) {
		super(message);
		this.duplicates = duplicates;
	}
}

export const ownerActions = {
	maintenanceEmail: async (vehicleID: string, enabled: boolean) =>
		unwrap(
			await api.PATCH("/api/v1/me/vehicles/{vehicleID}/maintenance", {
				params: { path: { vehicleID } },
				body: { email_reminders: enabled },
			}),
		),
	maintenanceInterval: async (
		vehicleID: string,
		category: string,
		body: S["MaintenanceIntervalInput"],
	) =>
		unwrap(
			await api.PUT(
				"/api/v1/me/vehicles/{vehicleID}/maintenance/intervals/{category}",
				{
					params: { path: { vehicleID, category } },
					body,
				},
			),
		),
	resetMaintenanceInterval: async (vehicleID: string, category: string) =>
		unwrap(
			await api.DELETE(
				"/api/v1/me/vehicles/{vehicleID}/maintenance/intervals/{category}",
				{
					params: { path: { vehicleID, category } },
				},
			),
		),
	createReport: async (vehicleID: string) =>
		unwrap(
			await api.POST("/api/v1/me/vehicles/{vehicleID}/report", {
				params: { path: { vehicleID } },
			}),
		),
	revokeReport: async (vehicleID: string) =>
		unwrap(
			await api.DELETE("/api/v1/me/vehicles/{vehicleID}/report", {
				params: { path: { vehicleID } },
			}),
		),
	create: async (body: S["OwnerVehicleInput"]) =>
		unwrap(await api.POST("/api/v1/me/vehicles", { body })),
	remove: async (vehicleID: string) =>
		unwrap(
			await api.DELETE("/api/v1/me/vehicles/{vehicleID}", {
				params: { path: { vehicleID } },
			}),
		),
	update: async (vehicleID: string, body: S["OwnerVehicleInput"]) =>
		unwrap(
			await api.PUT("/api/v1/me/vehicles/{vehicleID}", {
				params: { path: { vehicleID } },
				body,
			}),
		),
	manual: async (vehicleID: string, body: S["ManualHistoryInput"]) => {
		const result = await api.POST("/api/v1/me/vehicles/{vehicleID}/history", {
			params: { path: { vehicleID } },
			body,
		});
		if (
			result.response.status === 409 &&
			result.error &&
			"duplicates" in result.error
		) {
			throw new DuplicateServiceError(
				result.error.error,
				result.error.duplicates,
			);
		}
		return unwrap(result);
	},
	correction: async (vehicleID: string, body: S["CorrectionInput"]) =>
		unwrap(
			await api.POST("/api/v1/me/vehicles/{vehicleID}/corrections", {
				params: { path: { vehicleID } },
				body,
			}),
		),
	odometer: async (vehicleID: string, km: number) =>
		unwrap(
			await api.POST("/api/v1/me/vehicles/{vehicleID}/odometer", {
				params: { path: { vehicleID } },
				body: { km },
			}),
		),
	bodyType: async (vehicleID: string, bodyType: S["BodyType"]) =>
		unwrap(
			await api.PUT("/api/v1/me/vehicles/{vehicleID}/body-type", {
				params: { path: { vehicleID } },
				body: { body_type: bodyType },
			}),
		),
	accept: async (token: string) =>
		unwrap(
			await api.POST("/api/v1/invitations/{token}/accept", {
				params: { path: { token } },
				body: { consent: true },
			}),
		),
};
export function useOwnerMutation<T, R>(
	fn: (input: T) => Promise<R>,
	options?: {
		invalidateKeys?: readonly QueryKey[];
		apply?: (qc: QueryClient, input: T, result: R) => void;
		background?: boolean;
	},
) {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: fn,
		onSuccess: (result, input) => {
			options?.apply?.(qc, input, result);
			const keys = options?.invalidateKeys ?? [queryKeys.owner.all()];
			const refreshed = Promise.all(
				keys.map((queryKey) => qc.invalidateQueries({ queryKey })),
			);
			return options?.background || options?.apply ? undefined : refreshed;
		},
	});
}
