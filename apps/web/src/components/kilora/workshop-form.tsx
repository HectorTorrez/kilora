import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Form } from "@/components/ui/form";
import { useWorkshopMutation } from "@/features/taller/mutation";
import { adminActions } from "@/features/taller/team";
import { applyFormError } from "@/lib/form-errors";
import { queryKeys } from "@/lib/query-keys";
import { FormDialog } from "./form-dialog";
import {
	CancelButton,
	FormActions,
	NitField,
	RequiredLegend,
	RootError,
	SubmitButton,
	TextField,
} from "./form-fields";
import { formatNit, nitLabel, optionalNit, workshopName } from "./form-schemas";

const schema = z.object({ name: workshopName, nit: optionalNit });

type Workshop = {
	name: string;
	nit?: string | null;
	verified_at?: string | null;
};

export function EditWorkshopDialog({
	workshopID,
	workshop,
	open,
	onOpenChange,
}: {
	workshopID: string;
	workshop: Workshop;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	return (
		<FormDialog
			open={open}
			onOpenChange={onOpenChange}
			title="Editar datos del taller"
			description="Así aparece tu taller en órdenes, cotizaciones y en el historial de los vehículos."
		>
			<WorkshopForm
				workshopID={workshopID}
				workshop={workshop}
				onDone={() => onOpenChange(false)}
			/>
		</FormDialog>
	);
}

function WorkshopForm({
	workshopID,
	workshop,
	onDone,
}: {
	workshopID: string;
	workshop: Workshop;
	onDone: () => void;
}) {
	const qc = useQueryClient();
	const update = useWorkshopMutation(
		workshopID,
		adminActions(workshopID).updateWorkshop,
		{
			inlineErrors: true,
			invalidate: [queryKeys.workshop.detail(workshopID), queryKeys.auth.me()],
		},
	);
	const form = useForm({
		mode: "onChange",
		resolver: zodResolver(schema),
		defaultValues: { name: workshop.name, nit: formatNit(workshop.nit ?? "") },
	});
	const [name, nit] = form.watch(["name", "nit"]);
	const losesVerification =
		!!workshop.verified_at &&
		(name.trim() !== workshop.name ||
			nit.trim() !== formatNit(workshop.nit ?? ""));

	const submit = form.handleSubmit(async (values) => {
		form.clearErrors("root");
		try {
			await update.mutateAsync({ name: values.name, nit: values.nit || null });
			await qc.invalidateQueries({ queryKey: queryKeys.auth.me() });
			toast.success("Datos del taller actualizados");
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
					name="name"
					label="Nombre comercial"
					maxLength={100}
					autoFocus
					required
				/>
				<NitField optional />
				{losesVerification && (
					<Alert>
						<AlertDescription>
							Si cambiás el nombre o el {nitLabel(nit)}, el taller pierde el
							sello de verificado hasta que lo confirmemos de nuevo.
						</AlertDescription>
					</Alert>
				)}
				<RootError />
				<FormActions>
					<CancelButton onClick={onDone} />
					<SubmitButton pending={update.isPending}>
						Guardar cambios
					</SubmitButton>
				</FormActions>
			</form>
		</Form>
	);
}
