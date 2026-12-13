import type { components } from "@kilora/contracts";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
	ArrowRight,
	Car,
	CheckCircle2,
	ClipboardList,
	FileText,
	Lightbulb,
	Mail,
} from "lucide-react";
import { useMemo, useState } from "react";
import { UrgencyBadge } from "@/components/kilora/recommendations";
import {
	EmptyState,
	orderDot,
	PageBody,
	PageHeader,
	Plate,
	SectionCard,
	StatCard,
} from "@/components/kilora/workshop-ui";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ordersPageQuery } from "@/features/taller/orders";
import { counterQuotesQuery } from "@/features/taller/quotes";
import { recommendationsQuery } from "@/features/taller/recommendations";
import {
	unlessFailed,
	useActiveBranch,
	useCanWriteWorkshop,
	useTallerContext,
	useWorkshopId,
} from "@/features/taller/session";
import { vehiclesPageQuery } from "@/features/taller/vehicles";
import {
	number,
	plural,
	shortDate,
	statusLabel,
	TIME_ZONE,
} from "@/lib/format";
import { dueText, urgency } from "@/lib/recommendations";
import { cn } from "@/lib/utils";

type S = components["schemas"];

const DASHBOARD_ORDERS_LIMIT = 50;
const DASHBOARD_VEHICLES_LIMIT = 10;

export const Route = createFileRoute("/taller/")({
	loader: async ({ context }) => {
		const workshopID = context.me.memberships[0].workshop_id;
		const [orders, vehicles, recommendations, pendingQuotes] =
			await Promise.all([
				unlessFailed(
					context.queryClient.ensureQueryData(
						ordersPageQuery(
							workshopID,
							"",
							[],
							0,
							undefined,
							{},
							DASHBOARD_ORDERS_LIMIT,
						),
					),
				),
				unlessFailed(
					context.queryClient.ensureQueryData(
						vehiclesPageQuery(
							workshopID,
							"",
							["provisional"],
							0,
							{},
							DASHBOARD_VEHICLES_LIMIT,
						),
					),
				),
				unlessFailed(
					context.queryClient.ensureQueryData(
						recommendationsQuery(workshopID, "pendiente"),
					),
				),
				unlessFailed(
					context.queryClient.ensureQueryData(
						counterQuotesQuery(workshopID, "", ["pendiente"]),
					),
				),
			]);
		return { workshopID, orders, vehicles, recommendations, pendingQuotes };
	},
	component: DashboardPage,
});

const board: S["WorkOrderStatus"][] = [
	"recibido",
	"diagnostico",
	"en_reparacion",
	"listo",
];

const hourFormatter = new Intl.DateTimeFormat("es-SV", {
	hour: "numeric",
	hour12: false,
	timeZone: TIME_ZONE,
});

const todayFormatter = new Intl.DateTimeFormat("es-SV", {
	weekday: "long",
	day: "numeric",
	month: "long",
	timeZone: TIME_ZONE,
});

const greeting = () => {
	const hour = Number(hourFormatter.format(new Date()));
	return hour < 12
		? "Buenos días"
		: hour < 19
			? "Buenas tardes"
			: "Buenas noches";
};

function DashboardPage() {
	const workshopID = useWorkshopId();
	const activeBranch = useActiveBranch().id;
	const canWrite = useCanWriteWorkshop();
	const { me } = useTallerContext();
	const [mobileStatus, setMobileStatus] =
		useState<S["WorkOrderStatus"]>("recibido");
	const [visibleRecs, setVisibleRecs] = useState(5);
	const initial = Route.useLoaderData();
	const loaded = workshopID === initial.workshopID;
	const orders = useQuery({
		...ordersPageQuery(
			workshopID,
			"",
			[],
			0,
			activeBranch || undefined,
			{},
			DASHBOARD_ORDERS_LIMIT,
		),
		enabled: !!workshopID,
		initialData: loaded && !activeBranch ? initial.orders : undefined,
	});
	const vehicles = useQuery({
		...vehiclesPageQuery(
			workshopID,
			"",
			["provisional"],
			0,
			{},
			DASHBOARD_VEHICLES_LIMIT,
		),
		enabled: !!workshopID,
		initialData: loaded ? initial.vehicles : undefined,
	});
	const list = orders.data?.items ?? [];
	const orderCounts = orders.data?.counts;
	const openCount =
		(orderCounts?.recibido ?? 0) +
		(orderCounts?.diagnostico ?? 0) +
		(orderCounts?.en_reparacion ?? 0);
	const repairingCount = orderCounts?.en_reparacion ?? 0;
	const provisional = vehicles.data?.items ?? [];
	const provisionalCount =
		vehicles.data?.counts?.provisional ?? provisional.length;
	const totalVehiclesCount = vehicles.data?.counts?.[""] ?? provisional.length;
	const loading = orders.isLoading || vehicles.isLoading;
	const recs = useQuery({
		...recommendationsQuery(workshopID, "pendiente"),
		initialData: loaded ? initial.recommendations : undefined,
	});
	const pendingQuotes = useQuery({
		...counterQuotesQuery(workshopID, "", ["pendiente"]),
		enabled: !!workshopID,
		initialData: loaded ? initial.pendingQuotes : undefined,
	});
	const pendingRecs = useMemo(() => {
		const rank = { vencida: 0, proxima: 1, programada: 2 } as const;
		return (recs.data ?? [])
			.map((rec) => ({
				rec,
				level: urgency(rec, rec.last_odometer_km),
			}))
			.sort((a, b) => rank[a.level] - rank[b.level]);
	}, [recs.data]);
	const overdue = useMemo(
		() => pendingRecs.filter((r) => r.level === "vencida").length,
		[pendingRecs],
	);
	const firstName = me.user.full_name.trim().split(/\s+/)[0] ?? "";
	const today = todayFormatter.format(new Date());

	const queryError =
		orders.error ?? vehicles.error ?? recs.error ?? pendingQuotes.error;
	const retryQueries = () => {
		if (orders.error) void orders.refetch();
		if (vehicles.error) void vehicles.refetch();
		if (recs.error) void recs.refetch();
		if (pendingQuotes.error) void pendingQuotes.refetch();
	};
	const retrying =
		orders.isFetching ||
		vehicles.isFetching ||
		recs.isFetching ||
		pendingQuotes.isFetching;

	return (
		<PageBody>
			<PageHeader
				eyebrow={today}
				title={firstName ? `${greeting()}, ${firstName}` : greeting()}
				actions={
					canWrite ? (
						<Button asChild variant="outline">
							<Link to="/taller/cotizaciones/nueva">
								<FileText className="size-4" />
								Nueva cotización
							</Link>
						</Button>
					) : undefined
				}
			/>

			{queryError && (
				<Alert variant="destructive">
					<AlertDescription className="flex flex-wrap items-center justify-between gap-2">
						<span>{queryError.message}</span>
						<Button
							type="button"
							variant="link"
							size="sm"
							loading={retrying}
							className="h-auto p-0 text-destructive underline"
							onClick={retryQueries}
						>
							Reintentar
						</Button>
					</AlertDescription>
				</Alert>
			)}

			<section
				aria-label="Indicadores"
				className="grid grid-cols-2 gap-3 lg:grid-cols-4"
			>
				{loading ? (
					Array.from({ length: 4 }, (_, i) => (
						<Skeleton
							// biome-ignore lint/suspicious/noArrayIndexKey: static placeholders.
							key={i}
							className="h-[118px] rounded-lg"
						/>
					))
				) : (
					<>
						<Link
							to="/taller/ordenes"
							className="group rounded-xl outline-none"
						>
							<StatCard
								interactive
								label="Órdenes abiertas"
								value={number(openCount)}
								hint={`${number(repairingCount)} en reparación`}
								quiet={openCount === 0}
								icon={ClipboardList}
								tone="seal"
							/>
						</Link>
						<Link
							to="/taller/cotizaciones"
							className="group rounded-xl outline-none"
						>
							<StatCard
								interactive
								label="Cotizaciones pendientes"
								value={number(pendingQuotes.data?.total ?? 0)}
								hint="Esperando respuesta del cliente"
								quiet={!pendingQuotes.data?.total}
								icon={FileText}
							/>
						</Link>
						<a
							href="#recomendaciones"
							className="group rounded-xl outline-none"
						>
							<StatCard
								interactive
								label="Recomendaciones"
								value={number(pendingRecs.length)}
								hint={
									overdue > 0
										? plural(overdue, "vencida", "vencidas")
										: "Ninguna vencida"
								}
								icon={Lightbulb}
								quiet={pendingRecs.length === 0}
								tone={overdue > 0 ? "warn" : "default"}
							/>
						</a>
						<a href="#por-vincular" className="group rounded-xl outline-none">
							<StatCard
								interactive
								label="Clientes por vincular"
								value={number(provisionalCount)}
								hint={`de ${plural(totalVehiclesCount, "vehículo registrado", "vehículos registrados")}`}
								quiet={provisionalCount === 0}
								icon={Car}
							/>
						</a>
					</>
				)}
			</section>

			<SectionCard
				title="Tablero de órdenes"
				description="Las órdenes según su estado. Abrí una para avanzarla."
				actions={
					<Button asChild variant="ghost" size="sm">
						<Link to="/taller/ordenes">
							Ver todas
							<ArrowRight className="size-3.5" />
						</Link>
					</Button>
				}
				bodyClassName="p-0 sm:p-0"
			>
				{loading ? (
					<Skeleton className="m-5 h-40" />
				) : orders.error ? (
					<EmptyState
						compact
						icon={ClipboardList}
						title="No se pudieron cargar las órdenes"
						description={orders.error.message}
						action={
							<Button
								type="button"
								variant="outline"
								size="sm"
								loading={orders.isFetching}
								onClick={() => void orders.refetch()}
							>
								Reintentar
							</Button>
						}
					/>
				) : !list.length ? (
					<EmptyState
						icon={ClipboardList}
						title="Todavía no hay órdenes"
						description="Registrá la primera orden y aparecerá acá según su estado."
						action={
							canWrite ? (
								<Button asChild>
									<Link
										to="/taller/ordenes/nueva"
										search={{ vehiculo: undefined }}
									>
										Nueva orden
									</Link>
								</Button>
							) : undefined
						}
					/>
				) : (
					<>
						<div
							role="tablist"
							aria-label="Estados de órdenes"
							className="flex gap-1.5 overflow-x-auto border-b bg-muted/20 px-3 py-2.5 md:hidden"
						>
							{board.map((status) => {
								const count = list.filter((o) => o.status === status).length;
								const active = mobileStatus === status;
								return (
									<button
										key={status}
										type="button"
										role="tab"
										aria-selected={active}
										onClick={() => setMobileStatus(status)}
										className={cn(
											"inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
											active
												? "border-seal bg-seal-soft text-seal"
												: "bg-card text-ink-2 hover:bg-secondary",
										)}
									>
										<span
											className={cn("size-2 rounded-full", orderDot(status))}
										/>
										{statusLabel(status)}
										<span className="font-mono text-[11px] opacity-80 tabular-nums">
											{number(count)}
										</span>
									</button>
								);
							})}
						</div>
						<div className="grid divide-y md:grid-cols-2 md:divide-x xl:grid-cols-4 xl:divide-y-0">
							{board.map((status) => {
								const items = list.filter((o) => o.status === status);
								return (
									<div
										key={status}
										className={cn(
											"min-w-0 flex-col",
											mobileStatus === status ? "flex" : "hidden md:flex",
										)}
									>
										<div className="hidden items-center gap-2 px-4 pt-4 pb-2 md:flex">
											<span
												className={cn("size-2 rounded-full", orderDot(status))}
											/>
											<p className="text-[12.5px] font-semibold">
												{statusLabel(status)}
											</p>
											<span className="ml-auto rounded-full bg-secondary px-1.5 font-mono text-[11px] text-ink-2 tabular-nums">
												{number(items.length)}
											</span>
										</div>
										<ul className="flex flex-col gap-2 px-3 py-3 md:pt-0 md:pb-4">
											{items.slice(0, 4).map((o) => {
												const vehicleLabel = `${o.make} ${o.model} · ${shortDate(o.received_at)}`;
												return (
													<li key={o.id}>
														<Link
															to="/taller/ordenes/$orderId"
															params={{ orderId: o.id }}
															className="pressable block rounded-md border bg-background/50 p-3 hover:border-seal/40 hover:bg-seal-soft/40"
														>
															<div className="flex items-center justify-between gap-2">
																<Plate value={o.plate} />
																<span className="shrink-0 font-mono text-[11px] text-ink-3 tabular-nums">
																	#{o.number}
																</span>
															</div>
															<p
																className="mt-2 truncate text-[13px] font-medium"
																title={o.reason}
															>
																{o.reason}
															</p>
															<p
																className="mt-0.5 truncate text-xs text-ink-3"
																title={vehicleLabel}
															>
																{vehicleLabel}
															</p>
														</Link>
													</li>
												);
											})}
											{items.length === 0 && (
												<li className="rounded-md border border-dashed px-3 py-5 text-center text-xs text-ink-3">
													Sin órdenes
												</li>
											)}
											{items.length > 4 && (
												<li>
													<Link
														to="/taller/ordenes"
														search={{ estado: status }}
														className="block px-1 py-1 text-xs font-semibold text-seal hover:underline"
													>
														+{number(items.length - 4)} más
													</Link>
												</li>
											)}
										</ul>
									</div>
								);
							})}
						</div>
					</>
				)}
			</SectionCard>

			<div className="grid items-start gap-6 lg:grid-cols-2">
				<SectionCard
					className="scroll-mt-20 lg:scroll-mt-6"
					id="recomendaciones"
					title="Recomendaciones por atender"
					description="Trabajos sugeridos a tus clientes, las vencidas primero."
					actions={
						!!pendingRecs.length && (
							<span className="rounded-full bg-secondary px-2 font-mono text-[11px] text-ink-2 tabular-nums">
								{number(pendingRecs.length)}
							</span>
						)
					}
					bodyClassName="p-0 sm:p-0"
				>
					{recs.isLoading ? (
						<Skeleton className="m-5 h-24" />
					) : !pendingRecs.length ? (
						<EmptyState
							compact
							icon={Lightbulb}
							title="Nada pendiente"
							description="Registrá recomendaciones desde la orden o la ficha del vehículo."
						/>
					) : (
						<>
							<ul className="divide-y">
								{pendingRecs.slice(0, visibleRecs).map(({ rec, level }) => {
									const due = dueText(rec);
									return (
										<li key={rec.id}>
											<Link
												to="/taller/vehiculos/$vehicleId"
												params={{ vehicleId: rec.vehicle_id }}
												className="flex items-center gap-3 px-4 py-3 hover:bg-secondary/60 sm:px-5"
											>
												<Plate value={rec.plate} />
												<div className="min-w-0 flex-1">
													<p
														className="truncate text-[13px] font-medium"
														title={rec.description}
													>
														{rec.description}
													</p>
													<p
														className="truncate font-mono text-xs text-ink-3"
														title={due}
													>
														{due}
													</p>
												</div>
												<span className="shrink-0">
													<UrgencyBadge value={level} />
												</span>
											</Link>
										</li>
									);
								})}
							</ul>
							{pendingRecs.length > 5 && (
								<div className="flex flex-wrap items-center gap-4 border-t px-4 py-2.5 sm:px-5">
									{visibleRecs < pendingRecs.length && (
										<button
											type="button"
											onClick={() => setVisibleRecs((n) => n + 25)}
											className="text-xs font-semibold text-seal hover:underline"
										>
											Ver más (
											{number(Math.min(visibleRecs + 25, pendingRecs.length))}{" "}
											de {number(pendingRecs.length)})
										</button>
									)}
									{visibleRecs > 5 && (
										<button
											type="button"
											onClick={() => setVisibleRecs(5)}
											className="text-xs font-semibold text-ink-3 hover:text-foreground hover:underline"
										>
											Mostrar menos
										</button>
									)}
								</div>
							)}
						</>
					)}
				</SectionCard>
				<SectionCard
					className="scroll-mt-20 lg:scroll-mt-6"
					id="por-vincular"
					title="Clientes por vincular"
					description="Invitá al propietario para que vea el historial desde su celular."
					actions={
						provisional.length > 5 ? (
							<Button asChild variant="ghost" size="sm">
								<Link to="/taller/vehiculos" search={{ estado: "provisional" }}>
									Ver todos ({number(provisional.length)})
									<ArrowRight className="size-3.5" />
								</Link>
							</Button>
						) : undefined
					}
					bodyClassName="p-0 sm:p-0"
				>
					{loading ? (
						<Skeleton className="m-5 h-32" />
					) : !provisional.length ? (
						<EmptyState
							compact
							icon={CheckCircle2}
							title="Todo vinculado"
							description="Cada vehículo tiene a su propietario invitado."
						/>
					) : (
						<ul className="divide-y">
							{provisional.slice(0, 5).map((v) => {
								const vehicleTitle = [v.make, v.model, v.year]
									.filter(Boolean)
									.join(" ");
								const customerName = v.customer?.full_name || "Sin cliente";
								return (
									<li key={v.id}>
										<Link
											to="/taller/vehiculos/$vehicleId"
											params={{ vehicleId: v.id }}
											className="flex items-center gap-3 px-4 py-3 hover:bg-secondary/60 sm:px-5"
										>
											<Plate value={v.plate} />
											<div className="min-w-0 flex-1">
												<p
													className="truncate text-[13px] font-medium"
													title={vehicleTitle}
												>
													{vehicleTitle}
												</p>
												<p
													className="truncate text-xs text-ink-3"
													title={customerName}
												>
													{customerName}
												</p>
											</div>
											<span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-semibold text-seal">
												<Mail className="size-3.5" />
												Invitar
											</span>
										</Link>
									</li>
								);
							})}
						</ul>
					)}
				</SectionCard>
			</div>
		</PageBody>
	);
}
