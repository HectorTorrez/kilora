import type { components } from "@kilora/contracts";
import type { DateRange } from "@/components/kilora/date-range-filter";

type S = components["schemas"];

export const queryKeys = {
	auth: {
		me: () => ["me"] as const,
	},
	owner: {
		all: () => ["owner"] as const,
		vehicles: () => ["owner", "vehicles"] as const,
		vehicle: (vehicleID: string) => ["owner", "vehicle", vehicleID] as const,
		historyAll: (vehicleID: string) => ["owner", "history", vehicleID] as const,
		history: (
			vehicleID: string,
			filters: {
				q?: string;
				category?: string;
				workshop?: string;
				from?: string;
				to?: string;
				offset?: number;
			},
		) => ["owner", "history", vehicleID, filters] as const,
		maintenance: (vehicleID: string) =>
			["owner", "maintenance", vehicleID] as const,
		mechanicShares: (vehicleID: string) =>
			["owner", "mechanic-shares", vehicleID] as const,
		resaleReport: (vehicleID: string) =>
			["owner", "resale-report", vehicleID] as const,
	},
	workshop: {
		all: (workshopID: string) => ["workshop", workshopID] as const,
		detail: (workshopID: string) => ["workshop", workshopID, "detail"] as const,
		ordersAll: (workshopID: string) =>
			["workshop", workshopID, "orders"] as const,
		orders: (
			workshopID: string,
			status?: S["WorkOrderStatus"],
			branchID?: string,
			vehicleID?: string,
		) =>
			["workshop", workshopID, "orders", status, branchID, vehicleID] as const,
		ordersPages: (workshopID: string) =>
			["workshop", workshopID, "work-orders", "page"] as const,
		ordersPage: (
			workshopID: string,
			q: string,
			statuses: S["WorkOrderStatus"][],
			offset: number,
			branchID: string | undefined,
			range: DateRange,
			limit: number,
		) =>
			[
				"workshop",
				workshopID,
				"work-orders",
				"page",
				q,
				statuses,
				offset,
				branchID,
				range,
				limit,
			] as const,
		order: (workshopID: string, orderID: string) =>
			["workshop", workshopID, "order", orderID] as const,
		orderTracking: (workshopID: string, orderID: string) =>
			["workshop", workshopID, "order-tracking", orderID] as const,
		vehiclesAll: (workshopID: string) =>
			["workshop", workshopID, "vehicles"] as const,
		vehiclesPages: (workshopID: string) =>
			["workshop", workshopID, "vehicles", "page"] as const,
		vehiclesPage: (
			workshopID: string,
			q: string,
			statuses: Exclude<S["VehicleStatus"], "archivado">[],
			offset: number,
			range: DateRange,
			limit: number,
		) =>
			[
				"workshop",
				workshopID,
				"vehicles",
				"page",
				q,
				statuses,
				offset,
				range,
				limit,
			] as const,
		vehicle: (workshopID: string, vehicleID: string) =>
			["workshop", workshopID, "vehicle", vehicleID] as const,
		history: (workshopID: string, vehicleID: string) =>
			["workshop", workshopID, "history", vehicleID] as const,
		invitations: (workshopID: string, vehicleID: string) =>
			["workshop", workshopID, "invitations", vehicleID] as const,
		customersPages: (workshopID: string) =>
			["workshop", workshopID, "customers", "page"] as const,
		customersPage: (
			workshopID: string,
			q: string,
			offset: number,
			limit: number,
		) =>
			["workshop", workshopID, "customers", "page", q, offset, limit] as const,
		customer: (workshopID: string, customerID: string) =>
			["workshop", workshopID, "customer", customerID] as const,
		counterQuotesAll: (workshopID: string) =>
			["workshop", workshopID, "counter-quotes"] as const,
		counterQuotes: (
			workshopID: string,
			q: string,
			outcomes: S["CounterQuote"]["outcome"][],
			offset: number,
			range: DateRange,
		) =>
			[
				"workshop",
				workshopID,
				"counter-quotes",
				q,
				outcomes,
				offset,
				range,
			] as const,
		counterQuote: (workshopID: string, quoteID: string) =>
			["workshop", workshopID, "counter-quote", quoteID] as const,
		quoteTemplates: (workshopID: string) =>
			["workshop", workshopID, "quote-templates"] as const,
		recommendationsAll: (workshopID: string) =>
			["workshop", workshopID, "recommendations"] as const,
		recommendations: (workshopID: string, status?: S["RecommendationStatus"]) =>
			["workshop", workshopID, "recommendations", status] as const,
		vehicleRecommendations: (workshopID: string, vehicleID: string) =>
			["workshop", workshopID, "vehicle-recommendations", vehicleID] as const,
		members: (workshopID: string) =>
			["workshop", workshopID, "members"] as const,
		auditPages: (workshopID: string) =>
			["workshop", workshopID, "audit", "page"] as const,
		auditPage: (workshopID: string, offset: number) =>
			["workshop", workshopID, "audit", "page", offset] as const,
	},
} as const;
