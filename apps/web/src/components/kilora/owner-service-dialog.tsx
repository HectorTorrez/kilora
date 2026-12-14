import { zodResolver } from "@hookform/resolvers/zod";
import { format, subDays } from "date-fns";
import { ChevronDown, FileText, Plus, Trash2 } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import {
	type UseFieldArrayReturn,
	useFieldArray,
	useForm,
} from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { DateField } from "@/components/kilora/date-field";
import {
	NumberField,
	RequiredLegend,
	RootError,
	SubmitButton,
	TextField,
} from "@/components/kilora/form-fields";
import {
	kmField,
	moneyField,
	optionalText,
	pastDateField,
	requiredText,
} from "@/components/kilora/form-schemas";
import {
	type ReceiptDraft,
	type ReceiptFile,
	ReceiptScan,
} from "@/components/kilora/receipt-scan";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Form } from "@/components/ui/form";
import { errorMessage } from "@/lib/api";
import { applyFormError } from "@/lib/form-errors";
import { DuplicateServiceError, type ownerActions } from "@/lib/owner";
import { trackOwnerEvent } from "@/lib/product-events";
import { emptyServiceDraft } from "@/lib/service-drafts";
import { useServiceDraft } from "@/lib/use-service-draft";
import { cn } from "@/lib/utils";
import {
	DuplicateServiceDialog,
	ServiceDraftNotice,
} from "./owner-service-feedback";

type ManualBody = Parameters<typeof ownerActions.manual>[1];

const QUICK_SERVICES = [
	"Cambio de aceite y filtro",
	"Frenos",
	"Batería",
	"Llantas",
	"Alineación y balanceo",
	"Revisión general",
] as const;

const manualSchema = z.object({
	date: pastDateField(),
	km: kmField(false),
	summary: requiredText("Contá qué servicio se hizo"),
	items: z.array(
		z.object({
			description: z.string(),
			brand: optionalText.max(100, "Usá como máximo 100 caracteres"),
			price: moneyField(false),
		}),
	),
	total: moneyField(false),
	where: optionalText,
});

function allowDatePopover(event: {
	preventDefault: () => void;
	target: EventTarget | null;
}) {
	const target = event.target;
	if (
		target instanceof Element &&
		target.closest("[data-slot=popover-content]")
	) {
		event.preventDefault();
	}
}

function buildManualServiceBody(
	values: z.output<typeof manualSchema>,
	receipt: ReceiptFile | null,
): ManualBody {
	return {
		performed_on: values.date,
		...(receipt ? { receipt } : {}),
		summary: values.summary,
		...(values.km ? { odometer_km: Number(values.km) } : {}),
		...(values.total ? { total: values.total } : {}),
		workshop_name_text: values.where || "",
		items: values.items.flatMap((item) => {
			const description = item.description.trim();
			if (!description) return [];
			return [
				{
					kind: "trabajo" as const,
					description,
					...(item.brand ? { brand: item.brand } : {}),
					...(item.price ? { price: item.price } : {}),
				},
			];
		}),
	};
}

function receiptDraftToFormValues(parsed: ReceiptDraft) {
	const items = parsed.items.map((item) => ({
		description: item.description,
		brand: "",
		price: item.price ?? "",
	}));
	return {
		values: {
			date: parsed.performed_on ?? "",
			km: parsed.odometer_km == null ? "" : String(parsed.odometer_km),
			summary: parsed.summary,
			items: items.length ? items : [{ description: "", brand: "", price: "" }],
			total: parsed.total ?? "",
			where: parsed.workshop_name ?? "",
		},
		hasItems: items.length > 0,
	};
}

function bindMobileViewport(sheet: HTMLDivElement | null) {
	const viewport = window.visualViewport;
	if (!viewport || !sheet) return;
	const mobileQuery = window.matchMedia("(max-width: 639px)");
	const resize = () => {
		if (mobileQuery.matches) {
			sheet.style.height = `${viewport.height}px`;
			sheet.style.top = `${viewport.offsetTop}px`;
		} else {
			sheet.style.height = "";
			sheet.style.top = "";
		}
	};
	resize();
	viewport.addEventListener("resize", resize);
	viewport.addEventListener("scroll", resize);
	mobileQuery.addEventListener("change", resize);
	return () => {
		viewport.removeEventListener("resize", resize);
		viewport.removeEventListener("scroll", resize);
		mobileQuery.removeEventListener("change", resize);
		sheet.style.height = "";
		sheet.style.top = "";
	};
}

function QuickServicePresets({
	summaryValue,
	onSelect,
}: {
	summaryValue: string;
	onSelect: (preset: string) => void;
}) {
	const normalized = summaryValue.trim().toLowerCase();
	return (
		<div className="flex flex-wrap gap-1.5">
			{QUICK_SERVICES.map((preset) => {
				const active = normalized === preset.toLowerCase();
				return (
					<button
						key={preset}
						type="button"
						onClick={() => onSelect(preset)}
						className={cn(
							"min-h-10 touch-manipulation rounded-full border px-3.5 py-2 text-xs font-medium transition-colors sm:min-h-8 sm:px-2.5 sm:py-1",
							active
								? "border-seal bg-seal text-white dark:border-primary dark:bg-primary dark:text-primary-foreground"
								: "border-border bg-muted/60 text-foreground hover:bg-muted",
						)}
					>
						{preset}
					</button>
				);
			})}
		</div>
	);
}

function QuickDateButtons({
	dateValue,
	todayIso,
	yesterdayIso,
	onSelect,
}: {
	dateValue: string;
	todayIso: string;
	yesterdayIso: string;
	onSelect: (iso: string) => void;
}) {
	const options = [
		{ label: "Hoy", value: todayIso },
		{ label: "Ayer", value: yesterdayIso },
	];
	return (
		<div className="flex items-center gap-2">
			<span className="text-[11px] text-ink-3">Rápido:</span>
			{options.map((option) => (
				<button
					key={option.label}
					type="button"
					onClick={() => onSelect(option.value)}
					className={cn(
						"min-h-9 touch-manipulation rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors sm:min-h-7 sm:px-2.5 sm:py-0.5",
						dateValue === option.value
							? "border-seal bg-seal text-white dark:border-primary dark:bg-primary dark:text-primary-foreground"
							: "border-border bg-muted/60 text-foreground hover:bg-muted",
					)}
				>
					{option.label}
				</button>
			))}
		</div>
	);
}

function ServiceDetailsFields({
	disabled,
	summaryValue,
	dateValue,
	todayIso,
	yesterdayIso,
	onSelectSummary,
	onSelectDate,
	rows,
	hasItemErrors,
	itemsExpanded,
	onToggleItemsExpanded,
}: {
	disabled: boolean;
	summaryValue: string;
	dateValue: string;
	todayIso: string;
	yesterdayIso: string;
	onSelectSummary: (value: string) => void;
	onSelectDate: (value: string) => void;
	rows: UseFieldArrayReturn<z.input<typeof manualSchema>, "items">;
	hasItemErrors: boolean;
	itemsExpanded: boolean | null;
	onToggleItemsExpanded: (next: boolean) => void;
}) {
	return (
		<fieldset
			disabled={disabled}
			className="min-w-0 w-full space-y-4 rounded-xl border bg-card p-4 sm:border-0 sm:bg-transparent sm:p-0"
		>
			<legend className="sr-only">Datos del servicio</legend>
			<RequiredLegend />

			<div className="space-y-2.5">
				<TextField
					name="summary"
					label="¿Qué le hicieron?"
					placeholder="Ej. Cambio de aceite y filtro"
					maxLength={200}
					required
				/>
				<QuickServicePresets
					summaryValue={summaryValue}
					onSelect={onSelectSummary}
				/>
			</div>

			<div className="grid gap-4 sm:grid-cols-2 sm:items-start">
				<div className="space-y-2">
					<DateField name="date" label="Fecha del servicio" required />
					<QuickDateButtons
						dateValue={dateValue}
						todayIso={todayIso}
						yesterdayIso={yesterdayIso}
						onSelect={onSelectDate}
					/>
				</div>

				<TextField
					name="where"
					label="Taller o lugar"
					placeholder="Ej. Taller Los Robles"
					optional
				/>
			</div>

			<div className="grid grid-cols-2 gap-3">
				<NumberField
					name="km"
					label="Kilometraje"
					optional
					suffix="km"
					placeholder="124500"
					min={0}
					step={1}
				/>
				<NumberField
					name="total"
					label="Total"
					optional
					prefix="$"
					placeholder="0.00"
					min={0}
					step="0.01"
				/>
			</div>

			<ServiceItems
				rows={rows}
				hasErrors={hasItemErrors}
				expanded={itemsExpanded}
				onToggleExpanded={onToggleItemsExpanded}
			/>
		</fieldset>
	);
}

function ServiceDialogFooter({
	busy,
	draftPending,
	editingDisabled,
	onClose,
}: {
	busy: boolean;
	draftPending: boolean;
	editingDisabled: boolean;
	onClose: () => void;
}) {
	return (
		<DialogFooter className="shrink-0 flex-col-reverse gap-2 border-t bg-card px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:flex-row sm:justify-end sm:px-6 sm:py-4">
			<Button
				type="button"
				variant="outline"
				className="h-10 w-full touch-manipulation text-xs text-ink-2 sm:w-auto sm:text-sm sm:text-foreground"
				disabled={busy || draftPending}
				onClick={onClose}
			>
				<span className="sm:hidden">Cerrar (conserva borrador)</span>
				<span className="hidden sm:inline">Cerrar y conservar</span>
			</Button>
			<SubmitButton
				pending={busy}
				disabled={editingDisabled}
				className="h-11 w-full text-base font-medium sm:h-10 sm:w-auto sm:text-sm"
			>
				Guardar servicio
			</SubmitButton>
		</DialogFooter>
	);
}

export function OwnerServiceDialog({
	ownerID,
	vehicleID,
	open,
	scanFirst = false,
	pending,
	onOpenChange,
	onSave,
}: {
	ownerID: string;
	vehicleID: string;
	open: boolean;
	scanFirst?: boolean;
	pending: boolean;
	onOpenChange: (open: boolean) => void;
	onSave: (body: ManualBody) => Promise<unknown>;
}) {
	const [attempt, setAttempt] = useState<{
		body: ManualBody;
		duplicates: DuplicateServiceError["duplicates"];
	} | null>(null);
	const [draftPending, setDraftPending] = useState(false);
	const [closeFailed, setCloseFailed] = useState(false);
	const [reading, setReading] = useState(false);
	const [saving, setSaving] = useState(false);
	const [itemsExpanded, setItemsExpanded] = useState<boolean | null>(null);
	const savingRef = useRef(false);
	const busy = pending || saving;
	const form = useForm({
		mode: "onChange",
		resolver: zodResolver(manualSchema),
		defaultValues: emptyServiceDraft(),
	});
	const draft = useServiceDraft(ownerID, vehicleID, form);
	const { receipt, changeReceipt: setReceipt } = draft;
	const editingDisabled =
		reading ||
		busy ||
		draftPending ||
		draft.snapshot.phase !== "editing" ||
		attempt !== null;
	const rows = useFieldArray({ control: form.control, name: "items" });
	const summaryValue = form.watch("summary") ?? "";
	const dateValue = form.watch("date") ?? "";
	const todayIso = format(new Date(), "yyyy-MM-dd");
	const yesterdayIso = format(subDays(new Date(), 1), "yyyy-MM-dd");

	const close = async () => {
		if (busy || draftPending) return;
		if (await draft.controller.flush()) {
			trackOwnerEvent({
				name: "service_dialog.abandoned",
				vehicle_id: vehicleID,
				has_receipt: Boolean(receipt),
				has_summary: Boolean(form.getValues("summary")?.trim()),
			});
			onOpenChange(false);
		} else {
			setCloseFailed(true);
		}
	};

	const discard = async () => {
		if (busy || draftPending) return;
		setDraftPending(true);
		try {
			await draft.discard();
			setCloseFailed(false);
			toast.success("Borrador descartado");
		} catch (error) {
			toast.error(errorMessage(error));
		} finally {
			setDraftPending(false);
		}
	};

	const save = async (body: ManualBody) => {
		if (savingRef.current) return;
		savingRef.current = true;
		setSaving(true);
		try {
			form.clearErrors("root");
			try {
				await onSave(body);
			} catch (error) {
				if (error instanceof DuplicateServiceError) {
					setAttempt({ body, duplicates: error.duplicates });
					return;
				}
				setAttempt(null);
				applyFormError(form, error, { toast: true });
				return;
			}
			try {
				await draft.controller.finish();
			} catch {
				toast.warning(
					"Servicio guardado. No pudimos eliminar el borrador de este navegador.",
				);
			}
			setAttempt(null);
			toast.success("Servicio guardado");
			onOpenChange(false);
		} finally {
			savingRef.current = false;
			setSaving(false);
		}
	};

	const submit = form.handleSubmit(async (values) => {
		if (editingDisabled) return;
		await save(buildManualServiceBody(values, receipt));
	});

	const handleReceiptDraft = (parsed: ReceiptDraft) => {
		const { values, hasItems } = receiptDraftToFormValues(parsed);
		form.reset(values, { keepDefaultValues: true });
		if (hasItems) setItemsExpanded(true);
		void form.trigger();
	};

	const fitViewport = useCallback(
		(sheet: HTMLDivElement | null) => bindMobileViewport(sheet),
		[],
	);

	const hasPreviewPane = Boolean(receipt);

	return (
		<>
			<Dialog
				open={open}
				onOpenChange={(next) => {
					if (busy) return;
					if (!next) void close();
					else onOpenChange(true);
				}}
			>
				<DialogContent
					ref={fitViewport}
					className={cn(
						"inset-0 top-0 left-0 flex h-dvh max-h-dvh w-full max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none border-0 p-0 sm:inset-auto sm:top-[50%] sm:left-[50%] sm:h-auto sm:max-h-[min(48rem,calc(100dvh-2rem))] sm:max-w-2xl sm:translate-x-[-50%] sm:translate-y-[-50%] sm:rounded-xl sm:border",
						hasPreviewPane && "lg:max-w-5xl",
					)}
					onInteractOutside={allowDatePopover}
				>
					<DialogHeader className="shrink-0 border-b bg-card px-4 pt-[max(0.875rem,env(safe-area-inset-top))] pb-3.5 pr-12 text-left sm:px-6 sm:py-4">
						<DialogTitle className="font-display text-lg font-bold sm:text-xl">
							Agregar servicio
						</DialogTitle>
						<DialogDescription className="text-xs sm:text-sm">
							Escaneá tu recibo o anotá lo que le hicieron. Tu progreso se
							guarda solo.
						</DialogDescription>
					</DialogHeader>
					<Form {...form}>
						<form
							onSubmit={submit}
							className="flex min-h-0 flex-1 flex-col overflow-hidden bg-background sm:bg-card"
							noValidate
						>
							<div
								className={cn(
									"flex min-h-0 flex-1 flex-col overflow-hidden",
									hasPreviewPane &&
										"lg:grid lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]",
								)}
							>
								{receipt && <ReceiptSidePreview file={receipt} />}

								<div className="min-h-0 flex-1 space-y-4 overflow-x-hidden overflow-y-auto overscroll-contain px-4 py-4 sm:space-y-5 sm:px-6 sm:py-5">
									<ServiceDraftNotice
										phase={draft.snapshot.phase}
										status={draft.snapshot.status}
										saved={draft.snapshot.saved}
										pending={busy || draftPending || reading}
										closeFailed={closeFailed}
										onResume={draft.resume}
										onDiscard={() => void discard()}
										onCloseWithoutSaving={() => {
											draft.controller.abandon();
											onOpenChange(false);
										}}
									/>
									<ReceiptScan
										vehicleID={vehicleID}
										file={receipt}
										focusCamera={scanFirst}
										disabled={editingDisabled}
										onFileChange={setReceipt}
										onReadingChange={setReading}
										onDraft={handleReceiptDraft}
									/>
									<ServiceDetailsFields
										disabled={editingDisabled}
										summaryValue={summaryValue}
										dateValue={dateValue}
										todayIso={todayIso}
										yesterdayIso={yesterdayIso}
										onSelectSummary={(value) =>
											form.setValue("summary", value, {
												shouldDirty: true,
												shouldValidate: true,
											})
										}
										onSelectDate={(value) =>
											form.setValue("date", value, {
												shouldDirty: true,
												shouldValidate: true,
											})
										}
										rows={rows}
										hasItemErrors={Boolean(form.formState.errors.items)}
										itemsExpanded={itemsExpanded}
										onToggleItemsExpanded={setItemsExpanded}
									/>
									<RootError />
								</div>
							</div>
							<ServiceDialogFooter
								busy={busy}
								draftPending={draftPending}
								editingDisabled={editingDisabled}
								onClose={() => void close()}
							/>
						</form>
					</Form>
				</DialogContent>
			</Dialog>
			<DuplicateServiceDialog
				duplicates={attempt?.duplicates ?? null}
				pending={busy}
				onCancel={() => setAttempt(null)}
				onConfirm={() => {
					if (attempt) void save({ ...attempt.body, allow_duplicate: true });
				}}
			/>
		</>
	);
}

function ReceiptSidePreview({ file }: { file: ReceiptFile }) {
	const isImage = file.data.startsWith("data:image/");
	const isPdf = file.data.startsWith("data:application/pdf;");
	return (
		<aside
			aria-label="Vista previa del comprobante"
			className="hidden min-h-0 flex-col border-r bg-muted/35 lg:flex"
		>
			<div className="flex items-center gap-2 border-b bg-card/60 px-4 py-2.5 text-xs text-ink-3">
				<FileText className="size-3.5 shrink-0 text-seal" aria-hidden />
				<span
					className="truncate font-medium text-foreground"
					title={file.filename}
				>
					{file.filename}
				</span>
			</div>
			<div className="min-h-0 flex-1 overflow-auto p-4">
				{isImage ? (
					<img
						src={file.data}
						alt={file.filename}
						className="mx-auto w-full rounded-lg border bg-card object-contain"
					/>
				) : isPdf ? (
					<iframe
						src={file.data}
						title={file.filename}
						sandbox=""
						className="h-full min-h-[24rem] w-full rounded-lg border bg-white"
					/>
				) : (
					<div className="grid h-full place-items-center rounded-lg border border-dashed p-6 text-center text-xs text-ink-3">
						Vista previa no disponible para este archivo.
					</div>
				)}
			</div>
		</aside>
	);
}

function ServiceItems({
	rows,
	hasErrors,
	expanded,
	onToggleExpanded,
}: {
	rows: UseFieldArrayReturn<z.input<typeof manualSchema>, "items">;
	hasErrors: boolean;
	expanded: boolean | null;
	onToggleExpanded: (next: boolean) => void;
}) {
	const populatedCount = rows.fields.filter((row) =>
		row.description.trim(),
	).length;
	const isOpen = (expanded ?? populatedCount > 0) || hasErrors;

	return (
		<div className="rounded-xl border bg-muted/25">
			<button
				type="button"
				onClick={() => onToggleExpanded(!isOpen)}
				aria-expanded={isOpen}
				className="flex w-full touch-manipulation items-center justify-between gap-2 px-3.5 py-3 text-left"
			>
				<div className="flex min-w-0 items-center gap-2">
					<span className="text-sm font-medium text-foreground">
						Desglose de trabajos y repuestos
					</span>
					{populatedCount > 0 ? (
						<Badge variant="secondary" className="text-[11px]">
							{populatedCount}
						</Badge>
					) : (
						<span className="text-xs text-ink-3">Opcional</span>
					)}
				</div>
				<ChevronDown
					aria-hidden
					className={cn(
						"size-4 shrink-0 text-ink-3 transition-transform duration-200",
						isOpen && "rotate-180",
					)}
				/>
			</button>

			{isOpen && (
				<div className="space-y-3 border-t p-3 animate-in fade-in-0 slide-in-from-top-1 duration-200 ease-out">
					<p className="text-xs leading-relaxed text-ink-3">
						Agregá piezas o trabajos específicos si querés llevar control por
						repuesto. Todos estos campos son opcionales.
					</p>
					<div className="space-y-2.5">
						{rows.fields.map((row, index) => (
							<div
								key={row.id}
								className="rounded-lg border bg-card p-2.5 sm:p-3"
							>
								<div className="grid gap-2.5 sm:grid-cols-[minmax(0,1fr)_8.5rem_7rem_auto] sm:items-start">
									<div className="flex items-start gap-2 sm:contents">
										<div className="min-w-0 flex-1">
											<TextField
												name={`items.${index}.description`}
												label="Trabajo o pieza"
												placeholder="Ej. Filtro de aceite"
											/>
										</div>
										{rows.fields.length > 1 && (
											<Button
												type="button"
												variant="ghost"
												size="icon-sm"
												className="mt-6 shrink-0 text-ink-3 hover:text-destructive sm:hidden"
												aria-label={`Quitar ítem ${index + 1}`}
												onClick={() => rows.remove(index)}
											>
												<Trash2 className="size-4" />
											</Button>
										)}
									</div>
									<div className="grid grid-cols-1 gap-2.5 min-[360px]:grid-cols-2 sm:contents">
										<TextField
											name={`items.${index}.brand`}
											label="Marca"
											placeholder="Ej. Bosch"
											maxLength={100}
										/>
										<NumberField
											name={`items.${index}.price`}
											label="Precio"
											prefix="$"
											placeholder="0.00"
											min={0}
											step="0.01"
										/>
									</div>
									{rows.fields.length > 1 && (
										<Button
											type="button"
											variant="ghost"
											size="icon-sm"
											className="mt-6 hidden shrink-0 text-ink-3 hover:text-destructive sm:inline-flex"
											aria-label={`Quitar ítem ${index + 1}`}
											onClick={() => rows.remove(index)}
										>
											<Trash2 className="size-4" />
										</Button>
									)}
								</div>
							</div>
						))}
						<Button
							type="button"
							variant="outline"
							size="sm"
							className="h-10 w-full border-dashed bg-card"
							onClick={() =>
								rows.append({ description: "", brand: "", price: "" })
							}
						>
							<Plus className="size-4" />
							Agregar otro trabajo o repuesto
						</Button>
					</div>
				</div>
			)}
		</div>
	);
}
