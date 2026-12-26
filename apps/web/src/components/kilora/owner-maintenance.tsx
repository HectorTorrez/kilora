import { zodResolver } from "@hookform/resolvers/zod";
import type { components } from "@kilora/contracts";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Form } from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import { errorMessage } from "@/lib/api";
import { day, km, plural, shortDate } from "@/lib/format";
import {
	ownerActions,
	ownerMaintenanceQuery,
	useOwnerMutation,
} from "@/lib/owner";
import { queryKeys } from "@/lib/query-keys";
import { useDialogSession } from "@/lib/use-dialog-session";
import { cn } from "@/lib/utils";
import { FormDialog } from "./form-dialog";
import {
	CancelButton,
	FormActions,
	NumberField,
	SubmitButton,
} from "./form-fields";
import { HelpTip } from "./workshop-ui";

type Item = components["schemas"]["OwnerMaintenanceItem"];

export function OwnerMaintenanceCard({
	vehicleID,
	email,
	emailsAllowed,
	onUpdateKm,
	onAddService,
}: {
	vehicleID: string;
	email: string;
	emailsAllowed: boolean;
	onUpdateKm: () => void;
	onAddService: () => void;
}) {
	const plan = useQuery(ownerMaintenanceQuery(vehicleID));
	const [editing, setEditing] = useState<Item | null>(null);
	const intervalDialog = useDialogSession(editing);
	if (plan.isPending)
		return (
			<Skeleton
				className="h-52 rounded-xl"
				aria-label="Cargando próximo mantenimiento…"
			/>
		);
	if (!plan.data)
		return (
			<Alert variant="destructive">
				<AlertDescription>
					No pudimos cargar tu plan de mantenimiento.
					<Button
						type="button"
						variant="link"
						loading={plan.isFetching}
						onClick={() => plan.refetch()}
					>
						Reintentar
					</Button>
				</AlertDescription>
			</Alert>
		);
	const data = plan.data;
	const known = data.items.filter((item) => item.status !== "sin_historial");
	const featured = known.slice(0, 3);
	const featuredCategories = new Set(featured.map((item) => item.category));
	const remaining = data.items.filter(
		(item) => !featuredCategories.has(item.category),
	);
	return (
		<Card className="gap-4 py-5 shadow-none">
			<CardHeader className="gap-1.5 px-5">
				<h2 className="flex items-center gap-1 font-display text-base font-bold">
					Próximo mantenimiento{" "}
					<HelpTip text="Son estimaciones según tus servicios registrados. Sigue también el manual del vehículo y a tu taller." />
				</h2>
			</CardHeader>
			<CardContent className="space-y-4 px-5">
				{data.odometer_stale && (
					<div className="space-y-2.5">
						<p className="text-xs leading-relaxed text-ink-2 tabular-nums sm:text-sm">
							{data.last_odometer_at
								? `El último kilometraje es del ${shortDate(data.last_odometer_at)}.`
								: "Falta el kilometraje actual."}
						</p>
						<Button
							type="button"
							variant="outline"
							size="sm"
							onClick={onUpdateKm}
						>
							Actualizar kilometraje
						</Button>
					</div>
				)}
				{known.length === 0 ? (
					<div>
						<p className="text-sm text-ink-2">
							Agrega tu último cambio de aceite, frenos o batería y aquí verás
							cuándo toca el próximo.
						</p>{" "}
						<Button
							type="button"
							variant="outline"
							size="sm"
							className="mt-3"
							onClick={onAddService}
						>
							Agregar servicio
						</Button>
					</div>
				) : (
					<ul className="divide-y">
						{featured.map((item) => (
							<MaintenanceRow
								key={item.category}
								item={item}
								onEdit={setEditing}
							/>
						))}
					</ul>
				)}
				{remaining.length > 0 && (
					<details className="group border-t">
						<summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-2.5 text-sm font-medium [&::-webkit-details-marker]:hidden">
							Ver todo el plan
							<ChevronDown
								className="size-4 shrink-0 text-ink-3 transition-transform duration-200 ease-out group-open:rotate-180"
								aria-hidden
							/>
						</summary>
						<ul className="divide-y">
							{remaining.map((item) => (
								<MaintenanceRow
									key={item.category}
									item={item}
									onEdit={setEditing}
								/>
							))}
						</ul>
					</details>
				)}
				<MaintenanceEmailPreferences
					vehicleID={vehicleID}
					email={email}
					emailsAllowed={emailsAllowed}
					enabled={data.email_reminders}
				/>
			</CardContent>
			{intervalDialog.value && (
				<IntervalDialog
					key={`${intervalDialog.value.category}-${intervalDialog.key}`}
					open={editing !== null}
					vehicleID={vehicleID}
					item={intervalDialog.value}
					onClose={() => setEditing(null)}
				/>
			)}
		</Card>
	);
}

function EmailReminderSwitch({
	id,
	enabled,
	pending,
	onToggle,
}: {
	id: string;
	enabled: boolean;
	pending: boolean;
	onToggle: () => void;
}) {
	return (
		<button
			id={id}
			type="button"
			role="switch"
			aria-checked={enabled}
			aria-label="Recibir avisos por correo para este vehículo"
			disabled={pending}
			className={cn(
				"inline-flex h-7 w-12 shrink-0 items-center rounded-full border p-0.5 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
				enabled ? "border-seal bg-seal" : "border-input bg-muted",
			)}
			onClick={onToggle}
		>
			<span
				aria-hidden
				className={cn(
					"size-5.5 rounded-full bg-background shadow-sm transition-transform",
					enabled && "translate-x-5",
				)}
			/>
		</button>
	);
}

function MaintenanceEmailPreferences({
	vehicleID,
	email,
	emailsAllowed,
	enabled,
}: {
	vehicleID: string;
	email: string;
	emailsAllowed: boolean;
	enabled: boolean;
}) {
	const reminders = useOwnerMutation(
		(next: boolean) => ownerActions.maintenanceEmail(vehicleID, next),
		{
			invalidateKeys: [
				queryKeys.owner.maintenance(vehicleID),
				queryKeys.owner.vehicle(vehicleID),
			],
		},
	);
	const switchId = `vehicle-email-reminders-${vehicleID}`;

	const handleToggle = () => {
		const message = enabled
			? "Avisos por correo desactivados"
			: "Avisos por correo activados";
		reminders.mutate(!enabled, {
			onSuccess: () => toast.success(message),
			onError: (error) => toast.error(errorMessage(error)),
		});
	};

	return (
		<div className="border-t pt-4">
			<div className="flex items-center justify-between gap-3">
				<p className="flex items-center gap-1">
					<label
						htmlFor={emailsAllowed ? switchId : undefined}
						className={cn(
							"text-sm font-medium",
							emailsAllowed && "cursor-pointer",
						)}
					>
						Avisos por correo
					</label>
					<HelpTip
						text={`Te escribimos a ${email} cuando se acerque una revisión, máximo una vez por semana.`}
					/>
				</p>
				{emailsAllowed ? (
					<EmailReminderSwitch
						id={switchId}
						enabled={enabled}
						pending={reminders.isPending}
						onToggle={handleToggle}
					/>
				) : (
					<Button asChild variant="outline" size="sm">
						<Link
							to="/mis-vehiculos/cuenta"
							search={{ seccion: "notificaciones" }}
						>
							Activar en Mi cuenta
						</Link>
					</Button>
				)}
			</div>
		</div>
	);
}

function formatMaintenanceInterval(item: Item) {
	return [
		item.interval_km > 0 ? km(item.interval_km) : null,
		item.interval_months > 0
			? plural(item.interval_months, "mes", "meses")
			: null,
	]
		.filter(Boolean)
		.join(" o ");
}

function formatNextMaintenance(item: Item) {
	const targets = [
		item.due_date ? day(item.due_date) : null,
		item.due_km !== null ? km(item.due_km) : null,
	].filter(Boolean);
	if (targets.length === 0) {
		return "Agrega el kilometraje del último servicio para estimar la próxima revisión.";
	}
	return `Próxima: ${targets.join(" o ")}`;
}

function formatLastMaintenance(item: Item) {
	if (!item.last_performed_on) return null;
	return [
		item.last_summary,
		day(item.last_performed_on),
		item.last_odometer_km !== null ? km(item.last_odometer_km) : null,
	]
		.filter(Boolean)
		.join(", ");
}

function MaintenanceRow({
	item,
	onEdit,
}: {
	item: Item;
	onEdit: (item: Item) => void;
}) {
	const interval = formatMaintenanceInterval(item);
	const lastDetails = formatLastMaintenance(item);

	return (
		<li className="py-3">
			<div className="flex items-start justify-between gap-2">
				<div className="flex min-w-0 flex-wrap items-center gap-1.5">
					<h3 className="min-w-0 text-sm font-semibold wrap-anywhere">
						{item.label}
					</h3>
					{(item.status === "vencido" || item.status === "proximo") && (
						<Badge
							variant={item.status === "vencido" ? "destructive" : "secondary"}
							className={
								item.status === "proximo" ? "bg-warn-soft text-warn" : undefined
							}
						>
							{item.status === "vencido" ? "Revisión pendiente" : "Próximo"}
						</Badge>
					)}
				</div>
				<Button
					type="button"
					variant="ghost"
					size="xs"
					className="shrink-0 text-ink-3 hover:text-foreground"
					aria-label={`Ajustar intervalo de ${item.label}`}
					onClick={() => onEdit(item)}
				>
					Ajustar
				</Button>
			</div>
			{lastDetails ? (
				<>
					<p className="mt-1.5 text-sm leading-snug tabular-nums wrap-anywhere">
						{formatNextMaintenance(item)}
					</p>
					<p className="mt-1 text-xs text-ink-2 tabular-nums wrap-anywhere">
						Último: {lastDetails}
					</p>
				</>
			) : (
				<p className="mt-1 text-xs text-ink-2">Sin servicio registrado.</p>
			)}
			<p className="mt-1 text-xs text-ink-3 tabular-nums wrap-anywhere">
				Cada {interval}
			</p>
		</li>
	);
}

const intervalNumber = (max: number) =>
	z
		.string()
		.trim()
		.refine(
			(value) => value === "" || (/^\d+$/.test(value) && Number(value) <= max),
			`Ingresa un número entero entre 0 y ${max}`,
		);
const intervalSchema = z
	.object({ km: intervalNumber(1000000), months: intervalNumber(120) })
	.refine((value) => Number(value.km) > 0 || Number(value.months) > 0, {
		path: ["km"],
		message: "Indica al menos un intervalo mayor que cero",
	});

function IntervalDialog({
	open,
	vehicleID,
	item,
	onClose,
}: {
	open: boolean;
	vehicleID: string;
	item: Item;
	onClose: () => void;
}) {
	const form = useForm({
		resolver: zodResolver(intervalSchema),
		defaultValues: {
			km: String(item.interval_km || ""),
			months: String(item.interval_months || ""),
		},
	});
	const maintenanceKeys = [
		queryKeys.owner.maintenance(vehicleID),
		queryKeys.owner.vehicle(vehicleID),
	] as const;
	const save = useOwnerMutation(
		(body: components["schemas"]["MaintenanceIntervalInput"]) =>
			ownerActions.maintenanceInterval(vehicleID, item.category, body),
		{ invalidateKeys: maintenanceKeys },
	);
	const reset = useOwnerMutation(
		() => ownerActions.resetMaintenanceInterval(vehicleID, item.category),
		{ invalidateKeys: maintenanceKeys },
	);
	const pending = save.isPending || reset.isPending;
	const saved = () => {
		toast.success("Intervalo actualizado");
		onClose();
	};
	return (
		<FormDialog
			open={open}
			onOpenChange={(next) => {
				if (!next && !pending) onClose();
			}}
			title={`Intervalo de ${item.label.toLowerCase()}`}
			description="Si indicas ambos, cuenta el que ocurra primero."
			className="sm:max-w-md"
		>
			<div className="grid gap-5">
				<Form {...form}>
					<form
						className="grid gap-5"
						onSubmit={form.handleSubmit((values) =>
							save.mutate(
								{ km: Number(values.km), months: Number(values.months) },
								{
									onSuccess: saved,
									onError: (error) => toast.error(errorMessage(error)),
								},
							),
						)}
					>
						<NumberField
							name="km"
							label="Cada cuántos kilómetros"
							optional
							min={0}
							max={1000000}
							step={1}
						/>
						<NumberField
							name="months"
							label="Cada cuántos meses"
							optional
							min={0}
							max={120}
							step={1}
						/>
						<FormActions>
							<CancelButton onClick={onClose} disabled={pending} />
							<SubmitButton pending={pending}>Guardar</SubmitButton>
						</FormActions>
					</form>
				</Form>
				{item.custom_interval && (
					<Button
						type="button"
						variant="ghost"
						loading={reset.isPending}
						disabled={pending}
						onClick={() =>
							reset.mutate(undefined, {
								onSuccess: saved,
								onError: (error) => toast.error(errorMessage(error)),
							})
						}
					>
						Volver al intervalo recomendado
					</Button>
				)}
			</div>
		</FormDialog>
	);
}
