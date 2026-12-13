import type { components } from "@kilora/contracts";
import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import { api, unwrap } from "@/lib/api";
import { LIST_PAGE_SIZE } from "@/lib/pagination";
import { queryKeys } from "@/lib/query-keys";

type S = components["schemas"];
export type Customer = S["Customer"];
export type CustomerRef = S["CustomerRef"];
export type CustomerInput = S["CustomerInput"];
export type CustomerChoice = S["CustomerChoice"];

export const customersPageQuery = (
	workshopID: string,
	q = "",
	offset = 0,
	limit = LIST_PAGE_SIZE,
) =>
	queryOptions({
		queryKey: queryKeys.workshop.customersPage(workshopID, q, offset, limit),
		placeholderData: keepPreviousData,
		queryFn: async ({ signal }) =>
			unwrap(
				await api.GET("/api/v1/workshops/{workshopID}/customers/page", {
					params: {
						path: { workshopID },
						query: { q: q || undefined, limit, offset },
					},
					signal,
				}),
			),
	});

export const customerQuery = (workshopID: string, customerID: string) =>
	queryOptions({
		queryKey: queryKeys.workshop.customer(workshopID, customerID),
		queryFn: async ({ signal }) =>
			unwrap(
				await api.GET("/api/v1/workshops/{workshopID}/customers/{customerID}", {
					params: { path: { workshopID, customerID } },
					signal,
				}),
			),
	});

export const createCustomerAction =
	(workshopID: string) => async (body: CustomerInput) =>
		unwrap(
			await api.POST("/api/v1/workshops/{workshopID}/customers", {
				params: { path: { workshopID } },
				body,
			}),
		);

export const updateCustomerAction =
	(workshopID: string, customerID: string) => async (body: CustomerInput) =>
		unwrap(
			await api.PATCH("/api/v1/workshops/{workshopID}/customers/{customerID}", {
				params: { path: { workshopID, customerID } },
				body,
			}),
		);

export const setVehicleCustomerAction =
	(workshopID: string, vehicleID: string) => async (body: CustomerChoice) =>
		unwrap(
			await api.PUT(
				"/api/v1/workshops/{workshopID}/vehicles/{vehicleID}/customer",
				{ params: { path: { workshopID, vehicleID } }, body },
			),
		);
