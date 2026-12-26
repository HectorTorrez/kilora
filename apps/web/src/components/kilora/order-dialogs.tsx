import { zodResolver } from "@hookform/resolvers/zod";
import type { components } from "@kilora/contracts";
import { Lock } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Form } from "@/components/ui/form";
import { useWorkshopMutation } from "@/features/taller/mutation";
import {
	orderActions,
	orderQuery,
	withJob,
	withPart,
} from "@/features/taller/orders";
import { applyFormError } from "@/lib/form-errors";
import { isPartKey, partCatalog } from "@/lib/part-catalog";
import { queryKeys } from "@/lib/query-keys";
import { FormDialog } from "./form-dialog";
import {
	CancelButton,
	FormActions,
	NumberField,
	RequiredLegend,
	RootError,
	SubmitButton,
	TextareaField,
	TextField,
} from "./form-fields";
import {
	kmField,
	moneyField,
	optionalText,
	quantityField,
	requiredText,
} from "./form-schemas";
import { PartField, PartPreview } from "./part-picker";

type S = components["schemas"];

const jobSchema = z.object({
	description: requiredText("Ingresa el trabajo realizado").max(
		200,
		"Usa como máximo 200 caracteres",
	),
	part: z.string(),
	labor_price: moneyField(),
});

export function JobDialog({
	workshopID,
	orderID,
	open,
	onOpenChange,
}: {
	workshopID: string;
	orderID: string;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	return (
		<FormDialog open={open} onOpenChange={onOpenChange} title="Agregar trabajo">
			<JobForm
				workshopID={workshopID}
				orderID={orderID}
				onDone={() => onOpenChange(false)}
			/>
		</FormDialog>
	);
}

function JobForm({
	workshopID,
	orderID,
	onDone,
}: {
	workshopID: string;
	orderID: string;
	onDone: () => void;
}) {
	const job = useWorkshopMutation(
		workshopID,
		orderActions(workshopID, orderID).job,
		{
			inlineErrors: true,
			invalidate: [queryKeys.workshop.order(workshopID, orderID)],
			apply: (qc, _variables, saved) =>
				qc.setQueryData(orderQuery(workshopID, orderID).queryKey, (current) =>
					current ? withJob(current, saved) : current,
				),
		},
	);
	const form = useForm({
		mode: "onChange",
		resolver: zodResolver(jobSchema),
		defaultValues: { description: "", part: "", labor_price: "" },
	});
	const submit = form.handleSubmit(async (values) => {
		form.clearErrors("root");
		try {
			await job.mutateAsync({
				description: values.description,
				labor_price: values.labor_price || "0",

				part: isPartKey(values.part) ? values.part : null,
			});
			toast.success("Trabajo agregado");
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
					label="Trabajo realizado"
					placeholder="Ej. Cambio de pastillas de freno"
					maxLength={200}
					autoFocus
					required
				/>
				<div className="grid gap-5 sm:grid-cols-2">
					<NumberField
						name="labor_price"
						label="Mano de obra"
						prefix="$"
						min={0}
						step="0.01"
						placeholder="0.00"
						optional
					/>
					<PartField
						name="part"
						onPick={(part) => {
							if (!form.getValues("description"))
								form.setValue("description", partCatalog[part].label, {
									shouldValidate: true,
								});
						}}
					/>
				</div>
				<PartPreview name="part" />
				<RootError />
				<FormActions>
					<CancelButton onClick={onDone} />
					<SubmitButton pending={job.isPending}>Agregar trabajo</SubmitButton>
				</FormActions>
			</form>
		</Form>
	);
}

const partSchema = z.object({
	name: requiredText("Ingresa el nombre del repuesto").max(
		200,
		"Usa como máximo 200 caracteres",
	),
	brand: optionalText.max(100, "Usa como máximo 100 caracteres"),
	quantity: quantityField,
	unit_price: moneyField(),
});

export function PartDialog({
	workshopID,
	orderID,
	job,
	onOpenChange,
}: {
	workshopID: string;
	orderID: string;
	job: { id: string; description: string } | null;
	onOpenChange: (open: boolean) => void;
}) {
	return (
		<FormDialog
			open={!!job}
			onOpenChange={onOpenChange}
			title={
				job ? `Agregar repuesto a «${job.description}»` : "Agregar repuesto"
			}
			titleClassName="wrap-anywhere"
		>
			{job && (
				<PartForm
					workshopID={workshopID}
					orderID={orderID}
					jobID={job.id}
					onDone={() => onOpenChange(false)}
				/>
			)}
		</FormDialog>
	);
}

function PartForm({
	workshopID,
	orderID,
	jobID,
	onDone,
}: {
	workshopID: string;
	orderID: string;
	jobID: string;
	onDone: () => void;
}) {
	const part = useWorkshopMutation(
		workshopID,
		orderActions(workshopID, orderID).part,
		{
			inlineErrors: true,
			invalidate: [queryKeys.workshop.order(workshopID, orderID)],
			apply: (qc, { jobID }, saved) =>
				qc.setQueryData(orderQuery(workshopID, orderID).queryKey, (current) =>
					current ? withPart(current, jobID, saved) : current,
				),
		},
	);
	const form = useForm({
		mode: "onChange",
		resolver: zodResolver(partSchema),
		defaultValues: { name: "", brand: "", quantity: "1", unit_price: "" },
	});
	const submit = form.handleSubmit(async (values) => {
		form.clearErrors("root");
		try {
			await part.mutateAsync({
				jobID,
				body: {
					name: values.name,
					brand: values.brand || null,
					quantity: values.quantity,
					unit_price: values.unit_price || "0",
				},
			});
			toast.success("Repuesto agregado");
			onDone();
		} catch (error) {
			applyFormError(form, error);
		}
	});
	return (
		<Form {...form}>
			<form onSubmit={submit} className="grid gap-5" noValidate>
				<RequiredLegend />
				<div className="grid gap-5 sm:grid-cols-2">
					<TextField
						name="name"
						label="Repuesto"
						placeholder="Ej. Pastillas delanteras"
						maxLength={200}
						autoFocus
						required
					/>
					<TextField
						name="brand"
						label="Marca"
						placeholder="Ej. Bosch"
						maxLength={100}
						optional
					/>
					<NumberField
						name="quantity"
						label="Cantidad"
						min={0.01}
						step="0.01"
						required
					/>
					<NumberField
						name="unit_price"
						label="Precio unitario"
						prefix="$"
						min={0}
						step="0.01"
						placeholder="0.00"
						optional
					/>
				</div>
				<RootError />
				<FormActions>
					<CancelButton onClick={onDone} />
					<SubmitButton pending={part.isPending}>Agregar repuesto</SubmitButton>
				</FormActions>
			</form>
		</Form>
	);
}

const editSchema = z.object({
	reason: requiredText("Ingresa el motivo de ingreso"),
	km: kmField(),
	public_notes: optionalText,
	internal_notes: optionalText,
});

export function EditOrderDialog({
	workshopID,
	order,
	open,
	onOpenChange,
}: {
	workshopID: string;
	order: S["WorkOrderDetail"];
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	return (
		<FormDialog
			open={open}
			onOpenChange={onOpenChange}
			title={`Editar orden #${order.number}`}
			className="sm:max-w-lg"
		>
			<EditOrderForm
				workshopID={workshopID}
				order={order}
				onDone={() => onOpenChange(false)}
			/>
		</FormDialog>
	);
}

function EditOrderForm({
	workshopID,
	order,
	onDone,
}: {
	workshopID: string;
	order: S["WorkOrderDetail"];
	onDone: () => void;
}) {
	const edit = useWorkshopMutation(
		workshopID,
		orderActions(workshopID, order.id).edit,
		{
			inlineErrors: true,
			invalidate: [
				queryKeys.workshop.order(workshopID, order.id),
				queryKeys.workshop.ordersAll(workshopID),
				queryKeys.workshop.ordersPages(workshopID),
			],
			apply: (qc, _variables, saved) =>
				qc.setQueryData(orderQuery(workshopID, order.id).queryKey, (current) =>
					current ? { ...current, ...saved } : current,
				),
		},
	);
	const form = useForm({
		mode: "onChange",
		resolver: zodResolver(editSchema),
		defaultValues: {
			reason: order.reason,
			km: order.odometer_km?.toString() ?? "",
			public_notes: order.public_notes ?? "",
			internal_notes: order.internal_notes ?? "",
		},
	});
	const submit = form.handleSubmit(async (values) => {
		form.clearErrors("root");
		try {
			await edit.mutateAsync({
				reason: values.reason,
				odometer_km: values.km ? Number(values.km) : null,
				public_notes: values.public_notes || null,
				internal_notes: values.internal_notes || null,
			});
			toast.success("Orden actualizada");
			onDone();
		} catch (error) {
			applyFormError(form, error);
		}
	});
	return (
		<Form {...form}>
			<form onSubmit={submit} className="grid gap-5" noValidate>
				<RequiredLegend />
				<TextField name="reason" label="Motivo de ingreso" autoFocus required />
				<NumberField
					name="km"
					label="Kilometraje al ingreso"
					suffix="km"
					min={0}
					step={1}
					optional
					className="sm:max-w-60"
				/>
				<TextareaField
					name="public_notes"
					label="Notas para el propietario"
					optional
				/>
				<TextareaField
					name="internal_notes"
					label={
						<span className="inline-flex items-center gap-1.5">
							<Lock className="size-3.5 text-ink-3" aria-hidden="true" />
							Notas internas (solo tu taller){" "}
						</span>
					}
					optional
				/>
				<RootError />
				<FormActions>
					<CancelButton onClick={onDone} />
					<SubmitButton pending={edit.isPending}>Guardar cambios</SubmitButton>
				</FormActions>
			</form>
		</Form>
	);
}

const cancelSchema = z.object({
	reason: requiredText("Cuenta por qué se cancela la orden"),
});

export function CancelOrderDialog({
	workshopID,
	order,
	open,
	onOpenChange,
}: {
	workshopID: string;
	order: S["WorkOrderDetail"];
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	return (
		<FormDialog
			open={open}
			onOpenChange={onOpenChange}
			title={`¿Cancelar la orden #${order.number}?`}
			description="No se publicará en el historial del vehículo. No se puede deshacer."
		>
			<CancelOrderForm
				workshopID={workshopID}
				orderID={order.id}
				onDone={() => onOpenChange(false)}
			/>
		</FormDialog>
	);
}

function CancelOrderForm({
	workshopID,
	orderID,
	onDone,
}: {
	workshopID: string;
	orderID: string;
	onDone: () => void;
}) {
	const status = useWorkshopMutation(
		workshopID,
		orderActions(workshopID, orderID).status,
		{
			inlineErrors: true,
			invalidate: [
				queryKeys.workshop.order(workshopID, orderID),
				queryKeys.workshop.orderTracking(workshopID, orderID),
				queryKeys.workshop.ordersAll(workshopID),
				queryKeys.workshop.ordersPages(workshopID),
			],
			apply: (qc, _variables, saved) =>
				qc.setQueryData(orderQuery(workshopID, orderID).queryKey, (current) =>
					current ? { ...current, ...saved } : current,
				),
		},
	);
	const form = useForm({
		mode: "onChange",
		resolver: zodResolver(cancelSchema),
		defaultValues: { reason: "" },
	});
	const submit = form.handleSubmit(async (values) => {
		form.clearErrors("root");
		try {
			await status.mutateAsync({
				status: "cancelado",
				cancel_reason: values.reason,
			});
			toast.success("Orden cancelada");
			onDone();
		} catch (error) {
			applyFormError(form, error);
		}
	});
	return (
		<Form {...form}>
			<form onSubmit={submit} className="grid gap-5" noValidate>
				<RequiredLegend />
				<TextareaField
					name="reason"
					label="Motivo de la cancelación"
					placeholder="Ej. El cliente decidió no hacer la reparación"
					autoFocus
					required
				/>
				<RootError />
				<FormActions>
					<CancelButton onClick={onDone}>Volver</CancelButton>
					<SubmitButton
						pending={status.isPending}
						pendingLabel="Cancelando…"
						variant="destructive"
					>
						Cancelar orden
					</SubmitButton>
				</FormActions>
			</form>
		</Form>
	);
}
