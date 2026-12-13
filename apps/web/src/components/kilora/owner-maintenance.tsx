import { zodResolver } from "@hookform/resolvers/zod";
import type { components } from "@kilora/contracts";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
	Bell,
	BellOff,
	CalendarClock,
	ChevronDown,
	Mail,
	Settings2,
} from "lucide-react";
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
import { FormActions, NumberField, SubmitButton } from "./form-fields";

type Item = components["schemas"]["OwnerMaintenanceItem"];
const statuses: Record<Item["status"], string> = {
	sin_historial: "Sin registro",
	sin_kilometraje: "Falta kilometraje",
	programado: "Programado",
	proximo: "Próximo",
	vencido: "Revisión pendiente",
};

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
				<h2 className="flex items-center gap-2 font-display text-base font-bold">
					<CalendarClock className="size-4 shrink-0 text-seal" aria-hidden />
					Próximo mantenimiento
				</h2>
				<p className="text-xs leading-relaxed text-ink-3 sm:text-sm sm:text-ink-2">
					Estimaciones según tus servicios registrados. Seguí el manual del
					fabricante y la indicación de tu taller.
				</p>
			</CardHeader>
			<CardContent className="space-y-4 px-5">
				{data.odometer_stale && (
					<div className="flex flex-col gap-2.5 rounded-lg bg-muted p-3">
						<p className="text-xs leading-relaxed text-ink-2 tabular-nums sm:text-sm">
							{data.last_odometer_at
								? `Tu última lectura es del ${shortDate(data.last_odometer_at)}.`
								: "Todavía no hay una lectura de kilometraje."}{" "}
							Actualizala para mejorar las estimaciones.
						</p>
						<Button
							type="button"
							variant="outline"
							size="sm"
							className="w-fit bg-card"
							onClick={onUpdateKm}
						>
							Actualizar kilometraje
						</Button>
					</div>
				)}
				{known.length === 0 ? (
					<div className="rounded-lg border border-dashed p-4">
						<p className="text-sm font-medium">
							Tu plan empieza con un servicio
						</p>
						<p className="mt-1 text-xs leading-relaxed text-ink-2 sm:text-sm">
							Agregá tu último cambio de aceite, frenos o batería. Sin ese
							registro no podemos estimar la próxima revisión.
						</p>
						<Button
							type="button"
							variant="outline"
							size="sm"
							className="mt-3"
							onClick={onAddService}
						>
							Agregar un servicio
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
					<details className="group rounded-lg border px-3">
						<summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-2.5 text-sm font-medium [&::-webkit-details-marker]:hidden">
							Ver el resto del plan ({remaining.length}) y ajustar intervalos
							<ChevronDown
								className="size-4 shrink-0 text-ink-3 transition-transform duration-200 ease-out group-open:rotate-180"
								aria-hidden
							/>
						</summary>
						<ul className="divide-y border-t">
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

function emailPreferenceBadge(emailsAllowed: boolean, enabled: boolean) {
	if (!emailsAllowed) {
		return {
			label: "Pausados",
			className: "border-warn/30 bg-warn-soft text-warn",
		};
	}
	if (enabled) {
		return {
			label: "Activos",
			className: "border-ok/25 bg-ok-soft text-ok",
		};
	}
	return { label: "Desactivados", className: undefined };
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

function EmailReminderDetails({
	emailsAllowed,
	enabled,
	email,
	pending,
}: {
	emailsAllowed: boolean;
	enabled: boolean;
	email: string;
	pending: boolean;
}) {
	if (!emailsAllowed) {
		return (
			<div className="mt-2.5 space-y-2.5">
				<p className="text-xs leading-relaxed text-ink-2">
					Tenés pausados los correos de mantenimiento para todos tus vehículos.
					Activalos en tu cuenta para recibir avisos de este carro.
				</p>
				<Button asChild variant="outline" size="sm" className="bg-card">
					<Link
						to="/mis-vehiculos/cuenta"
						search={{ seccion: "notificaciones" }}
					>
						Activar en Mi cuenta
					</Link>
				</Button>
			</div>
		);
	}

	return (
		<div className="mt-2 space-y-1.5 text-xs leading-relaxed text-ink-2">
			<p className="wrap-anywhere">
				{enabled ? (
					<>
						Te avisaremos a{" "}
						<span className="font-medium text-foreground">{email}</span> cuando
						toque un mantenimiento de este vehículo.
					</>
				) : (
					"Activalo para recibir un correo cuando se acerque una revisión de este vehículo."
				)}
			</p>
			<p className="flex items-start gap-1.5 text-[11.5px] text-ink-3">
				<Mail className="mt-0.5 size-3.5 shrink-0" aria-hidden />
				<span>
					Sin spam: máximo un correo por semana si hay servicios próximos, o uno
					al mes para recordar actualizar el kilometraje.
				</span>
			</p>
			{pending && (
				<output className="block text-[11.5px] font-medium text-seal">
					Guardando…
				</output>
			)}
		</div>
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
	const active = emailsAllowed && enabled;
	const badge = emailPreferenceBadge(emailsAllowed, enabled);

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
			<div className="rounded-lg border bg-muted/40 p-3.5">
				<div className="flex items-start justify-between gap-3">
					<div className="min-w-0">
						<div className="flex flex-wrap items-center gap-2">
							{active ? (
								<Bell className="size-4 shrink-0 text-seal" aria-hidden />
							) : (
								<BellOff className="size-4 shrink-0 text-ink-3" aria-hidden />
							)}
							<label
								htmlFor={emailsAllowed ? switchId : undefined}
								className={cn(
									"text-sm font-semibold",
									emailsAllowed && "cursor-pointer",
								)}
							>
								Avisos por correo
							</label>
							<Badge variant="secondary" className={badge.className}>
								{badge.label}
							</Badge>
						</div>
					</div>
					{emailsAllowed && (
						<EmailReminderSwitch
							id={switchId}
							enabled={enabled}
							pending={reminders.isPending}
							onToggle={handleToggle}
						/>
					)}
				</div>

				<EmailReminderDetails
					emailsAllowed={emailsAllowed}
					enabled={enabled}
					email={email}
					pending={reminders.isPending}
				/>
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
		return "Agregá el kilometraje del último servicio para estimar la próxima revisión.";
	}
	const qualifier = targets.length === 2 ? " (lo que ocurra primero)" : "";
	return `Próxima: ${targets.join(" o ")}${qualifier}.`;
}

function formatLastMaintenance(item: Item) {
	if (!item.last_performed_on) return null;
	return [
		item.last_summary,
		day(item.last_performed_on),
		item.last_odometer_km !== null ? km(item.last_odometer_km) : null,
	]
		.filter(Boolean)
		.join(" · ");
}

function maintenanceBadgeClass(status: Item["status"]) {
	if (status === "proximo") return "border-warn/30 bg-warn-soft text-warn";
	if (status === "programado") return "border-ok/25 bg-ok-soft text-ok";
	return undefined;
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
					<Badge
						variant={item.status === "vencido" ? "destructive" : "secondary"}
						className={maintenanceBadgeClass(item.status)}
					>
						{statuses[item.status]}
					</Badge>
				</div>
				<Button
					type="button"
					variant="ghost"
					size="xs"
					className="shrink-0 text-ink-3 hover:text-foreground"
					aria-label={`Ajustar intervalo de ${item.label}`}
					onClick={() => onEdit(item)}
				>
					<Settings2 className="size-3.5" aria-hidden />
					Ajustar
				</Button>
			</div>
			{lastDetails ? (
				<>
					<p className="mt-1.5 text-sm leading-snug tabular-nums wrap-anywhere">
						{formatNextMaintenance(item)}
					</p>
					<p className="mt-1 text-xs text-ink-2 tabular-nums wrap-anywhere">
						Último: {lastDetails}.
					</p>
				</>
			) : (
				<p className="mt-1 text-xs text-ink-2">
					Sin servicio registrado para estimar la próxima revisión.
				</p>
			)}
			<p className="mt-1 text-[11px] text-ink-3 tabular-nums wrap-anywhere">
				{item.custom_interval ? "Tu intervalo" : "Referencia"}: {interval}.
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
			`Ingresá un número entero entre 0 y ${max}`,
		);
const intervalSchema = z
	.object({ km: intervalNumber(1000000), months: intervalNumber(120) })
	.refine((value) => Number(value.km) > 0 || Number(value.months) > 0, {
		path: ["km"],
		message: "Indicá al menos un intervalo mayor que cero",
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
			description="Usá el intervalo del manual o el indicado por tu taller. Se aplica solo a este vehículo. Dejá vacío o en cero el límite que no uses; si indicás ambos, se usa el que ocurra primero."
			className="sm:max-w-md"
		>
			<div className="grid gap-4">
				<Form {...form}>
					<form
						className="space-y-4"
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
							<Button
								type="button"
								variant="outline"
								onClick={onClose}
								disabled={pending}
							>
								Cancelar
							</Button>
							<SubmitButton pending={pending}>Guardar intervalo</SubmitButton>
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
						Restaurar referencia general
					</Button>
				)}
			</div>
		</FormDialog>
	);
}
