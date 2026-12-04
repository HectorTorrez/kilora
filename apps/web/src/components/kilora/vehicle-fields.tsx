import { CheckIcon, ChevronsUpDown, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
	Command,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
} from "@/components/ui/command";
import { FormControl, FormField } from "@/components/ui/form";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { hasFinePointer } from "@/lib/use-media-query";
import { cn } from "@/lib/utils";
import {
	inferBodyType,
	modelsForMake,
	VEHICLE_MAKES,
	vehicleYearList,
} from "@/lib/vehicle-catalog";
import { FieldShell, type SharedField } from "./form-fields";
import { yearBounds } from "./form-schemas";

function matchesNormalized(a: string, b: string) {
	return (
		a
			.trim()
			.toLowerCase()
			.normalize("NFD")
			.replace(/[\u0300-\u036f]/g, "") ===
		b
			.trim()
			.toLowerCase()
			.normalize("NFD")
			.replace(/[\u0300-\u036f]/g, "")
	);
}

/**
 * Selector con búsqueda para la marca del vehículo. Muestra las marcas más
 * comunes y permite escribir una marca distinta si no está en la lista.
 */
export function VehicleMakeField({
	name = "make",
	modelFieldName = "model",
	bodyTypeFieldName,
	label = "Marca",
	placeholder = "Elegí la marca",
	description,
	optional,
	required,
	className,
	autoFocus,
}: Partial<SharedField> & {
	modelFieldName?: string;
	bodyTypeFieldName?: string;
}) {
	const form = useFormContext();
	const [open, setOpen] = useState(false);
	const [search, setSearch] = useState("");

	const trimmedSearch = search.trim();
	const hasExactMatch =
		trimmedSearch !== "" &&
		VEHICLE_MAKES.some((make) => matchesNormalized(make, trimmedSearch));

	return (
		<FormField
			control={form.control}
			name={name}
			render={({ field }) => {
				const value = String(field.value ?? "");
				const pick = (next: string) => {
					const previous = String(field.value ?? "");
					field.onChange(next);
					if (modelFieldName && !matchesNormalized(previous, next)) {
						const currentModel = String(form.getValues(modelFieldName) ?? "");
						if (currentModel) {
							const validForNewMake = modelsForMake(next).some((entry) =>
								matchesNormalized(entry.name, currentModel),
							);
							if (!validForNewMake) {
								form.setValue(modelFieldName, "", {
									shouldValidate: false,
								});
							}
						}
						if (bodyTypeFieldName) {
							const suggested = inferBodyType(
								next,
								String(form.getValues(modelFieldName) ?? ""),
							);
							if (suggested && !form.getValues(bodyTypeFieldName)) {
								form.setValue(bodyTypeFieldName, suggested, {
									shouldDirty: true,
								});
							}
						}
					}
					setSearch("");
					setOpen(false);
				};

				return (
					<FieldShell
						{...{ className, required, label, optional, description }}
					>
						<Popover
							modal
							open={open}
							onOpenChange={(nextOpen) => {
								setOpen(nextOpen);
								if (!nextOpen) setSearch("");
							}}
						>
							<PopoverTrigger asChild>
								<FormControl>
									<Button
										type="button"
										variant="field"
										role="combobox"
										aria-expanded={open}
										autoFocus={autoFocus && hasFinePointer()}
										ref={field.ref}
										onBlur={field.onBlur}
										className={cn(
											"h-10 w-full justify-between px-3 font-normal",
											!value && "text-muted-foreground",
										)}
									>
										<span className="truncate">{value || placeholder}</span>
										<ChevronsUpDown className="size-4 opacity-50" />
									</Button>
								</FormControl>
							</PopoverTrigger>
							<PopoverContent
								className="w-(--radix-popover-trigger-width) min-w-56 p-0"
								align="start"
							>
								<Command>
									<CommandInput
										placeholder="Buscar marca…"
										value={search}
										onValueChange={setSearch}
									/>
									<CommandList className="max-h-64">
										<CommandEmpty>
											{trimmedSearch
												? "No está en la lista. Podés usarla abajo."
												: "No hay marcas."}
										</CommandEmpty>
										{optional && value && (
											<CommandGroup>
												<CommandItem
													value="sin especificar ninguna"
													onSelect={() => pick("")}
												>
													<span className="text-muted-foreground">
														Sin especificar
													</span>
												</CommandItem>
											</CommandGroup>
										)}
										<CommandGroup heading="Marcas">
											{VEHICLE_MAKES.map((make) => (
												<CommandItem
													key={make}
													value={make}
													onSelect={() => pick(make)}
												>
													{make}
													{matchesNormalized(value, make) && (
														<CheckIcon className="ml-auto size-4" />
													)}
												</CommandItem>
											))}
										</CommandGroup>
										{trimmedSearch && !hasExactMatch && (
											<CommandGroup forceMount heading="Otra marca">
												<CommandItem
													forceMount
													value={`custom-${trimmedSearch}`}
													onSelect={() => pick(trimmedSearch)}
												>
													<Plus className="size-4 text-seal" />
													<span>Usar “{trimmedSearch}”</span>
												</CommandItem>
											</CommandGroup>
										)}
									</CommandList>
								</Command>
							</PopoverContent>
						</Popover>
					</FieldShell>
				);
			}}
		/>
	);
}

/**
 * Selector con búsqueda para el modelo del vehículo. Se adapta a la marca
 * seleccionada y permite escribir otro modelo si no aparece en la lista.
 */
export function VehicleModelField({
	name = "model",
	makeFieldName = "make",
	bodyTypeFieldName,
	label = "Modelo",
	placeholder = "Elegí el modelo",
	description,
	optional,
	required,
	className,
}: Partial<SharedField> & {
	makeFieldName?: string;
	bodyTypeFieldName?: string;
}) {
	const form = useFormContext();
	const selectedMake = String(useWatch({ name: makeFieldName }) ?? "");
	const models = useMemo(() => modelsForMake(selectedMake), [selectedMake]);
	const [open, setOpen] = useState(false);
	const [search, setSearch] = useState("");

	const trimmedSearch = search.trim();
	const hasExactMatch =
		trimmedSearch !== "" &&
		models.some((entry) => matchesNormalized(entry.name, trimmedSearch));

	return (
		<FormField
			control={form.control}
			name={name}
			render={({ field }) => {
				const value = String(field.value ?? "");
				const pick = (next: string) => {
					field.onChange(next);
					if (bodyTypeFieldName && !form.getValues(bodyTypeFieldName)) {
						const suggested = inferBodyType(selectedMake, next);
						if (suggested) {
							form.setValue(bodyTypeFieldName, suggested, {
								shouldDirty: true,
							});
						}
					}
					setSearch("");
					setOpen(false);
				};

				return (
					<FieldShell
						{...{ className, required, label, optional, description }}
					>
						<Popover
							modal
							open={open}
							onOpenChange={(nextOpen) => {
								setOpen(nextOpen);
								if (!nextOpen) setSearch("");
							}}
						>
							<PopoverTrigger asChild>
								<FormControl>
									<Button
										type="button"
										variant="field"
										role="combobox"
										aria-expanded={open}
										ref={field.ref}
										onBlur={field.onBlur}
										className={cn(
											"h-10 w-full justify-between px-3 font-normal",
											!value && "text-muted-foreground",
										)}
									>
										<span className="truncate">
											{value ||
												(selectedMake ? placeholder : "Elegí primero la marca")}
										</span>
										<ChevronsUpDown className="size-4 opacity-50" />
									</Button>
								</FormControl>
							</PopoverTrigger>
							<PopoverContent
								className="w-(--radix-popover-trigger-width) min-w-56 p-0"
								align="start"
							>
								<Command>
									<CommandInput
										placeholder={
											models.length
												? `Buscar modelo de ${selectedMake}…`
												: "Escribí el modelo…"
										}
										value={search}
										onValueChange={setSearch}
									/>
									<CommandList className="max-h-64">
										<CommandEmpty>
											{!selectedMake
												? "Elegí una marca para ver sus modelos, o escribí el modelo arriba."
												: trimmedSearch
													? "No está en la lista. Podés usarlo abajo."
													: "Escribí el nombre del modelo arriba."}
										</CommandEmpty>
										{models.length > 0 && (
											<CommandGroup heading={`Modelos de ${selectedMake}`}>
												{models.map((entry) => (
													<CommandItem
														key={entry.name}
														value={entry.name}
														onSelect={() => pick(entry.name)}
													>
														{entry.name}
														{matchesNormalized(value, entry.name) && (
															<CheckIcon className="ml-auto size-4" />
														)}
													</CommandItem>
												))}
											</CommandGroup>
										)}
										{trimmedSearch && !hasExactMatch && (
											<CommandGroup forceMount heading="Otro modelo">
												<CommandItem
													forceMount
													value={`custom-${trimmedSearch}`}
													onSelect={() => pick(trimmedSearch)}
												>
													<Plus className="size-4 text-seal" />
													<span>Usar “{trimmedSearch}”</span>
												</CommandItem>
											</CommandGroup>
										)}
									</CommandList>
								</Command>
							</PopoverContent>
						</Popover>
					</FieldShell>
				);
			}}
		/>
	);
}

/**
 * Selector con búsqueda para el año del vehículo, con opción de elegir desde la
 * lista o ingresar un año clásico válido.
 */
export function VehicleYearField({
	name = "year",
	label = "Año",
	placeholder = "Elegí el año",
	description,
	optional = true,
	required,
	className,
}: Partial<SharedField>) {
	const form = useFormContext();
	const years = useMemo(() => vehicleYearList(), []);
	const bounds = useMemo(() => yearBounds(), []);
	const [open, setOpen] = useState(false);
	const [search, setSearch] = useState("");

	const trimmedSearch = search.trim();
	const customYearValid =
		/^\d{4}$/.test(trimmedSearch) &&
		Number(trimmedSearch) >= bounds.min &&
		Number(trimmedSearch) <= bounds.max &&
		!years.includes(trimmedSearch);

	return (
		<FormField
			control={form.control}
			name={name}
			render={({ field }) => {
				const value = String(field.value ?? "");
				const pick = (next: string) => {
					field.onChange(next);
					setSearch("");
					setOpen(false);
				};

				return (
					<FieldShell
						{...{ className, required, label, optional, description }}
					>
						<Popover
							modal
							open={open}
							onOpenChange={(nextOpen) => {
								setOpen(nextOpen);
								if (!nextOpen) setSearch("");
							}}
						>
							<PopoverTrigger asChild>
								<FormControl>
									<Button
										type="button"
										variant="field"
										role="combobox"
										aria-expanded={open}
										ref={field.ref}
										onBlur={field.onBlur}
										className={cn(
											"h-10 w-full justify-between px-3 font-normal tabular-nums",
											!value && "text-muted-foreground",
										)}
									>
										<span className="truncate">{value || placeholder}</span>
										<ChevronsUpDown className="size-4 opacity-50" />
									</Button>
								</FormControl>
							</PopoverTrigger>
							<PopoverContent
								className="w-(--radix-popover-trigger-width) min-w-44 p-0"
								align="start"
							>
								<Command>
									<CommandInput
										placeholder="Buscar año…"
										inputMode="numeric"
										value={search}
										onValueChange={setSearch}
									/>
									<CommandList className="max-h-60">
										<CommandEmpty>No encontramos ese año.</CommandEmpty>
										{optional && value && (
											<CommandGroup>
												<CommandItem
													value="sin especificar limpiar"
													onSelect={() => pick("")}
												>
													<span className="text-muted-foreground">
														Sin especificar
													</span>
												</CommandItem>
											</CommandGroup>
										)}
										<CommandGroup heading="Años">
											{years.map((year) => (
												<CommandItem
													key={year}
													value={year}
													onSelect={() => pick(year)}
												>
													<span className="font-mono tabular-nums">{year}</span>
													{value === year && (
														<CheckIcon className="ml-auto size-4" />
													)}
												</CommandItem>
											))}
										</CommandGroup>
										{customYearValid && (
											<CommandGroup forceMount heading="Otro año">
												<CommandItem
													forceMount
													value={`custom-${trimmedSearch}`}
													onSelect={() => pick(trimmedSearch)}
												>
													<Plus className="size-4 text-seal" />
													<span>Usar {trimmedSearch}</span>
												</CommandItem>
											</CommandGroup>
										)}
									</CommandList>
								</Command>
							</PopoverContent>
						</Popover>
					</FieldShell>
				);
			}}
		/>
	);
}
