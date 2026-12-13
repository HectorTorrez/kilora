import type { components } from "@kilora/contracts";
import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import { api, unwrap } from "@/lib/api";
import { LIST_PAGE_SIZE } from "@/lib/pagination";
import { queryKeys } from "@/lib/query-keys";

type S = components["schemas"];

export const workshopQuery = (workshopID: string) =>
	queryOptions({
		queryKey: queryKeys.workshop.detail(workshopID),
		queryFn: async ({ signal }) =>
			unwrap(
				await api.GET("/api/v1/workshops/{workshopID}/", {
					params: { path: { workshopID } },
					signal,
				}),
			),
	});
export const membersQuery = (workshopID: string) =>
	queryOptions({
		queryKey: queryKeys.workshop.members(workshopID),
		queryFn: async ({ signal }) =>
			unwrap(
				await api.GET("/api/v1/workshops/{workshopID}/members", {
					params: { path: { workshopID } },
					signal,
				}),
			),
	});
export const auditPageQuery = (workshopID: string, offset = 0) =>
	queryOptions({
		queryKey: queryKeys.workshop.auditPage(workshopID, offset),
		placeholderData: keepPreviousData,
		queryFn: async ({ signal }) =>
			unwrap(
				await api.GET("/api/v1/workshops/{workshopID}/audit/page", {
					params: {
						path: { workshopID },
						query: { offset, limit: LIST_PAGE_SIZE },
					},
					signal,
				}),
			),
	});
export const adminActions = (workshopID: string) => ({
	updateWorkshop: async (body: S["WorkshopUpdateInput"]) =>
		unwrap(
			await api.PATCH("/api/v1/workshops/{workshopID}/", {
				params: { path: { workshopID } },
				body,
			}),
		),
	addMember: async (body: S["MemberInput"]) =>
		unwrap(
			await api.POST("/api/v1/workshops/{workshopID}/members", {
				params: { path: { workshopID } },
				body,
			}),
		),
	removeMember: async (membershipID: string) =>
		unwrap(
			await api.DELETE(
				"/api/v1/workshops/{workshopID}/members/{membershipID}",
				{ params: { path: { workshopID, membershipID } } },
			),
		),
});
