import { useQuery } from "@tanstack/react-query";
import { UserPlus } from "lucide-react";
import { useEffect, useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
} from "@/components/ui/form";
import { SearchInput } from "@/components/ui/search-input";
import { Skeleton } from "@/components/ui/skeleton";
import {
	type CustomerRef,
	customersPageQuery,
} from "@/features/taller/customers";
import { phone } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { CustomerPickerValues } from "./customer-picker-schema";
import { TextField } from "./form-fields";
import { PhoneField } from "./phone-field";

function useDebounced<T>(value: T, ms = 200) {
	const [debounced, setDebounced] = useState(value);
	useEffect(() => {
		const timer = setTimeout(() => setDebounced(value), ms);
		return () => clearTimeout(timer);
	}, [value, ms]);
	return debounced;
}

export function CustomerPicker({
	workshopID,
	initial,
	locked = false,
	autoFocus = false,
}: {
	workshopID: string;
	initial?: CustomerRef | null;
	locked?: boolean;
	autoFocus?: boolean;
}) {
	const form = useFormContext<{ customer: CustomerPickerValues }>();
	const mode = useWatch({ control: form.control, name: "customer.mode" });
	const id = useWatch({ control: form.control, name: "customer.id" });
	const [selected, setSelected] = useState<CustomerRef | null>(initial ?? null);
	const [search, setSearch] = useState("");
	const q = useDebounced(search.trim().toLowerCase().replace(/[\s-]/g, ""));
	const results = useQuery({
		...customersPageQuery(workshopID, q, 0, 6),
		enabled: !!workshopID && mode === "existing" && !id,
		placeholderData: (previous) => previous,
	});

	const set = (name: keyof CustomerPickerValues, value: string) =>
		form.setValue(`customer.${name}`, value, {
			shouldDirty: true,
			shouldValidate: form.formState.isSubmitted,
		});
	const pick = (customer: CustomerRef) => {
		setSelected(customer);
		set("id", customer.id);
		form.clearErrors("customer");
	};
	const startNew = () => {
		const typed = search.trim();
		const digits = typed.replace(/\D/g, "");
		if (typed && digits.length === typed.replace(/[\s()+-]/g, "").length) {
			if (digits.length === 8) set("phone", `+503${digits}`);
			else if (typed.startsWith("+")) set("phone", `+${digits}`);
		} else if (typed) set("full_name", typed);
		set("id", "");
		set("mode", "new");
		form.clearErrors("customer");
	};
	const backToSearch = () => {
		set("mode", "existing");
		form.clearErrors("customer");
	};

	if (mode === "new")
		return (
			<fieldset className="grid gap-4 sm:grid-cols-2">
				<legend className="mb-4 text-[13px] font-semibold">
					Cliente nuevo
				</legend>
				<TextField
					name="customer.full_name"
					label="Nombre completo"
					required
					autoFocus
					maxLength={100}
					inputPattern={/^[\p{L}\p{M} ’'.-]*$/u}
					autoComplete="off"
				/>
				<PhoneField name="customer.phone" label="Teléfono" required />
				<TextField
					name="customer.email"
					label="Correo"
					type="email"
					optional
					autoComplete="off"
					className="sm:col-span-2"
				/>
				<div className="sm:col-span-2">
					<Button
						type="button"
						variant="ghost"
						size="sm"
						className="-ml-2"
						onClick={backToSearch}
					>
						Elegir un cliente existente
					</Button>
				</div>
			</fieldset>
		);

	return (
		<FormField
			control={form.control}
			name="customer.id"
			render={() => (
				<FormItem required>
					<FormLabel>Cliente</FormLabel>
					{id && selected ? (
						<div className="flex items-center gap-3 rounded-md border p-3">
							<div className="min-w-0 flex-1">
								<p
									className="truncate text-[13.5px] font-semibold"
									title={selected.full_name}
								>
									{selected.full_name}
								</p>
								<p
									className="truncate text-xs text-ink-3 tabular-nums"
									title={phone(selected.phone) || "Sin teléfono"}
								>
									{phone(selected.phone) || "Sin teléfono"}
								</p>
							</div>
							{!locked && (
								<Button
									type="button"
									variant="ghost"
									size="sm"
									className="shrink-0"
									onClick={() => set("id", "")}
								>
									Cambiar
								</Button>
							)}
						</div>
					) : (
						<div className="space-y-2">
							<SearchInput
								autoFocus={autoFocus}
								aria-label="Buscar cliente"
								placeholder="Buscar por nombre o teléfono"
								value={search}
								onChange={(event) => setSearch(event.target.value)}
								onKeyDown={(event) => {
									if (event.key !== "Enter") return;
									event.preventDefault();
									const first = results.data?.items[0];
									if (first && q) pick(first);
								}}
							/>
							{results.isLoading ? (
								<Skeleton className="h-16" />
							) : (
								<ul
									className={cn(
										"divide-y overflow-hidden rounded-md border",
										!results.data?.items.length && "hidden",
									)}
								>
									{results.data?.items.map((c) => (
										<li key={c.id}>
											<button
												type="button"
												onClick={() => pick(c)}
												className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-seal-soft/40 focus-visible:bg-seal-soft/40 focus-visible:outline-none"
											>
												<span
													className="min-w-0 flex-1 truncate text-[13px] font-medium"
													title={c.full_name}
												>
													{c.full_name}
												</span>
												<span className="shrink-0 text-xs text-ink-3 tabular-nums">
													{phone(c.phone) || "Sin teléfono"}
												</span>
											</button>
										</li>
									))}
								</ul>
							)}
							<Button
								type="button"
								variant="outline"
								size="sm"
								onClick={startNew}
							>
								<UserPlus className="size-4" /> Registrar cliente nuevo
							</Button>
						</div>
					)}
					<FormMessage />
				</FormItem>
			)}
		/>
	);
}
