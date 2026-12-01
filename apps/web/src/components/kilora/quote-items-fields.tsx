import type { components } from "@kilora/contracts";
import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useFieldArray, useFormContext, useWatch } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { FormControl, FormField, FormItem } from "@/components/ui/form";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { money } from "@/lib/format";
import { formatCents, lineCents } from "@/lib/money";
import { isPartKey, partCatalog } from "@/lib/part-catalog";
import { cn } from "@/lib/utils";
import { AIQuoteDraft, type QuoteDraftItem } from "./ai-quote-draft";
import { NumberField, TextField } from "./form-fields";
import {
	moneyField,
	optionalText,
	quantityField,
	requiredText,
} from "./form-schemas";
import { PartField } from "./part-picker";
import { QuoteTemplateMenu } from "./quote-template-menu";

export const quoteItemSchema = z.object({
	kind: z.enum(["repuesto", "mano_de_obra"]),
	description: requiredText("Ingresá la descripción"),
	brand: optionalText.max(100, "Usá como máximo 100 caracteres"),
	quantity: quantityField,
	unit_price: moneyField(true),
	part: z.string(),
});

export const quoteItemsSchema = z
	.array(quoteItemSchema)
	.min(1, "Agregá al menos un ítem");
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

function draftItemValues(
	item: QuoteDraftItem,
	unitPrice: string,
): QuoteItemValues {
	return {
		kind: item.kind,
		description: item.description,
		brand: "",
		quantity: item.quantity,
		unit_price: item.unit_price ?? unitPrice,
		part: item.part && isPartKey(item.part) ? item.part : "",
	};
}

export function QuoteItemsFields({
	initialUnitPrice = "",
	workshopID,
	vehicle,
	templates = true,
}: {
	initialUnitPrice?: string;
	workshopID?: string;
	vehicle?: string;
	templates?: boolean;
}) {
	const { control, formState, getValues, setValue, trigger } = useFormContext<{
		items: QuoteItemValues[];
	}>();
	const rows = useFieldArray({ control, name: "items" });
	const watched = useWatch({ control, name: "items" });
	let parts = 0;
	let labor = 0;
	for (const item of watched ?? []) {
		const cents = lineCents(item.quantity, item.unit_price);
		if (item.kind === "mano_de_obra") labor += cents;
		else parts += cents;
	}
	const add = () => rows.append(blankQuoteItem(initialUnitPrice));
	const insert = (next: QuoteItemValues[]) => {
		const empty = getValues("items").every(
			(item) => !item.description.trim() && !item.part && !item.brand.trim(),
		);
		if (empty) rows.replace(next);
		else rows.append(next);
	};
	const addDraft = (draft: QuoteDraftItem[]) =>
		insert(draft.map((item) => draftItemValues(item, initialUnitPrice)));
	const validItems = async () =>
		(await trigger("items")) ? getValues("items") : null;
	const error =
		formState.errors.items?.root?.message ?? formState.errors.items?.message;
	return (
		<div className="@container space-y-3">
			{workshopID ? (
				<div className="flex flex-wrap items-start gap-2">
					{templates && (
						<QuoteTemplateMenu
							workshopID={workshopID}
							onItems={insert}
							getItems={validItems}
						/>
					)}
					<AIQuoteDraft
						workshopID={workshopID}
						vehicle={vehicle}
						onItems={addDraft}
					/>
				</div>
			) : null}
			<ol className="space-y-3">
				{rows.fields.map((row, index) => {
					const item = watched?.[index];
					const isPart = item?.kind !== "mano_de_obra";
					return (
						<li
							key={row.id}
							className="space-y-3 rounded-lg border bg-card p-3 @lg:p-4"
						>
							<div className="flex items-center justify-between gap-2">
								<div className="flex items-center gap-3">
									<span className="font-mono text-xs text-ink-3 tabular-nums">
										{String(index + 1).padStart(2, "0")}
									</span>
									<KindToggle name={`items.${index}.kind`} />
								</div>
								<RemoveItemButton
									index={index}
									disabled={rows.fields.length === 1}
									confirm={Boolean(
										item?.description?.trim() ||
											item?.part ||
											item?.brand?.trim(),
									)}
									onRemove={() => rows.remove(index)}
								/>
							</div>
							<div className="grid gap-3 @xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
								<PartField
									name={`items.${index}.part`}
									label="Pieza en el vehículo"
									onPick={(part) => {
										const path = `items.${index}.description` as const;
										if (!getValues(path))
											setValue(path, partCatalog[part].label, {
												shouldValidate: true,
											});
									}}
								/>
								<TextField
									name={`items.${index}.description`}
									label="Descripción"
									placeholder={
										isPart
											? "Ej. Pastillas de freno delanteras"
											: "Ej. Cambio de pastillas"
									}
								/>
							</div>
							<div
								className={cn(
									"grid grid-cols-2 items-start gap-3",
									isPart
										? "@xl:grid-cols-[minmax(0,1fr)_96px_150px_120px]"
										: "@xl:grid-cols-[96px_150px_minmax(0,1fr)]",
								)}
							>
								{isPart && (
									<TextField
										name={`items.${index}.brand`}
										label="Marca"
										placeholder="Ej. Bosch"
										maxLength={100}
										optional
										className="col-span-2 @xl:col-span-1"
									/>
								)}
								<NumberField
									name={`items.${index}.quantity`}
									label="Cantidad"
									min={0.01}
									step="0.01"
								/>
								<NumberField
									name={`items.${index}.unit_price`}
									label={isPart ? "Precio unitario" : "Precio"}
									prefix="$"
									min={0}
									step="0.01"
								/>
								<div className="col-span-2 grid content-start gap-2 @xl:col-span-1">
									<span className="text-sm leading-snug font-medium text-ink-3 @xl:text-right">
										Subtotal
									</span>
									<span className="flex h-10 items-center rounded-md bg-muted/60 px-3 font-mono text-sm font-medium tabular-nums @xl:justify-end @xl:bg-transparent @xl:px-0">
										{money(
											formatCents(lineCents(item?.quantity, item?.unit_price)),
										)}
									</span>
								</div>
							</div>
						</li>
					);
				})}
			</ol>
			{error ? <p className="text-sm text-destructive">{error}</p> : null}
			<div className="flex flex-wrap items-start justify-between gap-4 border-t pt-3">
				<Button type="button" variant="outline" size="sm" onClick={add}>
					<Plus className="size-4" />
					Agregar ítem
				</Button>
				<dl className="grid w-full gap-1 text-[13px] @md:w-auto @md:min-w-56">
					<div className="flex justify-between gap-6 text-ink-3">
						<dt>Repuestos</dt>
						<dd className="font-mono tabular-nums">
							{money(formatCents(parts))}
						</dd>
					</div>
					<div className="flex justify-between gap-6 text-ink-3">
						<dt>Mano de obra</dt>
						<dd className="font-mono tabular-nums">
							{money(formatCents(labor))}
						</dd>
					</div>
					<div className="mt-1 flex items-baseline justify-between gap-6 border-t pt-2">
						<dt className="font-semibold">Total</dt>
						<dd className="font-display text-lg font-bold tabular-nums">
							{money(formatCents(parts + labor))}
						</dd>
					</div>
				</dl>
			</div>
		</div>
	);
}

function RemoveItemButton({
	index,
	disabled,
	confirm,
	onRemove,
}: {
	index: number;
	disabled: boolean;
	confirm: boolean;
	onRemove: () => void;
}) {
	const [open, setOpen] = useState(false);
	const trigger = (
		<Button
			type="button"
			variant="ghost"
			size="icon"
			aria-label={`Quitar ítem ${index + 1}`}
			title="Quitar ítem"
			className="size-9 text-ink-3 hover:text-destructive"
			disabled={disabled}
			onClick={confirm ? undefined : onRemove}
		>
			<Trash2 className="size-4" />
		</Button>
	);
	if (!confirm) return trigger;
	return (
		<Popover open={open} onOpenChange={setOpen}>
			<PopoverTrigger asChild>{trigger}</PopoverTrigger>
			<PopoverContent align="end" className="w-60 space-y-3 p-3">
				<p className="text-sm">¿Quitar este ítem de la cotización?</p>
				<div className="flex justify-end gap-2">
					<Button
						type="button"
						variant="outline"
						size="sm"
						onClick={() => setOpen(false)}
					>
						Cancelar
					</Button>
					<Button
						type="button"
						variant="destructive"
						size="sm"
						onClick={() => {
							setOpen(false);
							onRemove();
						}}
					>
						Quitar
					</Button>
				</div>
			</PopoverContent>
		</Popover>
	);
}

const kindOptions = [
	{ value: "repuesto", label: "Repuesto" },
	{ value: "mano_de_obra", label: "Mano de obra" },
] as const;

function KindToggle({ name }: { name: string }) {
	const form = useFormContext();
	return (
		<FormField
			control={form.control}
			name={name}
			render={({ field }) => (
				<FormItem>
					<FormControl>
						<ToggleGroup
							type="single"
							variant="outline"
							size="sm"
							value={field.value}
							onValueChange={(value) => value && field.onChange(value)}
							aria-label="Tipo de ítem"
						>
							{kindOptions.map((option) => (
								<ToggleGroupItem
									key={option.value}
									value={option.value}
									className="px-3 text-xs data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
								>
									{option.label}
								</ToggleGroupItem>
							))}
						</ToggleGroup>
					</FormControl>
				</FormItem>
			)}
		/>
	);
}
