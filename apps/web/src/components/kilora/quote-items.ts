import type { components } from "@kilora/contracts";
import { z } from "zod";
import { isPartKey } from "@/lib/part-catalog";
import {
	moneyField,
	optionalText,
	quantityField,
	requiredText,
} from "./form-schemas";

export const quoteItemSchema = z.object({
	kind: z.enum(["repuesto", "mano_de_obra"]),
	description: requiredText("Ingresa la descripción"),
	brand: optionalText.max(100, "Usa como máximo 100 caracteres"),
	quantity: quantityField,
	unit_price: moneyField(true),
	part: z.string(),
});

export const quoteItemsSchema = z
	.array(quoteItemSchema)
	.min(1, "Agrega al menos una línea");

export type QuoteItemValues = z.infer<typeof quoteItemSchema>;

export function blankQuoteItem(unitPrice = ""): QuoteItemValues {
	return {
		kind: "repuesto",
		description: "",
		brand: "",
		quantity: "1",
		unit_price: unitPrice,
		part: "",
	};
}

export function quoteItemValues(
	item: components["schemas"]["QuoteItem"],
): QuoteItemValues {
	return {
		kind: item.kind,
		description: item.description,
		brand: item.brand ?? "",
		quantity: String(item.quantity),
		unit_price: String(item.unit_price),
		part: item.part ?? "",
	};
}

export function quoteItemPayload(
	item: QuoteItemValues,
): components["schemas"]["QuoteItem"] {
	return {
		kind: item.kind,
		description: item.description,
		brand: item.kind === "repuesto" ? item.brand.trim() || null : null,
		quantity: item.quantity,
		unit_price: item.unit_price,
		part: isPartKey(item.part) ? item.part : null,
	};
}
