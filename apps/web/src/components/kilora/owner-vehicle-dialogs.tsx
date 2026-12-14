import { zodResolver } from "@hookform/resolvers/zod";
import type { components } from "@kilora/contracts";
import { useFieldArray, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { DateField } from "@/components/kilora/date-field";
import { FormDialog } from "@/components/kilora/form-dialog";
import {
	CancelButton,
	FormActions,
	NumberField,
	RequiredLegend,
	RootError,
	SubmitButton,
	TextField,
} from "@/components/kilora/form-fields";
import {
	kmField,
	moneyField,
	optionalDateField,
	optionalText,
	requiredText,
} from "@/components/kilora/form-schemas";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
	Form,
	FormControl,
	FormField,
	FormItem,
	FormLabel,
} from "@/components/ui/form";
import { applyFormError } from "@/lib/form-errors";
import type { ownerActions } from "@/lib/owner";

type HistoryRecord = components["schemas"]["HistoryRecord"];
type CorrectionBody = Parameters<typeof ownerActions.correction>[1];

export function KmDialog({
	open,
	warning,
	pending,
	onOpenChange,
	onSave,
}: {
	open: boolean;
	warning: string;
	pending: boolean;
	onOpenChange: (open: boolean) => void;
	onSave: (km: number) => Promise<unknown>;
}) {
	const form = useForm({
		mode: "onChange",
		resolver: zodResolver(z.object({ km: kmField(true) })),
		defaultValues: { km: "" },
	});
	const close = () => {
		form.reset();
		form.clearErrors();
		onOpenChange(false);
	};
	const submit = form.handleSubmit(async (values) => {
		form.clearErrors("root");
		try {
			await onSave(Number(values.km));
			close();
		} catch (error) {
			applyFormError(form, error, { toast: true });
		}
	});
	return (
		<FormDialog
			open={open}
			onOpenChange={(next) => {
				if (!next) close();
				else onOpenChange(true);
			}}
			title="Actualizar kilometraje"
			description="Anotá la lectura actual del odómetro."
			className="sm:max-w-lg"
		>
			<Form {...form}>
				<form onSubmit={submit} className="grid gap-5" noValidate>
					<RequiredLegend />
					<NumberField
						name="km"
						label="Kilometraje actual"
						suffix="km"
						min={0}
						step={1}
						autoFocus
						required
					/>
					{warning ? (
						<Alert>
							<AlertDescription>{warning}</AlertDescription>
						</Alert>
					) : null}
					<RootError />
					<FormActions>
						<CancelButton onClick={close} />
						<SubmitButton pending={pending}>Guardar</SubmitButton>
					</FormActions>
				</form>
			</Form>
		</FormDialog>
	);
}

const correctionSchema = z
	.object({
		reason: requiredText("Ingresá el motivo de la corrección"),
		summary: optionalText,
		date: optionalDateField(),
		km: kmField(false),
		editItems: z.boolean(),
		items: z.array(
			z.object({
				kind: z.enum(["trabajo", "pieza"]),
				description: z.string(),
				brand: optionalText.max(100, "Usá como máximo 100 caracteres"),
				price: moneyField(false),
			}),
		),
	})
	.superRefine((value, ctx) => {
		if (!value.editItems) return;
		value.items.forEach((item, index) => {
			if (!item.description.trim())
				ctx.addIssue({
					code: "custom",
					path: ["items", index, "description"],
					message: "Ingresá la descripción",
				});
		});
	});

export function CorrectionDialog({
	open,
	record,
	pending,
	onOpenChange,
	onSave,
}: {
	open: boolean;
	record: HistoryRecord;
	pending: boolean;
	onOpenChange: (open: boolean) => void;
	onSave: (body: CorrectionBody) => Promise<unknown>;
}) {
	const form = useForm({
		mode: "onChange",
		resolver: zodResolver(correctionSchema),
		defaultValues: {
			reason: "",
			summary: "",
			date: "",
			km: "",
			editItems: false,
			items: record.items.map((item) => ({
				kind: item.kind === "pieza" ? ("pieza" as const) : ("trabajo" as const),
				description: item.description,
				brand: item.brand ?? "",
				price: item.price ?? "",
			})),
		},
	});
	const rows = useFieldArray({ control: form.control, name: "items" });
	const editItems = form.watch("editItems");
	const submit = form.handleSubmit(async (values) => {
		form.clearErrors("root");
		try {
			await onSave({
				history_record_id: record.id,
				reason: values.reason,
				changes: {
					...(values.summary.trim() ? { summary: values.summary.trim() } : {}),
					...(values.date ? { performed_on: values.date } : {}),
					...(values.km ? { odometer_km: Number(values.km) } : {}),
					...(values.editItems
						? {
								items: values.items.map(
									({ kind, description, brand, price }) => ({
										kind,
										description: description.trim(),
										...(brand ? { brand } : {}),
										...(price ? { price } : {}),
									}),
								),
							}
						: {}),
				},
			});
			toast.success("Corrección guardada");
			onOpenChange(false);
		} catch (error) {
			applyFormError(form, error, { toast: true });
		}
	});
	return (
		<FormDialog
			open={open}
			onOpenChange={onOpenChange}
			title="Corregir servicio"
			description="El motivo queda en el historial. Los demás campos solo se actualizan si los completás."
			className="max-h-[min(90dvh,42rem)] sm:max-w-xl"
		>
			<Form {...form}>
				<form onSubmit={submit} className="grid gap-5" noValidate>
					<RequiredLegend />
					<TextField
						name="reason"
						label="Motivo de la corrección"
						autoFocus
						required
					/>
					<TextField
						name="summary"
						label="Nuevo título del servicio"
						placeholder="Ej. Cambio de aceite y filtro"
						maxLength={200}
						optional
					/>
					<div className="grid gap-4 sm:grid-cols-2">
						<DateField name="date" label="Nueva fecha" optional />
						<NumberField
							name="km"
							label="Nuevo kilometraje"
							optional
							suffix="km"
							min={0}
							step={1}
						/>
					</div>
					<FormField
						control={form.control}
						name="editItems"
						render={({ field }) => (
							<FormItem className="flex flex-row items-center gap-2">
								<FormControl>
									<Checkbox
										checked={field.value}
										onCheckedChange={(checked) =>
											field.onChange(checked === true)
										}
									/>
								</FormControl>
								<FormLabel className="font-normal">Corregir ítems</FormLabel>
							</FormItem>
						)}
					/>
					{editItems && (
						<div className="grid gap-4">
							{rows.fields.map((row, index) => (
								<div
									key={row.id}
									className="grid gap-4 rounded-lg border bg-muted/20 p-3 sm:grid-cols-2 sm:items-end"
								>
									<TextField
										name={`items.${index}.description`}
										label="Descripción"
										required
									/>
									<TextField
										name={`items.${index}.brand`}
										label="Marca del repuesto"
										placeholder="Sin registrar"
										maxLength={100}
										optional
									/>
									<NumberField
										name={`items.${index}.price`}
										label="Precio"
										optional
										prefix="$"
										min={0}
										step="0.01"
									/>
									<Button
										type="button"
										variant="outline"
										className="w-full sm:w-auto"
										onClick={() => rows.remove(index)}
									>
										Quitar
									</Button>
								</div>
							))}
							<Button
								type="button"
								variant="outline"
								className="w-full sm:w-auto"
								onClick={() =>
									rows.append({
										kind: "trabajo",
										description: "",
										brand: "",
										price: "",
									})
								}
							>
								Agregar ítem
							</Button>
						</div>
					)}
					<RootError />
					<FormActions>
						<CancelButton onClick={() => onOpenChange(false)} />
						<SubmitButton pending={pending}>Guardar</SubmitButton>
					</FormActions>
				</form>
			</Form>
		</FormDialog>
	);
}
