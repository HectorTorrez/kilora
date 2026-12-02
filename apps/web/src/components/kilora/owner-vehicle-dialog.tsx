import { zodResolver } from "@hookform/resolvers/zod";
import type { components } from "@kilora/contracts";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
	applyFormError,
	FormActions,
	RequiredLegend,
	RootError,
	SelectField,
	SubmitButton,
	TextField,
} from "@/components/kilora/form-fields";
import {
	optionalYearField,
	plateField,
	vehicleText,
} from "@/components/kilora/form-schemas";
import {
	VehicleMakeField,
	VehicleModelField,
	VehicleYearField,
} from "@/components/kilora/vehicle-fields";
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
import { bodyTypeLabels } from "@/lib/domain";

type OwnerVehicleInput = components["schemas"]["OwnerVehicleInput"];
type BodyType = components["schemas"]["BodyType"];

const bodyTypeOptions = Object.entries(bodyTypeLabels).map(
	([value, label]) => ({ value, label }),
);

const isFinePointer = () =>
	typeof window !== "undefined" && window.matchMedia("(pointer: fine)").matches;

const vehicleSchema = z.object({
	make: vehicleText,
	model: vehicleText,
	year: optionalYearField(),
	plate: plateField,
	bodyType: z.string(),
});

export type OwnerVehicleDefaults = {
	make: string;
	model: string;
	year: number | null | undefined;
	plate: string | null | undefined;
	bodyType: BodyType | null | undefined;
};

const emptyDefaults: OwnerVehicleDefaults = {
	make: "",
	model: "",
	year: null,
	plate: null,
	bodyType: null,
};

function formValues(vehicle: OwnerVehicleDefaults) {
	return {
		make: vehicle.make,
		model: vehicle.model,
		year: vehicle.year ? String(vehicle.year) : "",
		plate: vehicle.plate ?? "",
		bodyType: vehicle.bodyType ?? "",
	};
}

export function OwnerVehicleDialog({
	open,
	onOpenChange,
	title,
	description,
	submitLabel,
	pending,
	vehicle = emptyDefaults,
	onSave,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	title: string;
	description: string;
	submitLabel: string;
	pending: boolean;
	vehicle?: OwnerVehicleDefaults;
	onSave: (body: OwnerVehicleInput) => Promise<void>;
}) {
	const form = useForm({
		mode: "onChange",
		resolver: zodResolver(vehicleSchema),
		defaultValues: formValues(vehicle),
	});
	const submit = form.handleSubmit(async (values) => {
		form.clearErrors("root");
		try {
			await onSave({
				plate: values.plate.toUpperCase(),
				make: values.make,
				model: values.model,
				...(values.year ? { year: Number(values.year) } : {}),
				...(values.bodyType ? { body_type: values.bodyType as BodyType } : {}),
			});
		} catch (error) {
			applyFormError(form, error, { toast: true });
		}
	});

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-h-[min(40rem,calc(100dvh-2rem))] overflow-y-auto sm:max-w-xl">
				<DialogHeader className="pr-8">
					<DialogTitle className="font-display text-xl">{title}</DialogTitle>
					<DialogDescription>{description}</DialogDescription>
				</DialogHeader>
				<Form {...form}>
					<form
						onSubmit={submit}
						className="grid gap-5 sm:grid-cols-2"
						noValidate
					>
						<RequiredLegend className="sm:col-span-2" />
						<VehicleMakeField
							bodyTypeFieldName="bodyType"
							autoFocus={isFinePointer()}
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
							optional
							className="sm:col-span-2"
						/>
						<RootError />
						<DialogFooter className="sm:col-span-2">
							<FormActions className="w-full">
								<Button
									type="button"
									variant="outline"
									className="w-full sm:w-auto"
									onClick={() => onOpenChange(false)}
								>
									Cancelar
								</Button>
								<SubmitButton pending={pending}>{submitLabel}</SubmitButton>
							</FormActions>
						</DialogFooter>
					</form>
				</Form>
			</DialogContent>
		</Dialog>
	);
}
