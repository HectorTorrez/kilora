import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "@tanstack/react-router";
import { ArrowLeftRight } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import {
	type CustomerRef,
	setVehicleCustomerAction,
} from "@/features/taller/customers";
import { useWorkshopMutation } from "@/features/taller/mutation";
import { vehicleQuery } from "@/features/taller/vehicles";
import { applyFormError } from "@/lib/form-errors";
import { phone } from "@/lib/format";
import { queryKeys } from "@/lib/query-keys";
import { CustomerPicker } from "./customer-picker";
import {
	customerPickerDefaults,
	customerPickerSchema,
	toCustomerChoice,
} from "./customer-picker-schema";
import { FormDialog } from "./form-dialog";
import {
	CancelButton,
	FormActions,
	RootError,
	SubmitButton,
} from "./form-fields";
import { DetailList, SectionCard } from "./workshop-ui";

const schema = z.object({ customer: customerPickerSchema });

export function VehicleCustomerCard({
	workshopID,
	vehicleID,
	customer,
}: {
	workshopID: string;
	vehicleID: string;
	customer: CustomerRef | null;
}) {
	const [open, setOpen] = useState(false);
	return (
		<SectionCard
			title="Cliente"
			actions={
				<Button
					type="button"
					variant={customer ? "ghost" : "outline"}
					size="sm"
					onClick={() => setOpen(true)}
				>
					{customer ? (
						<>
							<ArrowLeftRight className="size-4" />
							Cambiar
						</>
					) : (
						"Asignar cliente"
					)}
				</Button>
			}
		>
			{customer ? (
				<div className="space-y-3">
					<Link
						to="/taller/clientes/$customerId"
						params={{ customerId: customer.id }}
						className="flex items-start gap-2 text-[14px] font-semibold text-seal hover:underline"
					>
						<span className="min-w-0 wrap-anywhere">{customer.full_name}</span>
					</Link>
					<DetailList
						items={[
							{
								label: "Teléfono",
								value: phone(customer.phone),

								empty: "Sin teléfono",
							},
							{ label: "Correo", value: customer.email, empty: "Sin correo" },
						]}
					/>
				</div>
			) : (
				<p className="text-sm text-ink-3">Sin cliente asignado.</p>
			)}
			<FormDialog
				open={open}
				onOpenChange={setOpen}
				title={customer ? "Cambiar cliente" : "Asignar cliente"}
			>
				<ChangeCustomerForm
					workshopID={workshopID}
					vehicleID={vehicleID}
					onDone={() => setOpen(false)}
				/>
			</FormDialog>
		</SectionCard>
	);
}

function ChangeCustomerForm({
	workshopID,
	vehicleID,
	onDone,
}: {
	workshopID: string;
	vehicleID: string;
	onDone: () => void;
}) {
	const save = useWorkshopMutation(
		workshopID,
		setVehicleCustomerAction(workshopID, vehicleID),
		{
			inlineErrors: true,
			invalidate: [
				queryKeys.workshop.vehicle(workshopID, vehicleID),
				queryKeys.workshop.vehiclesPages(workshopID),
				queryKeys.workshop.customersPages(workshopID),
			],
			apply: (qc, _variables, saved) =>
				qc.setQueryData(
					vehicleQuery(workshopID, vehicleID).queryKey,
					(current) => (current ? { ...current, customer: saved } : current),
				),
		},
	);
	const form = useForm({
		mode: "onChange",
		resolver: zodResolver(schema),
		defaultValues: { customer: customerPickerDefaults() },
	});
	const submit = form.handleSubmit(async (values) => {
		form.clearErrors("root");
		try {
			await save.mutateAsync(toCustomerChoice(values.customer));
			toast.success("Cliente actualizado");
			onDone();
		} catch (error) {
			applyFormError(form, error);
		}
	});
	return (
		<Form {...form}>
			<form onSubmit={submit} className="grid gap-5" noValidate>
				<CustomerPicker workshopID={workshopID} autoFocus />
				<RootError />
				<FormActions>
					<CancelButton onClick={onDone} />
					<SubmitButton pending={save.isPending}>Guardar</SubmitButton>
				</FormActions>
			</form>
		</Form>
	);
}
