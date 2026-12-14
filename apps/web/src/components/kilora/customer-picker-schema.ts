import { z } from "zod";
import type { CustomerChoice, CustomerRef } from "@/features/taller/customers";
import { emailField, personName } from "./form-schemas";
import { optionalPhone } from "./phone-schema";

export const customerPickerSchema = z
	.object({
		mode: z.enum(["existing", "new"]),
		id: z.string(),
		full_name: z.string(),
		phone: z.string(),
		email: z.string(),
	})
	.superRefine((value, ctx) => {
		if (value.mode === "existing") {
			if (!value.id)
				ctx.addIssue({
					code: "custom",
					path: ["id"],
					message: "Elegí un cliente o registrá uno nuevo",
				});
			return;
		}
		const name = personName.safeParse(value.full_name);
		if (!name.success)
			ctx.addIssue({
				code: "custom",
				path: ["full_name"],
				message: value.full_name.trim()
					? name.error.issues[0].message
					: "Ingresá el nombre del cliente",
			});
		if (!value.phone.trim())
			ctx.addIssue({
				code: "custom",
				path: ["phone"],
				message: "Ingresá el teléfono del cliente",
			});
		else if (!optionalPhone.safeParse(value.phone).success)
			ctx.addIssue({
				code: "custom",
				path: ["phone"],
				message: "Ingresá un teléfono válido para el país elegido",
			});
		if (value.email.trim() && !emailField.safeParse(value.email).success)
			ctx.addIssue({
				code: "custom",
				path: ["email"],
				message: "Ingresá un correo válido",
			});
	});

export type CustomerPickerValues = z.infer<typeof customerPickerSchema>;

export function customerPickerDefaults(
	customer?: CustomerRef | null,
): CustomerPickerValues {
	return {
		mode: "existing",
		id: customer?.id ?? "",
		full_name: "",
		phone: "",
		email: "",
	};
}

export function toCustomerChoice(value: CustomerPickerValues): CustomerChoice {
	return value.mode === "existing"
		? { customer_id: value.id }
		: {
				customer: {
					full_name: value.full_name.trim(),
					phone: value.phone,
					email: value.email.trim() || null,
				},
			};
}
