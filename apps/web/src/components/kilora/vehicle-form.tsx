import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Form } from "@/components/ui/form";
import { Separator } from "@/components/ui/separator";
import type { CustomerRef } from "@/features/taller/customers";
import { useWorkshopMutation } from "@/features/taller/mutation";
import { createVehicleAction } from "@/features/taller/vehicles";
import { bodyTypeLabels } from "@/lib/domain";
import { applyFormError } from "@/lib/form-errors";
import { queryKeys } from "@/lib/query-keys";
import { CustomerPicker } from "./customer-picker";
import {
	customerPickerDefaults,
	customerPickerSchema,
	toCustomerChoice,
} from "./customer-picker-schema";
import {
	CancelButton,
	FormActions,
	RequiredLegend,
	RootError,
	SelectField,
	SubmitButton,
	TextField,
} from "./form-fields";
import { optionalYearField, plateField, vehicleText } from "./form-schemas";
import {
	VehicleMakeField,
	VehicleModelField,
	VehicleYearField,
} from "./vehicle-fields";

const schema = z.object({
	customer: customerPickerSchema,
	make: vehicleText,
	model: vehicleText,
	year: optionalYearField(),
	plate: plateField,
	bodyType: z.string(),
});

const bodyTypeOptions = Object.entries(bodyTypeLabels).map(
	([value, label]) => ({ value, label }),
);

export function VehicleForm({
	workshopID,
	customer,
	onCancel,
	onCreated,
}: {
	workshopID: string;
	customer?: CustomerRef;
	onCancel?: () => void;
	onCreated: (vehicle: {
		id: string;
		plate: string | null;
		make: string;
		model: string;
		year: number | null;
	}) => void;
}) {
	const create = useWorkshopMutation(
		workshopID,
		createVehicleAction(workshopID),
		{
			inlineErrors: true,
			invalidate: [
				queryKeys.workshop.vehiclesAll(workshopID),
				queryKeys.workshop.vehiclesPages(workshopID),
				queryKeys.workshop.customersPages(workshopID),
			],
			background: true,
		},
	);
	const form = useForm({
		mode: "onChange",
		resolver: zodResolver(schema),
		defaultValues: {
			customer: customerPickerDefaults(customer),
			make: "",
			model: "",
			year: "",
			plate: "",
			bodyType: "",
		},
	});
	const submit = form.handleSubmit(async (values) => {
		form.clearErrors("root");
		try {
			const vehicle = await create.mutateAsync({
				...toCustomerChoice(values.customer),
				plate: values.plate.toUpperCase() || null,
				make: values.make,
				model: values.model,
				year: values.year ? Number(values.year) : null,
				body_type: values.bodyType
					? (values.bodyType as keyof typeof bodyTypeLabels)
					: null,
			});
			toast.success("Vehículo registrado");
			onCreated(vehicle);
		} catch (error) {
			applyFormError(form, error);
		}
	});
	return (
		<Form {...form}>
			<form onSubmit={submit} className="grid gap-5 sm:grid-cols-2" noValidate>
				<RequiredLegend className="sm:col-span-2" />
				<div className="sm:col-span-2">
					<CustomerPicker
						workshopID={workshopID}
						initial={customer}
						locked={!!customer}
						autoFocus={!customer}
					/>
				</div>
				<Separator className="sm:col-span-2" />
				<VehicleMakeField
					bodyTypeFieldName="bodyType"
					autoFocus={!!customer}
					required
				/>
				<VehicleModelField bodyTypeFieldName="bodyType" required />
				<VehicleYearField optional />
				<TextField
					name="plate"
					label="Placa"
					optional
					uppercase
					placeholder="P123456"
				/>
				<SelectField
					name="bodyType"
					label="Tipo de vehículo"
					options={bodyTypeOptions}
					placeholder="Elegí el tipo"
					description="Define el modelo 3D que ve el propietario."
					optional
				/>
				<RootError className="sm:col-span-2" />
				<FormActions>
					{onCancel && <CancelButton onClick={onCancel} />}
					<SubmitButton pending={create.isPending}>
						Registrar vehículo
					</SubmitButton>
				</FormActions>
			</form>
		</Form>
	);
}
