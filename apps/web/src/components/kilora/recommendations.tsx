import { zodResolver } from "@hookform/resolvers/zod";
import type { components } from "@kilora/contracts";
import { useQuery } from "@tanstack/react-query";
import { Check, Plus, Sparkles, X } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { SectionCard } from "@/components/kilora/workshop-ui";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { useWorkshopMutation } from "@/features/taller/mutation";
import {
	recommendationActions,
	vehicleRecommendationsQuery,
} from "@/features/taller/recommendations";
import { categoryLabels } from "@/lib/domain";
import { day, km, number } from "@/lib/format";
import { queryKeys } from "@/lib/query-keys";
import { dueText, type Urgency, urgency } from "@/lib/recommendations";
import { cn } from "@/lib/utils";
import { FormDialog } from "./form-dialog";
import {
	applyFormError,
	DateField,
	FormActions,
	NumberField,
	RequiredLegend,
	RootError,
	SelectField,
	SubmitButton,
	TextField,
} from "./form-fields";
import { kmField, requiredText } from "./form-schemas";

type Suggestion = components["schemas"]["RecommendationSuggestion"];

const urgencyStyle: Record<Urgency, string> = {
	vencida: "bg-destructive/10 text-destructive",
	proxima: "bg-warn-soft text-warn",
	programada: "bg-secondary text-ink-2",
};
const urgencyLabel: Record<Urgency, string> = {
	vencida: "Vencida",
	proxima: "Próxima",
	programada: "Programada",
};

export function UrgencyBadge({ value }: { value: Urgency }) {
	return (
		<span
			className={cn(
				"rounded-full px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap",
				urgencyStyle[value],
			)}
		>
			{urgencyLabel[value]}
		</span>
	);
}

const recommendationSchema = z
	.object({
		description: requiredText("Contá qué trabajo recomendás").max(
			200,
			"Usá como máximo 200 caracteres",
		),
		category: z.string(),
		due_date: z.string(),
		due_km: kmField(),
	})
	.refine((value) => value.due_date || value.due_km, {
		path: ["due_km"],
		message: "Indicá una fecha, un kilometraje o ambos",
	});

const categoryOptions = [
	{ value: "none", label: "Sin categoría" },
	...Object.entries(categoryLabels).map(([value, label]) => ({ value, label })),
];

function RecommendationForm({
	workshopID,
	vehicleID,
	workOrderID,
	currentKm,
	onDone,
}: {
	workshopID: string;
	vehicleID: string;
	workOrderID?: string;
	currentKm?: number | null;
	onDone: () => void;
}) {
	const create = useWorkshopMutation(
		workshopID,
		recommendationActions(workshopID).recommend,
		{
			inlineErrors: true,
			invalidate: [
				queryKeys.workshop.vehicleRecommendations(workshopID, vehicleID),
				queryKeys.workshop.recommendationsAll(workshopID),
			],
		},
	);
	const form = useForm({
		mode: "onChange",
		resolver: zodResolver(recommendationSchema),
		defaultValues: {
			description: "",
			category: "none",
			due_date: "",
			due_km: "",
		},
	});
	const submit = form.handleSubmit(async (values) => {
		form.clearErrors("root");
		try {
			await create.mutateAsync({
				vehicleID,
				body: {
					description: values.description,
					category:
						values.category === "none"
							? null
							: (values.category as components["schemas"]["PartCategory"]),
					due_date: values.due_date || null,
					due_km: values.due_km ? Number(values.due_km) : null,
					work_order_id: workOrderID ?? null,
				},
			});
			toast.success("Recomendación registrada");
			onDone();
		} catch (error) {
			applyFormError(form, error);
		}
	});
	return (
		<Form {...form}>
			<form onSubmit={submit} className="grid gap-5" noValidate>
				<RequiredLegend />
				<TextField
					name="description"
					label="Trabajo recomendado"
					placeholder="Ej. Cambiar pastillas de freno delanteras"
					maxLength={200}
					autoFocus
					required
				/>
				<div className="grid gap-5 sm:grid-cols-2">
					<DateField
						name="due_date"
						label="Hacerlo antes del"
						disableFuture={false}
						optional
					/>
					<NumberField
						name="due_km"
						label="O al llegar a"
						suffix="km"
						min={0}
						step={1}
						placeholder={
							currentKm != null ? String(currentKm + 5000) : "Ej. 90000"
						}
						optional
					/>
				</div>
				<p className="-mt-2 text-xs text-ink-3">
					Indicá una fecha, un kilometraje o ambos. Lo que llegue primero marca
					la recomendación como próxima o vencida.
				</p>
				<SelectField
					name="category"
					label="Categoría"
					options={categoryOptions}
					optional
					className="sm:max-w-60"
				/>
				<RootError />
				<FormActions>
					<Button
						type="button"
						variant="outline"
						className="w-full sm:w-auto"
						onClick={onDone}
					>
						Cancelar
					</Button>
					<SubmitButton pending={create.isPending}>
						Guardar recomendación
					</SubmitButton>
				</FormActions>
			</form>
		</Form>
	);
}

const PENDING_STEP = 20;

export function RecommendationsCard({
	workshopID,
	vehicleID,
	workOrderID,
	currentKm,
	canWrite = true,
	initialRecommendations,
}: {
	workshopID: string;
	vehicleID: string;
	workOrderID?: string;
	currentKm?: number | null;
	canWrite?: boolean;
	initialRecommendations?: components["schemas"]["Recommendation"][];
}) {
	const { data = [], isLoading } = useQuery({
		...vehicleRecommendationsQuery(workshopID, vehicleID),
		initialData: initialRecommendations,
	});
	const recInvalidations = [
		queryKeys.workshop.vehicleRecommendations(workshopID, vehicleID),
		queryKeys.workshop.recommendationsAll(workshopID),
	];
	const resolve = useWorkshopMutation(
		workshopID,
		recommendationActions(workshopID).resolve,
		{
			optimistic: {
				queryKey: queryKeys.workshop.vehicleRecommendations(
					workshopID,
					vehicleID,
				),
				update: (previous, variables) =>
					Array.isArray(previous)
						? previous.map((item) =>
								item.id === variables.id
									? { ...item, status: variables.status }
									: item,
							)
						: previous,
			},
			invalidate: recInvalidations,
		},
	);
	const [open, setOpen] = useState(false);
	const actions = recommendationActions(workshopID);
	const suggest = useWorkshopMutation(workshopID, actions.suggest, {
		invalidate: [],
	});
	const create = useWorkshopMutation(workshopID, actions.recommend, {
		invalidate: recInvalidations,
	});
	const [suggestions, setSuggestions] = useState<Suggestion[] | null>(null);
	const [visiblePendingCount, setVisiblePendingCount] = useState(PENDING_STEP);
	const drop = (category: string) =>
		setSuggestions(
			(list) => list?.filter((s) => s.category !== category) ?? null,
		);
	const pending = data.filter((r) => r.status === "pendiente");
	const visiblePending = pending.slice(0, visiblePendingCount);
	const hiddenPendingCount = pending.length - visiblePending.length;
	const resolved = data.filter((r) => r.status !== "pendiente").slice(0, 3);

	return (
		<SectionCard
			title="Recomendaciones"
			description="Trabajos a futuro para avisarle al cliente."
			actions={
				canWrite && (
					<div className="flex gap-1">
						<Button
							variant="ghost"
							size="sm"
							loading={suggest.isPending}
							disabled={suggest.isPending}
							title="Revisa el historial y el kilometraje para proponer trabajos"
							onClick={() =>
								suggest.mutate(vehicleID, {
									onSuccess: (result) => setSuggestions(result.suggestions),
								})
							}
						>
							<Sparkles className="size-3.5" />
							{suggest.isPending ? "Revisando…" : "Sugerir"}
						</Button>
						<Button variant="ghost" size="sm" onClick={() => setOpen(true)}>
							<Plus className="size-3.5" />
							Agregar
						</Button>
					</div>
				)
			}
			bodyClassName="p-0 sm:p-0"
		>
			{suggestions ? (
				<div className="border-b bg-muted/40 px-4 py-3 sm:px-5">
					<div className="flex items-center justify-between gap-2">
						<p className="flex min-w-0 items-center gap-1.5 text-xs font-medium text-ink-2">
							<Sparkles
								className="size-3.5 shrink-0 text-primary"
								aria-hidden
							/>
							Sugerencias según el historial
						</p>
						<Button
							variant="ghost"
							size="icon"
							className="size-7 shrink-0 text-ink-3"
							aria-label="Cerrar sugerencias"
							onClick={() => setSuggestions(null)}
						>
							<X className="size-3.5" />
						</Button>
					</div>
					{suggestions.length === 0 ? (
						<p className="mt-1 text-[13px] text-ink-3">
							Nada por ahora: según el historial y el kilometraje, todo está al
							día o ya tiene una recomendación pendiente.
						</p>
					) : (
						<ul className="mt-2 space-y-2">
							{suggestions.map((s) => (
								<li
									key={s.category}
									className="flex items-start gap-3 rounded-md border bg-card p-2.5"
								>
									<div className="min-w-0 flex-1">
										<p className="text-[13px] font-medium wrap-anywhere">
											{s.description}
										</p>
										<p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-ink-3">
											<UrgencyBadge value={s.overdue ? "vencida" : "proxima"} />
											<span>
												Último: {day(s.last_performed_on)}
												{s.last_odometer_km != null
													? ` · ${km(s.last_odometer_km)}`
													: ""}
											</span>
											<span>· {categoryLabels[s.category]}</span>
										</p>
									</div>
									<div className="flex shrink-0 gap-1">
										<Button
											variant="ghost"
											size="icon"
											className="size-8 text-ok hover:bg-ok-soft hover:text-ok"
											aria-label={`Agregar: ${s.description}`}
											title="Agregar recomendación"
											loading={create.isPending}
											disabled={create.isPending}
											onClick={() =>
												create.mutate(
													{
														vehicleID,
														body: {
															description: s.description,
															category: s.category,
															due_date: s.due_date,
															due_km: s.due_km,
															work_order_id: workOrderID ?? null,
														},
													},
													{
														onSuccess: () => {
															drop(s.category);
															toast.success("Recomendación registrada");
														},
													},
												)
											}
										>
											<Plus className="size-4" />
										</Button>
										<Button
											variant="ghost"
											size="icon"
											className="size-8 text-ink-3"
											aria-label={`Ignorar: ${s.description}`}
											title="Ignorar"
											onClick={() => drop(s.category)}
										>
											<X className="size-4" />
										</Button>
									</div>
								</li>
							))}
						</ul>
					)}
				</div>
			) : null}
			{isLoading ? null : !pending.length && !resolved.length ? (
				<p className="px-4 py-6 text-center text-[13px] text-ink-3 sm:px-5">
					Sin recomendaciones pendientes.
				</p>
			) : (
				<ul className="divide-y">
					{visiblePending.map((r) => (
						<li key={r.id} className="flex items-start gap-3 px-4 py-3 sm:px-5">
							<div className="min-w-0 flex-1">
								<p className="text-[13px] font-medium wrap-anywhere">
									{r.description}
								</p>
								<p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-ink-3">
									<UrgencyBadge value={urgency(r, currentKm)} />
									<span>{dueText(r)}</span>
									{r.category && <span>· {categoryLabels[r.category]}</span>}
								</p>
							</div>
							{canWrite && (
								<div className="flex shrink-0 gap-1">
									<Button
										variant="ghost"
										size="icon"
										className="size-8 text-ok hover:bg-ok-soft hover:text-ok"
										aria-label={`Marcar como hecha: ${r.description}`}
										title="Marcar como hecha"
										loading={
											resolve.isPending &&
											resolve.variables?.id === r.id &&
											resolve.variables.status === "hecha"
										}
										disabled={resolve.isPending}
										onClick={() =>
											resolve.mutate({ id: r.id, status: "hecha" })
										}
									>
										<Check className="size-4" />
									</Button>
									<Button
										variant="ghost"
										size="icon"
										className="size-8 text-ink-3"
										aria-label={`Descartar: ${r.description}`}
										title="Descartar"
										loading={
											resolve.isPending &&
											resolve.variables?.id === r.id &&
											resolve.variables.status === "descartada"
										}
										disabled={resolve.isPending}
										onClick={() =>
											resolve.mutate({ id: r.id, status: "descartada" })
										}
									>
										<X className="size-4" />
									</Button>
								</div>
							)}
						</li>
					))}
					{hiddenPendingCount > 0 && (
						<li className="px-4 py-2.5 text-center sm:px-5">
							<Button
								type="button"
								variant="ghost"
								size="sm"
								onClick={() =>
									setVisiblePendingCount((count) => count + PENDING_STEP)
								}
							>
								Ver más ({number(hiddenPendingCount)} pendientes)
							</Button>
						</li>
					)}
					{resolved.map((r) => (
						<li
							key={r.id}
							className="flex items-center gap-3 px-4 py-2.5 text-xs text-ink-3 sm:px-5"
						>
							<span
								title={r.description}
								className="min-w-0 flex-1 truncate line-through"
							>
								{r.description}
							</span>
							<span className="shrink-0">
								{r.status === "hecha" ? "Hecha" : "Descartada"}
							</span>
						</li>
					))}
				</ul>
			)}
			{canWrite && (
				<FormDialog
					open={open}
					onOpenChange={setOpen}
					title="Nueva recomendación"
					description="Un trabajo que el vehículo va a necesitar. Aparece en la ficha y en el resumen del taller cuando se acerca la fecha."
				>
					<RecommendationForm
						workshopID={workshopID}
						vehicleID={vehicleID}
						workOrderID={workOrderID}
						currentKm={currentKm}
						onDone={() => setOpen(false)}
					/>
				</FormDialog>
			)}
		</SectionCard>
	);
}
