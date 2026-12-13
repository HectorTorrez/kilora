import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { FormDialog } from "@/components/kilora/form-dialog";
import {
	FormActions,
	NitField,
	RequiredLegend,
	RootError,
	SubmitButton,
	TextField,
} from "@/components/kilora/form-fields";
import {
	optionalNit,
	requiredText,
	workshopName,
} from "@/components/kilora/form-schemas";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { useCreateWorkshop } from "@/lib/auth";
import { applyFormError } from "@/lib/form-errors";
import { queryKeys } from "@/lib/query-keys";

const newWorkshopSchema = z.object({
	name: workshopName,
	nit: optionalNit,
	branch_name: requiredText("Ingresá el nombre de la sucursal").max(
		100,
		"Usá como máximo 100 caracteres",
	),
});

export default function NewWorkshopDialog({
	open,
	onOpenChange,
	onCreated,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onCreated: (id: string) => void;
}) {
	return (
		<FormDialog
			open={open}
			onOpenChange={onOpenChange}
			title="Registrar otro taller"
			description="Quedás como administrador. Podés cambiar entre tus talleres desde este menú cuando quieras."
		>
			<NewWorkshopForm
				onCancel={() => onOpenChange(false)}
				onCreated={onCreated}
			/>
		</FormDialog>
	);
}

function NewWorkshopForm({
	onCancel,
	onCreated,
}: {
	onCancel: () => void;
	onCreated: (id: string) => void;
}) {
	const create = useCreateWorkshop();
	const qc = useQueryClient();
	const form = useForm({
		mode: "onChange",
		resolver: zodResolver(newWorkshopSchema),
		defaultValues: { name: "", nit: "", branch_name: "Principal" },
	});
	const submit = form.handleSubmit(async (values) => {
		form.clearErrors("root");
		try {
			const created = await create.mutateAsync({
				name: values.name,
				branch_name: values.branch_name,
				nit: values.nit || null,
			});
			await qc.refetchQueries({ queryKey: queryKeys.auth.me() });
			toast.success(`${values.name} registrado. Ya estás trabajando en él.`);
			if (created?.id) onCreated(created.id);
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
					label="Nombre del taller"
					maxLength={100}
					autoFocus
					required
				/>
				<div className="grid gap-5 sm:grid-cols-2">
					<TextField
						name="branch_name"
						label="Primera sucursal"
						maxLength={100}
						description="Después podés tener más."
						required
					/>
					<NitField optional />
				</div>
				<RootError />
				<FormActions>
					<Button
						type="button"
						variant="outline"
						className="w-full sm:w-auto"
						onClick={onCancel}
					>
						Cancelar
					</Button>
					<SubmitButton pending={create.isPending} pendingLabel="Registrando…">
						Registrar taller
					</SubmitButton>
				</FormActions>
			</form>
		</Form>
	);
}
