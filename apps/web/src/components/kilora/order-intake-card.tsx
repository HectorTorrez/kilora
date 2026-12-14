import type { components } from "@kilora/contracts";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
	AlertTriangle,
	Camera,
	Check,
	Fuel,
	Gauge,
	ShieldCheck,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { OrderIntakeEditor } from "@/components/kilora/order-intake-editor";
import { SectionCard } from "@/components/kilora/workshop-ui";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useWorkshopMutation } from "@/features/taller/mutation";
import {
	intakeActions,
	orderIntakeQuery,
} from "@/features/taller/order-intake";
import { errorMessage } from "@/lib/api";
import { km as formatKm } from "@/lib/format";
import {
	belongingLabel,
	emptyIntakeDraft,
	fuelLevelMeta,
	hasIntakeDraftData,
	type IntakeDraftState,
	PHOTO_SLOT_LABELS,
	toIntakeInput,
	type WorkOrderIntakePhotoMeta,
	warningLightMeta,
	workshopIntakePhotoUrl,
} from "@/lib/intake";
import { trackingDate } from "@/lib/order-tracking";
import { queryKeys } from "@/lib/query-keys";
import { cn } from "@/lib/utils";

type S = components["schemas"];
type IntakeData = Pick<
	S["WorkOrderIntake"],
	| "odometer_km"
	| "fuel_level"
	| "warning_lights"
	| "belongings"
	| "exterior_notes"
	| "recorded_at"
	| "photos"
> & {
	recorded_by_name?: string;
};

export function IntakeSummaryView({
	intake,
	photoUrl,
}: {
	intake: IntakeData;
	photoUrl: (photoID: string) => string;
}) {
	const [previewPhoto, setPreviewPhoto] =
		useState<WorkOrderIntakePhotoMeta | null>(null);
	const fuel = fuelLevelMeta(intake.fuel_level);

	return (
		<div className="space-y-4">
			<div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-seal/30 bg-seal-soft/45 px-3 py-2 text-xs">
				<span className="flex items-center gap-1.5 font-semibold text-seal">
					<ShieldCheck className="size-4 shrink-0" aria-hidden />
					Acta inmutable registrada el {trackingDate(intake.recorded_at)}
				</span>
				{intake.recorded_by_name && (
					<span className="text-ink-3">Por {intake.recorded_by_name}</span>
				)}
			</div>

			<div className="grid gap-3 sm:grid-cols-2">
				<div className="rounded-md border bg-background/60 p-3">
					<p className="flex items-center gap-1.5 text-xs text-ink-3">
						<Gauge className="size-3.5" aria-hidden />
						Kilometraje al ingreso
					</p>
					<p className="mt-1 font-display text-lg font-bold tabular-nums">
						{intake.odometer_km != null
							? formatKm(intake.odometer_km)
							: "No registrado"}
					</p>
				</div>
				<div className="rounded-md border bg-background/60 p-3">
					<p className="flex items-center gap-1.5 text-xs text-ink-3">
						<Fuel className="size-3.5" aria-hidden />
						Combustible
					</p>
					{fuel ? (
						<div className="mt-1.5 space-y-1.5">
							<p className="text-sm font-semibold">{fuel.label}</p>
							<div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
								<div
									className={cn(
										"h-full rounded-full transition-all",
										fuel.percent <= 10 ? "bg-destructive" : "bg-seal",
									)}
									style={{ width: `${fuel.percent}%` }}
								/>
							</div>
						</div>
					) : (
						<p className="mt-1 text-sm text-ink-3">No registrado</p>
					)}
				</div>
			</div>

			<div className="space-y-1.5">
				<p className="text-xs font-medium text-ink-3">
					Testigos encendidos en el tablero
				</p>
				{intake.warning_lights.length > 0 ? (
					<div className="flex flex-wrap gap-1.5">
						{intake.warning_lights.map((light) => {
							const meta = warningLightMeta(light);
							return (
								<span
									key={light}
									className={cn(
										"inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium",
										meta.severity === "critical"
											? "border-destructive/40 bg-destructive/10 text-destructive"
											: "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300",
									)}
								>
									<AlertTriangle className="size-3" aria-hidden />
									{meta.label}
								</span>
							);
						})}
					</div>
				) : (
					<p className="text-xs text-ink-3">
						Sin testigos de alerta reportados al ingreso.
					</p>
				)}
			</div>

			{intake.belongings.length > 0 && (
				<div className="space-y-1.5">
					<p className="text-xs font-medium text-ink-3">
						Pertenencias recibidas
					</p>
					<div className="flex flex-wrap gap-1.5">
						{intake.belongings.map((item) => (
							<span
								key={item}
								className="inline-flex items-center gap-1 rounded-full border bg-secondary/40 px-2.5 py-0.5 text-xs font-medium text-ink-2"
							>
								<Check className="size-3 text-seal" aria-hidden />
								{belongingLabel(item)}
							</span>
						))}
					</div>
				</div>
			)}

			{intake.exterior_notes && (
				<div className="space-y-1">
					<p className="text-xs font-medium text-ink-3">
						Detalles previos y observaciones
					</p>
					<p className="rounded-md border bg-background/60 p-3 text-sm whitespace-pre-line wrap-anywhere">
						{intake.exterior_notes}
					</p>
				</div>
			)}

			{intake.photos.length > 0 && (
				<div className="space-y-2">
					<p className="text-xs font-medium text-ink-3">
						Evidencia fotográfica ({intake.photos.length})
					</p>
					<div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
						{intake.photos.map((photo) => (
							<button
								key={photo.id}
								type="button"
								onClick={() => setPreviewPhoto(photo)}
								className="group relative aspect-[4/3] overflow-hidden rounded-md border bg-secondary/30 text-left"
							>
								<img
									src={photoUrl(photo.id)}
									alt={PHOTO_SLOT_LABELS[photo.slot]}
									loading="lazy"
									decoding="async"
									className="size-full object-cover transition-transform group-hover:scale-105"
								/>
								<span className="absolute inset-x-0 bottom-0 bg-black/65 px-2 py-1 text-[11px] font-medium text-white">
									{PHOTO_SLOT_LABELS[photo.slot]}
								</span>
							</button>
						))}
					</div>
				</div>
			)}

			<Dialog
				open={!!previewPhoto}
				onOpenChange={(open) => !open && setPreviewPhoto(null)}
			>
				<DialogContent className="max-w-3xl">
					<DialogHeader>
						<DialogTitle>
							{previewPhoto ? PHOTO_SLOT_LABELS[previewPhoto.slot] : ""}
						</DialogTitle>
					</DialogHeader>
					{previewPhoto && (
						<img
							src={photoUrl(previewPhoto.id)}
							alt={PHOTO_SLOT_LABELS[previewPhoto.slot]}
							className="max-h-[75vh] w-full rounded-md object-contain"
						/>
					)}
				</DialogContent>
			</Dialog>
		</div>
	);
}

export function OrderIntakeCard({
	workshopID,
	order,
	canWrite,
	locked,
}: {
	workshopID: string;
	order: S["WorkOrderDetail"];
	canWrite: boolean;
	locked: boolean;
}) {
	const qc = useQueryClient();
	const intakeQuery = useQuery(orderIntakeQuery(workshopID, order.id));
	const [editing, setEditing] = useState(false);
	const [draft, setDraft] = useState<IntakeDraftState>(() =>
		emptyIntakeDraft(
			order.odometer_km != null ? String(order.odometer_km) : "",
		),
	);
	const [submitError, setSubmitError] = useState<string | null>(null);

	const saveIntake = useWorkshopMutation(
		workshopID,
		intakeActions(workshopID, order.id).create,
		{ inlineErrors: true, background: true },
	);

	async function handleSave() {
		setSubmitError(null);
		if (!hasIntakeDraftData(draft)) {
			setSubmitError(
				"Agregá al menos una foto, kilometraje, combustible o nota para registrar el acta.",
			);
			return;
		}
		try {
			const created = await saveIntake.mutateAsync(toIntakeInput(draft));
			qc.setQueryData(queryKeys.workshop.orderIntake(workshopID, order.id), {
				intake: created,
			});
			void qc.invalidateQueries({
				queryKey: queryKeys.workshop.order(workshopID, order.id),
			});
			setEditing(false);
			toast.success("Acta de recepción registrada");
		} catch (err) {
			setSubmitError(errorMessage(err));
		}
	}

	if (intakeQuery.isLoading) {
		return (
			<SectionCard title="Acta de recepción">
				<Skeleton className="h-24" />
			</SectionCard>
		);
	}

	const intake = intakeQuery.data?.intake ?? null;

	return (
		<SectionCard
			title="Acta de recepción"
			description={
				intake
					? "Constancia fechada de cómo ingresó el vehículo. También se muestra en el enlace de seguimiento del cliente."
					: "Documentá tablero, combustible, testigos y estado exterior al recibir el vehículo para evitar reclamos."
			}
			actions={
				!intake && !locked && canWrite && !editing ? (
					<Button
						type="button"
						size="sm"
						variant="outline"
						onClick={() => setEditing(true)}
					>
						<Camera className="size-4" aria-hidden />
						Registrar recepción
					</Button>
				) : undefined
			}
		>
			{intake ? (
				<IntakeSummaryView
					intake={intake}
					photoUrl={(photoID) =>
						workshopIntakePhotoUrl(workshopID, order.id, photoID)
					}
				/>
			) : editing ? (
				<div className="space-y-4">
					<OrderIntakeEditor
						workshopID={workshopID}
						value={draft}
						onChange={setDraft}
						disabled={saveIntake.isPending}
					/>
					{submitError && (
						<Alert variant="destructive">
							<AlertDescription className="text-xs">
								{submitError}
							</AlertDescription>
						</Alert>
					)}
					<div className="flex flex-wrap items-center justify-between gap-2 border-t pt-4">
						<p className="text-xs text-ink-3">
							Una vez guardada, el acta queda fechada y no se puede editar.
						</p>
						<div className="flex gap-2">
							<Button
								type="button"
								variant="outline"
								disabled={saveIntake.isPending}
								onClick={() => {
									setEditing(false);
									setSubmitError(null);
									setDraft(
										emptyIntakeDraft(
											order.odometer_km != null
												? String(order.odometer_km)
												: "",
										),
									);
								}}
							>
								Cancelar
							</Button>
							<Button
								type="button"
								loading={saveIntake.isPending}
								disabled={saveIntake.isPending}
								onClick={() => void handleSave()}
							>
								Guardar acta inmutable
							</Button>
						</div>
					</div>
				</div>
			) : (
				<div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-dashed bg-secondary/20 p-4">
					<div className="space-y-1">
						<p className="text-sm font-medium">
							Sin acta de recepción registrada
						</p>
						<p className="text-xs text-ink-3">
							{locked
								? "La orden ya está cerrada y no registró acta al ingreso."
								: "Escaneá el tablero con IA y adjuntá fotos del exterior en menos de un minuto."}
						</p>
					</div>
					{!locked && canWrite && (
						<Button type="button" size="sm" onClick={() => setEditing(true)}>
							<Camera className="size-4" aria-hidden />
							Recepción express
						</Button>
					)}
				</div>
			)}
		</SectionCard>
	);
}
