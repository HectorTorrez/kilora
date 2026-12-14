import type { components } from "@kilora/contracts";
import {
	keepPreviousData,
	type QueryClient,
	queryOptions,
} from "@tanstack/react-query";
import type { DateRange } from "@/components/kilora/date-range-filter";
import { api, unwrap } from "@/lib/api";
import { LIST_PAGE_SIZE } from "@/lib/pagination";
import { queryKeys } from "@/lib/query-keys";

type S = components["schemas"];

export const ordersQuery = (
	workshopID: string,
	status?: S["WorkOrderStatus"],
	branch_id?: string,
	vehicle_id?: string,
) =>
	queryOptions({
		queryKey: queryKeys.workshop.orders(
			workshopID,
			status,
			branch_id,
			vehicle_id,
		),
		queryFn: async ({ signal }) =>
			unwrap(
				await api.GET("/api/v1/workshops/{workshopID}/work-orders", {
					params: {
						path: { workshopID },
						query: { status, branch_id, vehicle_id },
					},
					signal,
				}),
			),
	});
export const orderQuery = (workshopID: string, orderID: string) =>
	queryOptions({
		queryKey: queryKeys.workshop.order(workshopID, orderID),
		queryFn: async ({ signal }) =>
			unwrap(
				await api.GET("/api/v1/workshops/{workshopID}/work-orders/{orderID}", {
					params: { path: { workshopID, orderID } },
					signal,
				}),
			),
	});
export function listedOrderVehicle(
	queryClient: QueryClient,
	workshopID: string,
	orderID: string,
): string | undefined {
	const pages = queryClient.getQueriesData<S["WorkOrderPage"]>({
		queryKey: queryKeys.workshop.ordersPages(workshopID),
	});
	for (const [, page] of pages) {
		const listed = page?.items.find((order) => order.id === orderID);
		if (listed) return listed.vehicle_id;
	}
	return undefined;
}

type OrderDetail = S["WorkOrderDetail"];

export const withJob = (order: OrderDetail, job: S["Job"]): OrderDetail => ({
	...order,
	jobs: [...order.jobs.filter((j) => j.id !== job.id), { ...job, parts: [] }],
});
export const withoutJob = (order: OrderDetail, jobID: string): OrderDetail => ({
	...order,
	jobs: order.jobs.filter((job) => job.id !== jobID),
});
const mapJob = (
	order: OrderDetail,
	jobID: string,
	update: (job: S["JobDetail"]) => S["JobDetail"],
): OrderDetail => ({
	...order,
	jobs: order.jobs.map((job) => (job.id === jobID ? update(job) : job)),
});
export const withPart = (
	order: OrderDetail,
	jobID: string,
	part: S["Part"],
): OrderDetail =>
	mapJob(order, jobID, (job) => ({
		...job,
		parts: [...job.parts.filter((p) => p.id !== part.id), part],
	}));
export const withoutPart = (
	order: OrderDetail,
	jobID: string,
	partID: string,
): OrderDetail =>
	mapJob(order, jobID, (job) => ({
		...job,
		parts: job.parts.filter((part) => part.id !== partID),
	}));

export const createOrderAction =
	(workshopID: string) => async (body: S["CreateWorkOrder"]) =>
		unwrap(
			await api.POST("/api/v1/workshops/{workshopID}/work-orders", {
				params: { path: { workshopID } },
				body,
			}),
		);
export const orderActions = (workshopID: string, orderID: string) => {
	const path = { workshopID, orderID };
	return {
		edit: async (body: S["EditWorkOrder"]) =>
			unwrap(
				await api.PATCH(
					"/api/v1/workshops/{workshopID}/work-orders/{orderID}",
					{ params: { path }, body },
				),
			),
		status: async (body: S["ChangeStatus"]) =>
			unwrap(
				await api.PATCH(
					"/api/v1/workshops/{workshopID}/work-orders/{orderID}/status",
					{ params: { path }, body },
				),
			),
		job: async (body: S["CreateJob"]) =>
			unwrap(
				await api.POST(
					"/api/v1/workshops/{workshopID}/work-orders/{orderID}/jobs",
					{ params: { path }, body },
				),
			),
		deleteJob: async (jobID: string) =>
			unwrap(
				await api.DELETE(
					"/api/v1/workshops/{workshopID}/work-orders/{orderID}/jobs/{jobID}",
					{ params: { path: { ...path, jobID } } },
				),
			),
		part: async ({ jobID, body }: { jobID: string; body: S["CreatePart"] }) =>
			unwrap(
				await api.POST(
					"/api/v1/workshops/{workshopID}/work-orders/{orderID}/jobs/{jobID}/parts",
					{ params: { path: { ...path, jobID } }, body },
				),
			),
		deletePart: async ({ jobID, partID }: { jobID: string; partID: string }) =>
			unwrap(
				await api.DELETE(
					"/api/v1/workshops/{workshopID}/work-orders/{orderID}/jobs/{jobID}/parts/{partID}",
					{ params: { path: { ...path, jobID, partID } } },
				),
			),
		quote: async (body: S["QuoteInput"]) =>
			unwrap(
				await api.PUT(
					"/api/v1/workshops/{workshopID}/work-orders/{orderID}/quote",
					{ params: { path }, body },
				),
			),
		share: async () =>
			unwrap(
				await api.POST(
					"/api/v1/workshops/{workshopID}/work-orders/{orderID}/quote/share",
					{ params: { path } },
				),
			),
		outcome: async (body: S["QuoteOutcomeInput"]) =>
			unwrap(
				await api.PATCH(
					"/api/v1/workshops/{workshopID}/work-orders/{orderID}/quote/outcome",
					{ params: { path }, body },
				),
			),
	};
};

export const ordersPageQuery = (
	workshopID: string,
	q = "",
	statuses: S["WorkOrderStatus"][] = [],
	offset = 0,
	branch_id?: string,
	range: DateRange = {},
	limit = LIST_PAGE_SIZE,
) =>
	queryOptions({
		queryKey: queryKeys.workshop.ordersPage(
			workshopID,
			q,
			statuses,
			offset,
			branch_id,
			range,
			limit,
		),
		placeholderData: keepPreviousData,
		queryFn: async ({ signal }) =>
			unwrap(
				await api.GET("/api/v1/workshops/{workshopID}/work-orders/page", {
					params: {
						path: { workshopID },
						query: {
							q: q || undefined,
							status: statuses.length ? statuses : undefined,
							limit,
							offset,
							branch_id,
							from: range.from,
							to: range.to,
						},
					},
					signal,
				}),
			),
	});
