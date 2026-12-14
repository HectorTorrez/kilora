import type { components } from "@kilora/contracts";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ClipboardList, MessageCircle, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { HistoryTimeline } from "@/components/kilora/history-timeline";
import { ListPagination } from "@/components/kilora/list-pagination";
import { OwnerInvitation } from "@/components/kilora/owner-invitation";
import { RecommendationsCard } from "@/components/kilora/recommendations";
import { VehicleCustomerCard } from "@/components/kilora/vehicle-customer";
import {
	BackLink,
	DetailList,
	OrderStatusBadge,
	PageBody,
	PageHeader,
	Plate,
	SectionCard,
	VehicleStatusBadge,
} from "@/components/kilora/workshop-ui";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ordersQuery } from "@/features/taller/orders";
import { vehicleRecommendationsQuery } from "@/features/taller/recommendations";
import {
	unlessFailed,
	useCanWriteWorkshop,
	useWorkshopId,
} from "@/features/taller/session";
import {
	historyQuery,
	invitationsQuery,
	vehicleQuery,
} from "@/features/taller/vehicles";
import { date, day, km, number, shortDate } from "@/lib/format";
import { lastByCategory } from "@/lib/history";
import { warm } from "@/lib/route-data";
import { selectedWorkspace } from "@/lib/workspace-selection";

export const Route = createFileRoute("/taller/vehiculos/$vehicleId")({
	loader: ({ context, params }) => {
		const { workshopID } = selectedWorkspace(context.me);
		return warm(
			Promise.all([
				unlessFailed(
					context.queryClient.ensureQueryData(
						vehicleQuery(workshopID, params.vehicleId),
					),
				),
				unlessFailed(
					context.queryClient.ensureQueryData(
						historyQuery(workshopID, params.vehicleId),
					),
				),
				unlessFailed(
					context.queryClient.ensureQueryData(
						ordersQuery(workshopID, undefined, undefined, params.vehicleId),
					),
				),
				unlessFailed(
					context.queryClient.ensureQueryData(
						vehicleRecommendationsQuery(workshopID, params.vehicleId),
					),
				),
				unlessFailed(
					context.queryClient.ensureQueryData(
						invitationsQuery(workshopID, params.vehicleId),
					),
				),
			]),
		);
	},
	component: VehiclePage,
});

const ORDERS_PAGE_SIZE = 10;

type S = components["schemas"];

function VehicleHeaderActions({
	vehicleID,
	whatsApp,
	openOrder,
	canWrite,
}: {
	vehicleID: string;
	whatsApp?: string;
	openOrder?: S["WorkOrderSummary"];
	canWrite: boolean;
}) {
	return (
		<>
			{whatsApp && (
				<Button asChild variant="outline">
					<a
						href={`https://wa.me/${whatsApp}`}
						target="_blank"
						rel="noreferrer"
					>
						<MessageCircle className="size-4" />
						WhatsApp
					</a>
				</Button>
			)}
			{openOrder ? (
				<Button asChild>
					<Link
						to="/taller/ordenes/$orderId"
						params={{ orderId: openOrder.id }}
					>
						<ClipboardList className="size-4" />
						Ver orden abierta #{openOrder.number}
					</Link>
				</Button>
			) : canWrite ? (
				<Button asChild>
					<Link to="/taller/ordenes/nueva" search={{ vehiculo: vehicleID }}>
						<Plus className="size-4" />
						Nueva orden
					</Link>
				</Button>
			) : null}
		</>
	);
}

function VehicleStatsStrip({
	lastOdometerKm,
	recordsCount,
	ordersCount,
	lastActivityAt,
}: {
	lastOdometerKm?: number | null;
	recordsCount: number;
	ordersCount: number;
	lastActivityAt: string;
}) {
	const items = [
		["Último kilometraje", km(lastOdometerKm)],
		["Servicios publicados", number(recordsCount)],
		["Órdenes en el taller", number(ordersCount)],
		["Última actividad", shortDate(lastActivityAt)],
	] as const;

	return (
		<dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-line md:grid-cols-4">
			{items.map(([label, value]) => (
				<div key={label} className="bg-card px-4 py-3">
					<dt className="text-xs text-ink-3">{label}</dt>
					<dd className="mt-1 font-display text-lg font-bold tabular-nums">
						{value}
					</dd>
				</div>
			))}
		</dl>
	);
}

function VehicleOrdersCard({ orders }: { orders: S["WorkOrderSummary"][] }) {
	const [ordersPage, setOrdersPage] = useState(1);

	return (
		<SectionCard title="Órdenes de este vehículo" bodyClassName="p-0 sm:p-0">
			{!orders.length ? (
				<p className="p-6 text-center text-sm text-ink-3">
					Sin órdenes registradas en este taller.
				</p>
			) : (
				<>
					<ul className="divide-y">
						{orders
							.slice(
								(ordersPage - 1) * ORDERS_PAGE_SIZE,
								ordersPage * ORDERS_PAGE_SIZE,
							)
							.map((o) => (
								<li key={o.id}>
									<Link
										to="/taller/ordenes/$orderId"
										params={{ orderId: o.id }}
										className="flex items-center gap-3 px-4 py-3 hover:bg-secondary/60 sm:px-5"
									>
										<span className="min-w-12 shrink-0 font-mono text-[13px] font-semibold text-seal tabular-nums">
											#{o.number}
										</span>
										<span
											title={o.reason}
											className="min-w-0 flex-1 truncate text-[13px]"
										>
											{o.reason}
										</span>
										<OrderStatusBadge status={o.status} className="shrink-0" />
										<span className="hidden w-28 shrink-0 text-right text-xs text-ink-3 sm:block">
											{shortDate(o.received_at)}
										</span>
									</Link>
								</li>
							))}
					</ul>
					{orders.length > ORDERS_PAGE_SIZE && (
						<ListPagination
							page={ordersPage}
							total={orders.length}
							pageSize={ORDERS_PAGE_SIZE}
							onPageChange={setOrdersPage}
						/>
					)}
				</>
			)}
		</SectionCard>
	);
}

function VehicleCategoryHistoryCard({
	categoryHistory,
}: {
	categoryHistory: ReturnType<typeof lastByCategory>;
}) {
	return (
		<SectionCard
			title="Último cambio por pieza"
			description="Según los servicios publicados en el historial."
			bodyClassName="p-0 sm:p-0"
		>
			<ul className="divide-y text-[13px]">
				{categoryHistory.map(({ category, label, record }) => (
					<li
						key={category}
						className="flex items-center justify-between gap-3 px-4 py-2.5 sm:px-5"
					>
						<span className="font-medium">{label}</span>
						{record ? (
							<span className="shrink-0 text-right font-mono text-xs text-ink-2 tabular-nums">
								{day(record.performed_on)}
								{record.odometer_km != null && (
									<span className="block text-ink-3">
										{km(record.odometer_km)}
									</span>
								)}
							</span>
						) : (
							<span className="shrink-0 text-xs text-ink-3">Sin registro</span>
						)}
					</li>
				))}
			</ul>
		</SectionCard>
	);
}

function VehiclePage() {
	const { vehicleId } = Route.useParams();
	const workshopID = useWorkshopId();
	const canWrite = useCanWriteWorkshop();
	const vehicle = useQuery({
		...vehicleQuery(workshopID, vehicleId),
		enabled: !!workshopID,
	});
	const history = useQuery({
		...historyQuery(workshopID, vehicleId),
		enabled: !!workshopID,
	});
	const orders = useQuery({
		...ordersQuery(workshopID, undefined, undefined, vehicleId),
		enabled: !!workshopID,
	});
	const records = history.data?.records ?? [];
	const categoryHistory = useMemo(
		() => lastByCategory(history.data?.records ?? []),
		[history.data?.records],
	);

	if (vehicle.isLoading || history.isLoading || orders.isLoading)
		return (
			<PageBody>
				<Skeleton className="h-24" />
				<div className="grid gap-6 lg:grid-cols-[1fr_340px]">
					<Skeleton className="h-80" />
					<Skeleton className="h-80" />
				</div>
			</PageBody>
		);
	if (vehicle.error || !vehicle.data)
		return (
			<PageBody>
				<Alert variant="destructive">
					<AlertDescription>
						{vehicle.error?.message || "Vehículo no disponible"}
					</AlertDescription>
				</Alert>
			</PageBody>
		);

	const v = vehicle.data;
	const vehicleOrders = orders.data ?? [];
	const openOrder = vehicleOrders.find(
		(o) => o.status !== "listo" && o.status !== "cancelado",
	);
	const whatsApp = v.customer?.phone?.replace(/\D/g, "");
	const customerCard = (
		<VehicleCustomerCard
			workshopID={workshopID}
			vehicleID={v.id}
			customer={v.customer}
		/>
	);

	return (
		<PageBody>
			<PageHeader
				back={<BackLink to="/taller/vehiculos">Vehículos</BackLink>}
				eyebrow={`Registrado el ${date(v.created_at)}`}
				title={
					<>
						<Plate value={v.plate} className="text-base" />
						<span>
							{v.make} {v.model}
							{v.year && (
								<span className="ml-2 font-normal text-ink-3">{v.year}</span>
							)}
						</span>
					</>
				}
				badges={
					<span className="shrink-0">
						<VehicleStatusBadge status={v.status} />
					</span>
				}
				actions={
					<VehicleHeaderActions
						vehicleID={v.id}
						whatsApp={whatsApp}
						openOrder={openOrder}
						canWrite={canWrite}
					/>
				}
			/>

			<VehicleStatsStrip
				lastOdometerKm={v.last_odometer_km}
				recordsCount={records.length}
				ordersCount={vehicleOrders.length}
				lastActivityAt={v.last_activity_at}
			/>

			<div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
				<div className="min-w-0 space-y-6">
					<div className="lg:hidden">{customerCard}</div>
					<SectionCard
						title="Historial del vehículo"
						description="De tus servicios ves todo. De otros talleres, solo el trabajo, la fecha y el kilometraje."
					>
						{history.isLoading ? (
							<Skeleton className="h-40" />
						) : history.error ? (
							<Alert variant="destructive">
								<AlertDescription>{history.error.message}</AlertDescription>
							</Alert>
						) : (
							<HistoryTimeline records={records} />
						)}
					</SectionCard>

					<VehicleOrdersCard orders={vehicleOrders} />
				</div>

				<div className="min-w-0 space-y-6">
					<div className="hidden lg:block">{customerCard}</div>

					<SectionCard title="Datos del vehículo">
						<DetailList
							items={[
								{ label: "VIN", value: v.vin, mono: true },
								{ label: "Año", value: v.year },
							]}
						/>
					</SectionCard>

					<RecommendationsCard
						workshopID={workshopID}
						vehicleID={v.id}
						currentKm={v.last_odometer_km}
					/>

					<VehicleCategoryHistoryCard categoryHistory={categoryHistory} />

					<OwnerInvitation
						workshopID={workshopID}
						vehicleID={v.id}
						linked={v.owner_linked ?? v.status === "vinculado"}
						name={v.owner_name}
						suggestedEmail={v.customer?.email}
					/>
				</div>
			</div>
		</PageBody>
	);
}
