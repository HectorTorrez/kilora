import type { components } from "@kilora/contracts";
import { z } from "zod";
import { todayISO } from "@/lib/format";
import {
	optionalText,
	optionalVehicleText,
	optionalYearField,
	plateField,
	requiredText,
	vehicleText,
} from "./form-schemas";
import { optionalPhone } from "./phone-schema";
import {
	blankQuoteItem,
	quoteItemsSchema,
	quoteItemValues,
} from "./quote-items";

type Schemas = components["schemas"];

export const counterQuoteSchema = z.object({
	customer_id: z.string(),
	customer_name: requiredText("Ingresa el nombre del cliente").max(
		100,
		"Usa como máximo 100 caracteres",
	),
	customer_phone: optionalPhone,
	vehicle_id: z.string(),
	vehicle_make: optionalVehicleText,
	vehicle_model: vehicleText,
	vehicle_year: optionalYearField(),
	vehicle_plate: plateField,
	branch_id: z.string().min(1, "Elige una sucursal"),
	notes: optionalText,
	valid_days: z
		.string()
		.trim()
		.refine(
			(value) =>
				/^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 365,
			"Ingresa entre 1 y 365 días",
		),
	items: quoteItemsSchema,
});

export type CounterQuoteValues = z.infer<typeof counterQuoteSchema>;

function daysUntil(value: string) {
	const start = Date.parse(`${todayISO()}T00:00:00Z`);
	const end = Date.parse(`${value.slice(0, 10)}T00:00:00Z`);
	const days = Math.round((end - start) / 86_400_000);
	return String(Math.min(365, Math.max(days, 1)));
}

export function counterQuoteFormValues(
	quote?: Schemas["CounterQuote"],
	branchID = "",
): CounterQuoteValues {
	return {
		customer_id: quote?.customer_id ?? "",
		customer_name: quote?.customer_name ?? "",
		customer_phone: quote?.customer_phone ?? "",
		vehicle_id: quote?.vehicle_id ?? "",
		vehicle_make: quote?.vehicle_make ?? "",
		vehicle_model: quote?.vehicle_model ?? "",
		vehicle_year: quote?.vehicle_year ? String(quote.vehicle_year) : "",
		vehicle_plate: quote?.vehicle_plate ?? "",
		branch_id: quote?.branch_id ?? branchID,
		notes: quote?.notes ?? "",
		valid_days: quote?.valid_until ? daysUntil(quote.valid_until) : "15",
		items: quote?.items.length
			? quote.items.map(quoteItemValues)
			: [blankQuoteItem()],
	};
}
