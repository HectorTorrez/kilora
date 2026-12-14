import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Form } from "@/components/ui/form";
import {
	type Customer,
	createCustomerAction,
	customerQuery,
	updateCustomerAction,
} from "@/features/taller/customers";
import { useWorkshopMutation } from "@/features/taller/mutation";
import { applyFormError } from "@/lib/form-errors";
import { queryKeys } from "@/lib/query-keys";
import {
	CancelButton,
	FormActions,
	RequiredLegend,
	RootError,
	SubmitButton,
	TextField,
} from "./form-fields";
import { emailField, personName } from "./form-schemas";
import { PhoneField } from "./phone-field";
import { optionalPhone } from "./phone-schema";

const schema = z.object({
	full_name: personName,
	phone: optionalPhone.refine(Boolean, "Ingresá el teléfono del cliente"),
	email: z.union([z.literal(""), emailField]),
});

export function CustomerForm({
	workshopID,
	customer,
	onCancel,
	onSaved,
}: {
	workshopID: string;
	customer?: Pick<Customer, "id" | "full_name" | "phone" | "email">;
	onCancel?: () => void;
	onSaved: (customer: Customer) => void;
}) {
	const save = useWorkshopMutation(
		workshopID,
		customer
			? updateCustomerAction(workshopID, customer.id)
			: createCustomerAction(workshopID),
		{
			inlineErrors: true,
			invalidate: [
				queryKeys.workshop.customersPages(workshopID),
				...(customer
					? [queryKeys.workshop.customer(workshopID, customer.id)]
					: []),
			],
			apply: (qc, _variables, saved) =>
				qc.setQueryData(
					customerQuery(workshopID, saved.id).queryKey,
					(current) => (current ? { ...current, ...saved } : current),
				),
		},
	);
	const form = useForm({
		mode: "onChange",
		resolver: zodResolver(schema),
		defaultValues: {
			full_name: customer?.full_name ?? "",
			phone: customer?.phone ?? "",
			email: customer?.email ?? "",
		},
	});
	const submit = form.handleSubmit(async (values) => {
		form.clearErrors("root");
		try {
			const saved = await save.mutateAsync({
				full_name: values.full_name,
				phone: values.phone,
				email: values.email || null,
			});
			toast.success(customer ? "Cliente actualizado" : "Cliente registrado");
			onSaved(saved);
		} catch (error) {
			applyFormError(form, error);
		}
	});
	return (
		<Form {...form}>
			<form onSubmit={submit} className="grid gap-5 sm:grid-cols-2" noValidate>
				<RequiredLegend className="sm:col-span-2" />
				<TextField
					name="full_name"
					label="Nombre completo"
					required
					autoFocus
					maxLength={100}
					inputPattern={/^[\p{L}\p{M} ’'.-]*$/u}
					className="sm:col-span-2"
				/>
				<PhoneField name="phone" label="Teléfono" required />
				<TextField
					name="email"
					label="Correo"
					type="email"
					optional
					description="Sirve para invitarlo a ver el historial."
				/>
				<RootError className="sm:col-span-2" />
				<FormActions>
					{onCancel && <CancelButton onClick={onCancel} />}
					<SubmitButton pending={save.isPending}>
						{customer ? "Guardar cambios" : "Registrar cliente"}
					</SubmitButton>
				</FormActions>
			</form>
		</Form>
	);
}
