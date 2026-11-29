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
	Plus,
} from "lucide-react";
import { useState } from "react";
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
import { ordersQuery } from "@/features/taller/orders";
import { counterQuotesQuery } from "@/features/taller/quotes";
import { recommendationsQuery } from "@/features/taller/recommendations";
import {
	useActiveBranch,
	useCanWriteWorkshop,
	useTallerContext,
	useWorkshopId,
} from "@/features/taller/session";
import { vehiclesQuery } from "@/features/taller/vehicles";
import { shortDate, statusLabel, TIME_ZONE } from "@/lib/format";
import { dueText, urgency } from "@/lib/recommendations";
import { cn } from "@/lib/utils";

type S = components["schemas"];

export const Route = createFileRoute("/taller/")({ component: DashboardPage });

const board: S["WorkOrderStatus"][] = [
	"recibido",
	"diagnostico",
	"en_reparacion",
	"listo",
];

const greeting = () => {
	const hour = Number(
		new Intl.DateTimeFormat("es-SV", {
			hour: "numeric",
			hour12: false,
			timeZone: TIME_ZONE,
		}).format(new Date()),
	);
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
	const [showAllRecs, setShowAllRecs] = useState(false);
	const orders = useQuery({
		...ordersQuery(workshopID, undefined, activeBranch || undefined),
		enabled: !!workshopID,
	});
	const vehicles = useQuery({
		...vehiclesQuery(workshopID),
		enabled: !!workshopID,
	});
	const list = orders.data ?? [];
	const open = list.filter(
		(o) => o.status !== "listo" && o.status !== "cancelado",
	);
	const repairing = list.filter((o) => o.status === "en_reparacion");
	const vlist = vehicles.data ?? [];
	const provisional = vlist.filter((v) => v.status === "provisional");
	const loading = orders.isLoading || vehicles.isLoading;
	const recs = useQuery(recommendationsQuery(workshopID, "pendiente"));
	const pendingQuotes = useQuery({
		...counterQuotesQuery(workshopID, "", ["pendiente"]),
		enabled: !!workshopID,
	});
	const kmByVehicle = new Map(vlist.map((v) => [v.id, v.last_odometer_km]));
	const rank = { vencida: 0, proxima: 1, programada: 2 } as const;
	const pendingRecs = (recs.data ?? [])
		.map((rec) => ({
			rec,
			level: urgency(rec, kmByVehicle.get(rec.vehicle_id)),
		}))
		.sort((a, b) => rank[a.level] - rank[b.level]);
	const overdue = pendingRecs.filter((r) => r.level === "vencida").length;
	const firstName = me.user.full_name.split(" ")[0];
	const today = new Intl.DateTimeFormat("es-SV", {
		weekday: "long",
		day: "numeric",
		month: "long",
		timeZone: TIME_ZONE,
	}).format(new Date());

	return (
		<PageBody>
			<PageHeader
				eyebrow={today}
				title={`${greeting()}, ${firstName}`}
				description="Así está el taller hoy."
				actions={
					canWrite ? (
						<>
							<Button asChild variant="outline">
								<Link to="/taller/cotizaciones/nueva">
									<FileText className="size-4" />
									Nueva cotización
								</Link>
							</Button>
							<Button asChild>
								<Link
									to="/taller/ordenes/nueva"
									search={{ vehiculo: undefined }}
								>
									<Plus className="size-4" />
									Nueva orden
								</Link>
							</Button>
						</>
					) : undefined
				}
			/>

			{(orders.error || vehicles.error) && (
				<Alert variant="destructive">
					<AlertDescription>
						{(orders.error ?? vehicles.error)?.message}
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
								value={open.length}
								hint={`${repairing.length} en reparación`}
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
								value={pendingQuotes.data?.total ?? 0}
								hint="Esperando respuesta del cliente"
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
								value={pendingRecs.length}
								hint={
									overdue > 0
										? `${overdue} vencida${overdue === 1 ? "" : "s"}`
										: "Ninguna vencida"
								}
								icon={Lightbulb}
								tone={overdue > 0 ? "warn" : "default"}
							/>
						</a>
						<a href="#por-vincular" className="group rounded-xl outline-none">
							<StatCard
								interactive
								label="Clientes por vincular"
								value={provisional.length}
								hint={`de ${vlist.length} vehículos registrados`}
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
												? "border-seal bg-seal-soft font-semibold text-seal"
												: "bg-card text-ink-2 hover:bg-secondary",
										)}
									>
										<span
											className={cn("size-2 rounded-full", orderDot(status))}
										/>
										{statusLabel(status)}
										<span className="font-mono text-[11px] opacity-80 tabular-nums">
											{count}
										</span>
									</button>
								);
							})}
						</div>
						<div className="grid divide-y md:grid-cols-4 md:divide-x md:divide-y-0">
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
												{items.length}
											</span>
										</div>
										<ul className="flex flex-col gap-2 px-3 py-3 md:pt-0 md:pb-4">
											{items.slice(0, 4).map((o) => (
												<li key={o.id}>
													<Link
														to="/taller/ordenes/$orderId"
														params={{ orderId: o.id }}
														className="pressable block rounded-md border bg-background/50 p-3 hover:border-seal/40 hover:bg-seal-soft/40"
													>
														<div className="flex items-center justify-between gap-2">
															<Plate value={o.plate} />
															<span className="font-mono text-[11px] text-ink-3">
																#{o.number}
															</span>
														</div>
														<p className="mt-2 truncate text-[13px] font-medium">
															{o.reason}
														</p>
														<p className="mt-0.5 truncate text-xs text-ink-3">
															{o.make} {o.model} · {shortDate(o.received_at)}
														</p>
													</Link>
												</li>
											))}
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
														+{items.length - 4} más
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
								{pendingRecs.length}
							</span>
						)
					}
					bodyClassName="p-0 sm:p-0"
				>
					{recs.isLoading ? (
						<Skeleton className="m-5 h-24" />
					) : !pendingRecs.length ? (
						<EmptyState
							icon={Lightbulb}
							title="Nada pendiente"
							description="Registrá recomendaciones desde la orden o la ficha del vehículo."
						/>
					) : (
						<>
							<ul className="divide-y">
								{(showAllRecs ? pendingRecs : pendingRecs.slice(0, 5)).map(
									({ rec, level }) => (
										<li key={rec.id}>
											<Link
												to="/taller/vehiculos/$vehicleId"
												params={{ vehicleId: rec.vehicle_id }}
												className="flex items-center gap-3 px-4 py-3 hover:bg-secondary/60 sm:px-5"
											>
												<Plate value={rec.plate} />
												<div className="min-w-0 flex-1">
													<p className="truncate text-[13px] font-medium">
														{rec.description}
													</p>
													<p className="truncate font-mono text-xs text-ink-3">
														{dueText(rec)}
													</p>
												</div>
												<UrgencyBadge value={level} />
											</Link>
										</li>
									),
								)}
							</ul>
							{pendingRecs.length > 5 && (
								<div className="border-t px-4 py-2.5 sm:px-5">
									<button
										type="button"
										onClick={() => setShowAllRecs((v) => !v)}
										className="text-xs font-semibold text-seal hover:underline"
									>
										{showAllRecs
											? "Mostrar menos"
											: `Ver las ${pendingRecs.length} recomendaciones`}
									</button>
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
									Ver todos ({provisional.length})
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
							icon={CheckCircle2}
							title="Todo vinculado"
							description="Cada vehículo tiene a su propietario invitado."
						/>
					) : (
						<ul className="divide-y">
							{provisional.slice(0, 5).map((v) => (
								<li key={v.id}>
									<Link
										to="/taller/vehiculos/$vehicleId"
										params={{ vehicleId: v.id }}
										className="flex items-center gap-3 px-4 py-3 hover:bg-secondary/60 sm:px-5"
									>
										<Plate value={v.plate} />
										<div className="min-w-0 flex-1">
											<p className="truncate text-[13px] font-medium">
												{v.make} {v.model} {v.year ?? ""}
											</p>
											<p className="truncate text-xs text-ink-3">
												{v.customer?.full_name || "Sin cliente"}
											</p>
										</div>
										<span className="inline-flex items-center gap-1 text-xs font-semibold text-seal">
											<Mail className="size-3.5" />
											Invitar
										</span>
									</Link>
								</li>
							))}
						</ul>
					)}
				</SectionCard>
			</div>
		</PageBody>
	);
}
