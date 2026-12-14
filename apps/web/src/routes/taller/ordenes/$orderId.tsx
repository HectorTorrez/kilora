import type { components } from "@kilora/contracts";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
	ArrowRight,
	BadgeCheck,
	Ban,
	Check,
	Lock,
	MoreHorizontal,
	Pencil,
	Plus,
	Printer,
	Trash2,
	Wrench,
	X,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
	CancelOrderDialog,
	EditOrderDialog,
	JobDialog,
	PartDialog,
} from "@/components/kilora/order-dialogs";
import { OrderIntakeCard } from "@/components/kilora/order-intake-card";
import { OrderQuoteCard } from "@/components/kilora/order-quote-card";
import { OrderTrackingCard } from "@/components/kilora/order-tracking-card";
import { OwnerInvitation } from "@/components/kilora/owner-invitation";
import { RecommendationsCard } from "@/components/kilora/recommendations";
import {
	BackLink,
	DetailList,
	EmptyState,
	Missing,
	OrderStatusBadge,
	PageBody,
	PageHeader,
	Plate,
	SectionCard,
} from "@/components/kilora/workshop-ui";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { useWorkshopMutation } from "@/features/taller/mutation";
import { orderIntakeQuery } from "@/features/taller/order-intake";
import { orderTrackingQuery } from "@/features/taller/order-tracking";
import { orderActions, orderQuery } from "@/features/taller/orders";
import { vehicleRecommendationsQuery } from "@/features/taller/recommendations";
import {
	unlessFailed,
	useCanWriteWorkshop,
	useWorkshopId,
} from "@/features/taller/session";
import { invitationsQuery, vehicleQuery } from "@/features/taller/vehicles";
import { categoryLabels } from "@/lib/domain";
import {
	date,
	km as formatKm,
	money,
	number,
	phone,
	plural,
	statusLabel,
} from "@/lib/format";
import { amountCents, formatCents, lineCents } from "@/lib/money";
import { queryKeys } from "@/lib/query-keys";
import { cn } from "@/lib/utils";

type S = components["schemas"];
export const Route = createFileRoute("/taller/ordenes/$orderId")({
	loader: async ({ context, params }) => {
		const workshopID = context.me.memberships[0].workshop_id;
		const order = await unlessFailed(
			context.queryClient.ensureQueryData(
				orderQuery(workshopID, params.orderId),
			),
		);
		if (!order) return;
		await Promise.all([
			unlessFailed(
				context.queryClient.ensureQueryData(
					vehicleQuery(workshopID, order.vehicle_id),
				),
			),
			unlessFailed(
				context.queryClient.ensureQueryData(
					orderTrackingQuery(workshopID, order.id),
				),
			),
			unlessFailed(
				context.queryClient.ensureQueryData(
					orderIntakeQuery(workshopID, order.id),
				),
			),
			unlessFailed(
				context.queryClient.ensureQueryData(
					vehicleRecommendationsQuery(workshopID, order.vehicle_id),
				),
			),
			unlessFailed(
				context.queryClient.ensureQueryData(
					invitationsQuery(workshopID, order.vehicle_id),
				),
			),
		]);
	},
	component: OrderPage,
});
const flow: S["WorkOrderStatus"][] = [
	"recibido",
	"diagnostico",
	"en_reparacion",
	"listo",
];
const next: Partial<Record<S["WorkOrderStatus"], S["WorkOrderStatus"]>> = {
	recibido: "diagnostico",
	diagnostico: "en_reparacion",
	en_reparacion: "listo",
};

function OrderPage() {
	const { orderId } = Route.useParams();
	const workshopID = useWorkshopId();
	const order = useQuery({
		...orderQuery(workshopID, orderId),
		enabled: !!workshopID,
	});
	const vehicle = useQuery({
		...vehicleQuery(workshopID, order.data?.vehicle_id || ""),
		enabled: !!order.data,
	});
	if (order.isLoading || !workshopID)
		return (
			<PageBody>
				<Skeleton className="h-28" aria-label="Cargando orden…" />
				<div className="grid gap-6 lg:grid-cols-[1fr_340px]">
					<Skeleton className="h-96" />
					<Skeleton className="h-96" />
				</div>
			</PageBody>
		);
	if (order.error || !order.data)
		return (
			<PageBody>
				<Alert variant="destructive">
					<AlertDescription>
						{order.error?.message || "Orden no disponible"}
					</AlertDescription>
				</Alert>
			</PageBody>
		);
	return (
		<OrderDetail
			key={order.data.id}
			workshopID={workshopID}
			order={order.data}
			vehicle={vehicle.data}
		/>
	);
}

function formatVehicleSummary(vehicle?: S["Vehicle"]) {
	if (!vehicle) return undefined;
	return [vehicle.make, vehicle.model, vehicle.year].filter(Boolean).join(" ");
}

function OrderHeaderActions({
	orderID,
	locked,
	canWrite,
	nextStatus,
	isPending,
	onEdit,
	onCancel,
	onAdvance,
}: {
	orderID: string;
	locked: boolean;
	canWrite: boolean;
	nextStatus?: S["WorkOrderStatus"];
	isPending: boolean;
	onEdit: () => void;
	onCancel: () => void;
	onAdvance: (target: S["WorkOrderStatus"]) => void;
}) {
	return (
		<>
			<Button asChild variant="outline">
				<Link to="/taller/ordenes/$orderId/hoja" params={{ orderId: orderID }}>
					<Printer className="size-4" />
					Hoja del mecánico
				</Link>
			</Button>
			{!locked && (
				<DropdownMenu>
					<DropdownMenuTrigger asChild>
						<Button variant="outline" size="icon" aria-label="Más acciones">
							<MoreHorizontal className="size-4" />
						</Button>
					</DropdownMenuTrigger>
					<DropdownMenuContent align="end">
						<DropdownMenuItem onSelect={onEdit}>
							<Pencil />
							Editar datos de la orden
						</DropdownMenuItem>
						<DropdownMenuItem variant="destructive" onSelect={onCancel}>
							<Ban />
							Cancelar orden
						</DropdownMenuItem>
					</DropdownMenuContent>
				</DropdownMenu>
			)}
			{canWrite && nextStatus && (
				<Button
					loading={isPending}
					disabled={isPending}
					onClick={() => onAdvance(nextStatus)}
				>
					{nextStatus === "listo" ? (
						<Check className="size-4" />
					) : (
						<ArrowRight className="size-4" />
					)}
					{nextStatus === "listo"
						? "Marcar como lista"
						: `Pasar a ${statusLabel(nextStatus).toLowerCase()}`}
				</Button>
			)}
		</>
	);
}

function OrderProgressBar({
	order,
	nextStatus,
}: {
	order: S["WorkOrderDetail"];
	nextStatus?: S["WorkOrderStatus"];
}) {
	if (order.status === "cancelado") {
		return (
			<Alert variant="destructive">
				<Ban />
				<AlertDescription>
					Orden cancelada
					{order.cancelled_at ? ` el ${date(order.cancelled_at)}` : ""}
					{order.cancel_reason ? `. Motivo: ${order.cancel_reason}` : ""}
				</AlertDescription>
			</Alert>
		);
	}

	const step = flow.indexOf(order.status);

	return (
		<div className="space-y-2">
			<ol className="grid grid-cols-4 gap-2" aria-label="Progreso de la orden">
				{flow.map((s, i) => (
					<li
						key={s}
						className="min-w-0"
						aria-current={i === step ? "step" : undefined}
					>
						<div
							className={cn(
								"h-1.5 rounded-full bg-secondary",
								i < step && "bg-seal",
								i === step && (s === "listo" ? "bg-ok" : "bg-seal/60"),
							)}
						/>
						<p
							title={statusLabel(s)}
							className={cn(
								"mt-1.5 truncate text-[11.5px] text-ink-3",
								i === step && "font-semibold text-foreground",
							)}
						>
							{statusLabel(s)}
						</p>
					</li>
				))}
			</ol>
			{nextStatus === "listo" && (
				<p className="text-xs text-ink-3">
					Al marcarla como lista se publica en el historial del vehículo y ya no
					se puede editar. Si algo queda mal, se agrega una corrección.
				</p>
			)}
		</div>
	);
}

function OrderSidebar({
	workshopID,
	order,
	vehicle,
	canWrite,
	locked,
	onEdit,
}: {
	workshopID: string;
	order: S["WorkOrderDetail"];
	vehicle?: S["Vehicle"];
	canWrite: boolean;
	locked: boolean;
	onEdit: () => void;
}) {
	return (
		<div className="min-w-0 space-y-6">
			<SectionCard
				title="Datos de la orden"
				actions={
					!locked && (
						<Button variant="ghost" size="sm" onClick={onEdit}>
							<Pencil className="size-3.5" />
							Editar
						</Button>
					)
				}
			>
				<div className="space-y-4">
					<DetailList
						items={[
							{ label: "Motivo", value: order.reason },
							{
								label: "Km de ingreso",
								value: order.odometer_km != null && formatKm(order.odometer_km),
								mono: true,
							},
						]}
					/>
					<NoteBlock
						label="Notas para el propietario"
						value={order.public_notes}
					/>
					<NoteBlock
						label={
							<span className="inline-flex items-center gap-1">
								<Lock className="size-3" aria-hidden="true" />
								Notas internas
							</span>
						}
						value={order.internal_notes}
					/>
				</div>
			</SectionCard>
			<SectionCard
				title="Vehículo y contacto"
				actions={
					<Button asChild variant="ghost" size="sm">
						<Link
							to="/taller/vehiculos/$vehicleId"
							params={{ vehicleId: order.vehicle_id }}
						>
							Ver ficha
							<ArrowRight className="size-3.5" />
						</Link>
					</Button>
				}
			>
				<DetailList
					items={[
						{ label: "Cliente", value: vehicle?.customer?.full_name },
						{
							label: "Teléfono",
							value: phone(vehicle?.customer?.phone),
							mono: true,
						},
						{ label: "Año", value: vehicle?.year },
					]}
				/>
			</SectionCard>
			<RecommendationsCard
				workshopID={workshopID}
				vehicleID={order.vehicle_id}
				workOrderID={order.id}
				currentKm={order.odometer_km ?? vehicle?.last_odometer_km}
				canWrite={canWrite}
			/>
			<OwnerInvitation
				workshopID={workshopID}
				vehicleID={order.vehicle_id}
				linked={vehicle?.owner_linked ?? vehicle?.status === "vinculado"}
				name={vehicle?.owner_name}
				canWrite={canWrite}
			/>
		</div>
	);
}

function ReadyConfirmDialog({
	orderNumber,
	open,
	isPending,
	onOpenChange,
	onConfirm,
}: {
	orderNumber: number;
	open: boolean;
	isPending: boolean;
	onOpenChange: (open: boolean) => void;
	onConfirm: () => void;
}) {
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent>
				<DialogHeader>
					<DialogTitle className="wrap-anywhere">
						¿Marcar la orden #{orderNumber} como lista?
					</DialogTitle>
					<DialogDescription>
						Al marcarla como lista se publica en el historial del vehículo y ya
						no se podrá editar. Si necesitás cambiar algo después, tendrás que
						agregar una corrección.
					</DialogDescription>
				</DialogHeader>
				<DialogFooter>
					<Button
						type="button"
						variant="outline"
						onClick={() => onOpenChange(false)}
					>
						Cancelar
					</Button>
					<Button
						type="button"
						loading={isPending}
						disabled={isPending}
						onClick={onConfirm}
					>
						<Check className="size-4" />
						Marcar como lista
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

function OrderDetail({
	workshopID,
	order,
	vehicle,
}: {
	workshopID: string;
	order: S["WorkOrderDetail"];
	vehicle?: S["Vehicle"];
}) {
	const a = orderActions(workshopID, order.id);
	const status = useWorkshopMutation(workshopID, a.status, {
		optimistic: {
			queryKey: queryKeys.workshop.order(workshopID, order.id),
			update: (previous, body) =>
				previous
					? { ...(previous as S["WorkOrderDetail"]), status: body.status }
					: previous,
		},
		invalidate: [
			queryKeys.workshop.order(workshopID, order.id),
			queryKeys.workshop.orderTracking(workshopID, order.id),
			queryKeys.workshop.ordersAll(workshopID),
			queryKeys.workshop.ordersPages(workshopID),
			queryKeys.workshop.history(workshopID, order.vehicle_id),
		],
	});
	const [cancelOpen, setCancelOpen] = useState(false);
	const [editOpen, setEditOpen] = useState(false);
	const [readyConfirmOpen, setReadyConfirmOpen] = useState(false);
	const nextStatus = next[order.status];
	const canWrite = useCanWriteWorkshop(order.branch_id);
	const closed = order.status === "listo" || order.status === "cancelado";
	const locked = closed || !canWrite;

	const handleAdvanceStatus = (target: S["WorkOrderStatus"]) => {
		if (target === "listo") {
			setReadyConfirmOpen(true);
			return;
		}
		status.mutate(
			{ status: target },
			{
				onSuccess: () =>
					toast.success(`Orden en ${statusLabel(target).toLowerCase()}`),
			},
		);
	};

	const handleConfirmReady = () => {
		status.mutate(
			{ status: "listo" },
			{
				onSuccess: () => {
					setReadyConfirmOpen(false);
					toast.success("Orden lista y publicada en el historial");
				},
			},
		);
	};

	return (
		<PageBody>
			<PageHeader
				back={<BackLink to="/taller/ordenes">Órdenes</BackLink>}
				eyebrow={`Orden #${order.number} · recibida el ${date(order.received_at)}`}
				title={
					<>
						<Plate value={vehicle?.plate} className="text-base" />
						{vehicle ? (
							`${vehicle.make} ${vehicle.model}`
						) : (
							<Skeleton className="h-7 w-48" />
						)}
					</>
				}
				badges={
					<>
						<OrderStatusBadge status={order.status} />
						{order.history_record_id && (
							<span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-seal-soft px-2 py-0.5 text-[11.5px] font-semibold whitespace-nowrap text-seal">
								<BadgeCheck className="size-3.5 shrink-0" />
								Publicada en el historial
							</span>
						)}
					</>
				}
				description={order.reason}
				actions={
					<OrderHeaderActions
						orderID={order.id}
						locked={locked}
						canWrite={canWrite}
						nextStatus={nextStatus}
						isPending={status.isPending}
						onEdit={() => setEditOpen(true)}
						onCancel={() => setCancelOpen(true)}
						onAdvance={handleAdvanceStatus}
					/>
				}
			/>

			<OrderProgressBar order={order} nextStatus={nextStatus} />

			<div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
				<div className="min-w-0 space-y-6">
					<OrderTrackingCard workshopID={workshopID} order={order} />
					<OrderIntakeCard
						workshopID={workshopID}
						order={order}
						canWrite={canWrite}
						locked={locked}
					/>
					<JobsCard workshopID={workshopID} order={order} locked={locked} />
					<OrderQuoteCard
						workshopID={workshopID}
						order={order}
						canWrite={canWrite}
						locked={locked}
						vehicle={formatVehicleSummary(vehicle)}
					/>
				</div>
				<OrderSidebar
					workshopID={workshopID}
					order={order}
					vehicle={vehicle}
					canWrite={canWrite}
					locked={locked}
					onEdit={() => setEditOpen(true)}
				/>
			</div>

			<EditOrderDialog
				workshopID={workshopID}
				order={order}
				open={editOpen}
				onOpenChange={setEditOpen}
			/>
			<CancelOrderDialog
				workshopID={workshopID}
				order={order}
				open={cancelOpen}
				onOpenChange={setCancelOpen}
			/>
			<ReadyConfirmDialog
				orderNumber={order.number}
				open={readyConfirmOpen}
				isPending={status.isPending}
				onOpenChange={setReadyConfirmOpen}
				onConfirm={handleConfirmReady}
			/>
		</PageBody>
	);
}

function NoteBlock({
	label,
	value,
}: {
	label: React.ReactNode;
	value?: string | null;
}) {
	return (
		<div className="border-t pt-3 text-[13px]">
			<p className="text-ink-3">{label}</p>
			<p className="mt-1 whitespace-pre-line wrap-anywhere">
				{value || <Missing>Sin notas</Missing>}
			</p>
		</div>
	);
}

function JobsCard({
	workshopID,
	order,
	locked,
}: {
	workshopID: string;
	order: S["WorkOrderDetail"];
	locked: boolean;
}) {
	const a = orderActions(workshopID, order.id);
	const orderInvalidations = [
		queryKeys.workshop.order(workshopID, order.id),
		queryKeys.workshop.ordersPages(workshopID),
	];
	const deleteJob = useWorkshopMutation(workshopID, a.deleteJob, {
		invalidate: orderInvalidations,
	});
	const deletePart = useWorkshopMutation(workshopID, a.deletePart, {
		invalidate: orderInvalidations,
	});
	const [jobOpen, setJobOpen] = useState(false);
	const [partFor, setPartFor] = useState<{
		id: string;
		description: string;
	} | null>(null);
	const [removing, setRemoving] = useState<S["JobDetail"] | null>(null);
	const [removingPart, setRemovingPart] = useState<{
		jobID: string;
		partID: string;
		name: string;
	} | null>(null);
	const total = order.jobs.reduce(
		(sum, j) =>
			sum +
			amountCents(j.labor_price) +
			j.parts.reduce((s, p) => s + lineCents(p.quantity, p.unit_price), 0),
		0,
	);

	return (
		<SectionCard
			title="Trabajos y piezas"
			description="Lo que se le cobra al cliente en esta orden."
			actions={
				!locked && (
					<Button size="sm" onClick={() => setJobOpen(true)}>
						<Plus className="size-4" />
						Agregar trabajo
					</Button>
				)
			}
			bodyClassName="p-0 sm:p-0"
		>
			{!order.jobs.length ? (
				<EmptyState
					icon={Wrench}
					title="Sin trabajos todavía"
					description="Agregá cada trabajo con su mano de obra; después le sumás las piezas que usaste."
					action={
						!locked && (
							<Button variant="outline" onClick={() => setJobOpen(true)}>
								<Plus className="size-4" />
								Agregar trabajo
							</Button>
						)
					}
				/>
			) : (
				<ul className="divide-y">
					{order.jobs.map((j) => (
						<li key={j.id} className="px-4 py-4 sm:px-5">
							<div className="flex items-start gap-3">
								<div className="min-w-0 flex-1">
									<p className="flex flex-wrap items-center gap-2 text-[13.5px] font-semibold wrap-anywhere">
										<span className="min-w-0 wrap-anywhere">
											{j.description}
										</span>
										{j.category && (
											<span className="shrink-0 rounded bg-secondary px-1.5 py-px text-[10.5px] font-medium whitespace-nowrap text-ink-2">
												{categoryLabels[j.category]}
											</span>
										)}
									</p>
									<p className="text-xs text-ink-3">Mano de obra</p>
								</div>
								<span className="shrink-0 pt-0.5 font-mono text-[13px] tabular-nums">
									{money(j.labor_price || 0)}
								</span>
								{!locked && (
									<Button
										variant="ghost"
										size="icon"
										className="-my-2 size-10 shrink-0 text-ink-3 hover:text-destructive"
										aria-label={`Eliminar trabajo ${j.description}`}
										title="Eliminar trabajo"
										onClick={() => setRemoving(j)}
									>
										<Trash2 className="size-4" />
									</Button>
								)}
							</div>
							{j.parts.length > 0 && (
								<ul className="mt-3 space-y-2 border-l-2 pl-3 sm:space-y-1.5">
									{j.parts.map((p) => (
										<li
											key={p.id}
											className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] sm:flex-nowrap"
										>
											<span
												title={p.brand ? `${p.name} · ${p.brand}` : p.name}
												className="min-w-0 basis-full font-medium wrap-anywhere sm:basis-auto sm:flex-1 sm:truncate sm:font-normal"
											>
												{p.name}
												{p.brand && (
													<span className="font-normal text-ink-3">
														{" "}
														· {p.brand}
													</span>
												)}
											</span>
											<span className="shrink-0 font-mono text-xs text-ink-3 tabular-nums">
												{number(p.quantity)} × {money(p.unit_price || 0)}
											</span>
											<span className="ml-auto shrink-0 text-right font-mono text-[13px] tabular-nums sm:ml-0 sm:min-w-20">
												{money(
													formatCents(lineCents(p.quantity, p.unit_price)),
												)}
											</span>
											{!locked && (
												<Button
													variant="ghost"
													size="icon"
													className="size-10 shrink-0 text-ink-3 hover:text-destructive"
													aria-label={`Quitar pieza ${p.name}`}
													title="Quitar pieza"
													onClick={() =>
														setRemovingPart({
															jobID: j.id,
															partID: p.id,
															name: p.name,
														})
													}
												>
													<X className="size-4" />
												</Button>
											)}
										</li>
									))}
								</ul>
							)}
							{!locked && (
								<Button
									variant="ghost"
									size="sm"
									className="mt-2 -ml-2 text-seal hover:text-seal"
									onClick={() => setPartFor(j)}
								>
									<Plus className="size-3.5" />
									Agregar pieza
								</Button>
							)}
						</li>
					))}
				</ul>
			)}
			<div className="flex items-center justify-between border-t bg-secondary/30 px-4 py-3 sm:px-5">
				<span className="text-[13px] font-medium text-ink-2">
					Total a cobrar
				</span>
				<span className="font-display text-xl font-bold tabular-nums">
					{money(formatCents(total))}
				</span>
			</div>

			<JobDialog
				workshopID={workshopID}
				orderID={order.id}
				open={jobOpen}
				onOpenChange={setJobOpen}
			/>
			<PartDialog
				workshopID={workshopID}
				orderID={order.id}
				job={partFor}
				onOpenChange={(open) => !open && setPartFor(null)}
			/>
			<Dialog
				open={!!removing}
				onOpenChange={(open) => !open && setRemoving(null)}
			>
				<DialogContent>
					<DialogHeader>
						<DialogTitle className="wrap-anywhere">
							¿Eliminar «{removing?.description}»?
						</DialogTitle>
						<DialogDescription>
							{removing?.parts.length
								? `También se quitan sus ${plural(removing.parts.length, "pieza", "piezas")}.`
								: "Se quita de la orden y del total a cobrar."}
						</DialogDescription>
					</DialogHeader>
					<DialogFooter>
						<Button variant="outline" onClick={() => setRemoving(null)}>
							Volver
						</Button>
						<Button
							variant="destructive"
							loading={deleteJob.isPending}
							disabled={deleteJob.isPending}
							onClick={() =>
								removing &&
								deleteJob.mutate(removing.id, {
									onSuccess: () => {
										toast.success("Trabajo eliminado");
										setRemoving(null);
									},
								})
							}
						>
							Eliminar trabajo
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
			<Dialog
				open={!!removingPart}
				onOpenChange={(open) => !open && setRemovingPart(null)}
			>
				<DialogContent>
					<DialogHeader>
						<DialogTitle className="wrap-anywhere">
							¿Quitar pieza «{removingPart?.name}»?
						</DialogTitle>
						<DialogDescription>
							Se quita de este trabajo y del total a cobrar de la orden.
						</DialogDescription>
					</DialogHeader>
					<DialogFooter>
						<Button
							type="button"
							variant="outline"
							onClick={() => setRemovingPart(null)}
						>
							Volver
						</Button>
						<Button
							type="button"
							variant="destructive"
							loading={deletePart.isPending}
							disabled={deletePart.isPending}
							onClick={() =>
								removingPart &&
								deletePart.mutate(
									{ jobID: removingPart.jobID, partID: removingPart.partID },
									{
										onSuccess: () => {
											toast.success("Pieza quitada");
											setRemovingPart(null);
										},
									},
								)
							}
						>
							Quitar pieza
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</SectionCard>
	);
}
