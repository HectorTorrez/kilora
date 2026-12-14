import { zodResolver } from "@hookform/resolvers/zod";
import type { components } from "@kilora/contracts";
import { useQuery } from "@tanstack/react-query";
import { Printer, UserRound } from "lucide-react";
import { useId, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { Label } from "@/components/ui/label";
import { SearchInput } from "@/components/ui/search-input";
import {
	type CustomerRef,
	customersPageQuery,
} from "@/features/taller/customers";
import { vehiclesPageQuery } from "@/features/taller/vehicles";
import { applyFormError } from "@/lib/form-errors";
import { money, phone } from "@/lib/format";
import { formatCents, lineCents } from "@/lib/money";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { type CounterQuoteValues, counterQuoteSchema } from "./counter-quote";
import {
	NumberField,
	RequiredLegend,
	RootError,
	SelectField,
	SubmitButton,
	TextareaField,
	TextField,
} from "./form-fields";
import { PhoneField } from "./phone-field";
import { quoteItemPayload } from "./quote-items";
import { QuoteItemsFields } from "./quote-items-fields";
import {
	VehicleMakeField,
	VehicleModelField,
	VehicleYearField,
} from "./vehicle-fields";
import { DetailList, Plate, SectionCard, StepTitle } from "./workshop-ui";

type Schemas = components["schemas"];

function toCounterQuoteInput(
	values: CounterQuoteValues,
): Schemas["CounterQuoteInput"] {
	const plate = values.vehicle_plate.replace(/[\s-]/g, "").toUpperCase();
	return {
		customer_id: values.customer_id || null,
		customer_name: values.customer_name,
		customer_phone: values.customer_phone || null,
		vehicle_id: values.vehicle_id || null,
		vehicle_make: values.vehicle_make.trim() || null,
		vehicle_model: values.vehicle_model,
		vehicle_year: values.vehicle_year ? Number(values.vehicle_year) : null,
		vehicle_plate: plate || null,
		branch_id: values.branch_id,
		notes: values.notes.trim() || null,
		valid_days: Number(values.valid_days),
		items: values.items.map(quoteItemPayload),
	};
}

type VehicleSearchItem = {
	id: string;
	plate: string | null;
	make: string;
	model: string;
	year: number | null;
	customer?: CustomerRef | null;
};

function CustomerSection({
	workshopID,
	customer,
	customerPhone,
	linkedCustomer,
	onLinkCustomer,
	onUnlinkCustomer,
}: {
	workshopID: string;
	customer: string;
	customerPhone: string;
	linkedCustomer: string;
	onLinkCustomer: (customer: CustomerRef) => void;
	onUnlinkCustomer: () => void;
}) {
	const [customerSearch, setCustomerSearch] = useState("");
	const customerQ = customerSearch.trim().toLowerCase().replace(/[\s-]/g, "");
	const customers = useQuery({
		...customersPageQuery(workshopID, customerQ, 0, 5),
		enabled: !!customerQ && !linkedCustomer,
	});
	const handleLink = (selected: CustomerRef) => {
		onLinkCustomer(selected);
		setCustomerSearch("");
	};

	return (
		<SectionCard
			title={
				<StepTitle n={1} done={!!customer.trim()}>
					Cliente
				</StepTitle>
			}
		>
			{linkedCustomer ? (
				<div className="flex items-center gap-3 rounded-md border border-seal/30 bg-seal-soft/50 p-3 text-sm">
					<UserRound className="size-4 shrink-0 text-seal" />
					<p className="min-w-0 flex-1">
						<span className="block truncate font-semibold">{customer}</span>
						<span className="block truncate font-mono text-xs text-ink-3">
							{phone(customerPhone) || "Sin teléfono"}
						</span>
					</p>
					<Button
						type="button"
						variant="ghost"
						size="sm"
						onClick={onUnlinkCustomer}
					>
						Cambiar
					</Button>
				</div>
			) : (
				<div className="grid gap-5">
					<div className="grid gap-2">
						<SearchInput
							containerClassName=""
							aria-label="Buscar cliente del taller"
							value={customerSearch}
							autoComplete="off"
							placeholder="Buscar cliente del taller por nombre o teléfono (opcional)"
							onChange={(event) => setCustomerSearch(event.target.value)}
						/>
						{customerQ && customers.data?.items.length ? (
							<ul
								aria-label="Clientes del taller"
								className="divide-y overflow-hidden rounded-lg border"
							>
								{customers.data.items.map((c) => (
									<li key={c.id}>
										<button
											type="button"
											className="flex w-full items-center gap-3 px-3 py-2 text-left text-sm hover:bg-seal-soft"
											onClick={() => handleLink(c)}
										>
											<span className="min-w-0 flex-1 truncate font-medium">
												{c.full_name}
											</span>
											<span className="font-mono text-xs text-ink-3">
												{phone(c.phone)}
											</span>
										</button>
									</li>
								))}
							</ul>
						) : null}
					</div>
					<div className="grid gap-5 sm:grid-cols-2">
						<TextField
							name="customer_name"
							label="Nombre"
							autoComplete="name"
							required
							autoFocus
						/>
						<PhoneField
							name="customer_phone"
							label="Teléfono"
							optional
							description="Necesario para convertirla en orden."
						/>
					</div>
				</div>
			)}
		</SectionCard>
	);
}

function VehicleSearchResults({
	isLoading,
	matches,
	onPick,
}: {
	isLoading: boolean;
	matches: VehicleSearchItem[];
	onPick: (vehicle: VehicleSearchItem) => void;
}) {
	if (isLoading) {
		return <p className="text-sm text-ink-3">Buscando vehículos…</p>;
	}
	if (matches.length === 0) {
		return (
			<p className="text-sm text-ink-3">
				Ningún vehículo coincide. Podés completar los datos a mano.
			</p>
		);
	}
	return (
		<ul aria-label="Vehículos del taller" className="grid gap-2 sm:grid-cols-2">
			{matches.map((vehicle) => (
				<li key={vehicle.id}>
					<button
						type="button"
						className="pressable flex w-full items-center gap-3 rounded-md border bg-background/50 p-2.5 text-left hover:border-seal/40 hover:bg-seal-soft/40"
						onClick={() => onPick(vehicle)}
					>
						<Plate value={vehicle.plate} />
						<span className="min-w-0 flex-1">
							<span className="block truncate text-[13px] font-medium">
								{vehicle.make} {vehicle.model}
								{vehicle.year ? ` ${vehicle.year}` : ""}
							</span>
							<span className="block truncate text-xs text-ink-3">
								{vehicle.customer?.full_name || "Sin cliente"}
							</span>
						</span>
					</button>
				</li>
			))}
		</ul>
	);
}

function VehicleSection({
	workshopID,
	linked,
	model,
	onPickVehicle,
	onUnlinkVehicle,
}: {
	workshopID: string;
	linked: string;
	model: string;
	onPickVehicle: (vehicle: VehicleSearchItem) => void;
	onUnlinkVehicle: () => void;
}) {
	const searchId = useId();
	const [search, setSearch] = useState("");
	const debouncedSearch = useDebouncedValue(search, 220);
	const [openSearch, setOpenSearch] = useState(false);
	const query = debouncedSearch.trim().toLowerCase().replace(/[\s-]/g, "");
	const { data: vehiclesPage, isLoading } = useQuery({
		...vehiclesPageQuery(workshopID, query, [], 0, {}, 8),
		enabled: openSearch && !!query,
	});
	const matches = query ? (vehiclesPage?.items ?? []) : [];

	const handlePick = (vehicle: VehicleSearchItem) => {
		onPickVehicle(vehicle);
		setSearch("");
		setOpenSearch(false);
	};

	return (
		<SectionCard
			title={
				<StepTitle n={2} done={!!model.trim()}>
					Vehículo
				</StepTitle>
			}
			description="Si ya está registrado en el taller, buscalo y se completan los datos."
		>
			<div className="grid gap-5">
				<div className="grid gap-2">
					<Label htmlFor={searchId}>
						Buscar vehículo del taller{" "}
						<span className="font-normal text-muted-foreground">
							(opcional)
						</span>
					</Label>
					<SearchInput
						containerClassName=""
						id={searchId}
						value={search}
						autoComplete="off"
						placeholder="Placa, marca o cliente"
						onFocus={() => setOpenSearch(true)}
						onChange={(event) => {
							setSearch(event.target.value);
							setOpenSearch(true);
						}}
					/>
					{linked ? (
						<div className="flex items-center justify-between gap-3 rounded-md border border-seal/30 bg-seal-soft/50 p-3 text-sm">
							<p className="font-medium">Vinculado a un vehículo del taller</p>
							<Button
								type="button"
								variant="ghost"
								size="sm"
								onClick={onUnlinkVehicle}
							>
								Cambiar
							</Button>
						</div>
					) : null}
					{openSearch && query ? (
						<VehicleSearchResults
							isLoading={isLoading}
							matches={matches}
							onPick={handlePick}
						/>
					) : null}
				</div>
				<div className="grid gap-5 sm:grid-cols-2">
					<VehicleMakeField
						name="vehicle_make"
						modelFieldName="vehicle_model"
						optional
					/>
					<VehicleModelField
						name="vehicle_model"
						makeFieldName="vehicle_make"
						required
					/>
					<VehicleYearField name="vehicle_year" optional />
					<TextField
						name="vehicle_plate"
						label="Placa"
						uppercase
						optional
						placeholder="P123456"
					/>
				</div>
			</div>
		</SectionCard>
	);
}

function ConditionsSection({
	branches,
}: {
	branches: { branch_id: string; branch_name: string }[];
}) {
	return (
		<SectionCard title={<StepTitle n={4}>Condiciones</StepTitle>}>
			<div className="grid gap-5 sm:grid-cols-2">
				<NumberField
					name="valid_days"
					label="Válida por"
					suffix="días"
					min={1}
					max={365}
					step="1"
					description="Después de este plazo el precio puede cambiar."
					required
				/>
				{branches.length !== 1 ? (
					<SelectField
						name="branch_id"
						label="Sucursal"
						options={branches.map((branch) => ({
							value: branch.branch_id,
							label: branch.branch_name,
						}))}
						required
					/>
				) : null}
				<TextareaField
					name="notes"
					label="Notas para el cliente"
					optional
					className="sm:col-span-2"
					placeholder="Ej. Precio de repuestos sujeto a disponibilidad"
					description="Aparecen en la cotización impresa y en el link que recibe el cliente."
				/>
			</div>
		</SectionCard>
	);
}

function QuoteSummarySidebar({
	customer,
	vehicle,
	validDays,
	total,
	pending,
	showPrint,
	submitLabel,
	onCancel,
	onSetPrintIntent,
}: {
	customer: string;
	vehicle: string;
	validDays: string;
	total: number;
	pending: boolean;
	showPrint: boolean;
	submitLabel: string;
	onCancel?: () => void;
	onSetPrintIntent: (print: boolean) => void;
}) {
	return (
		<aside className="lg:sticky lg:top-6">
			<SectionCard title="Resumen">
				<DetailList
					items={[
						{ label: "Cliente", value: customer.trim() },
						{ label: "Vehículo", value: vehicle },
						{
							label: "Válida por",
							value: validDays ? `${validDays} días` : "",
						},
					]}
				/>
				<div className="mt-4 flex items-baseline justify-between border-t pt-3">
					<span className="text-[13px] font-medium">Total</span>
					<span className="font-display text-2xl font-bold tabular-nums">
						{money(formatCents(total))}
					</span>
				</div>
				<RootError className="mt-4" />
				<div className="mt-4 grid gap-2">
					<SubmitButton
						pending={pending}
						className="w-full sm:w-full"
						onClick={() => onSetPrintIntent(false)}
					>
						{submitLabel}
					</SubmitButton>
					{showPrint ? (
						<Button
							type="submit"
							variant="outline"
							className="w-full"
							loading={pending}
							onClick={() => onSetPrintIntent(true)}
						>
							<Printer className="size-4" />
							Guardar e imprimir
						</Button>
					) : null}
					{onCancel ? (
						<Button
							type="button"
							variant="ghost"
							className="w-full"
							onClick={onCancel}
						>
							Cancelar
						</Button>
					) : null}
				</div>
				<p className="mt-3 text-center text-[11.5px] text-ink-3">
					<span className="text-destructive">*</span> Campo obligatorio
				</p>
			</SectionCard>
		</aside>
	);
}

function MobileQuoteTotalBar({
	total,
	pending,
	submitLabel,
	onSetPrintIntent,
}: {
	total: number;
	pending: boolean;
	submitLabel: string;
	onSetPrintIntent: (print: boolean) => void;
}) {
	return (
		<div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom,0px))] z-20 border-t bg-card/95 px-4 py-2.5 backdrop-blur lg:hidden print:hidden">
			<div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
				<div className="min-w-0 leading-tight">
					<p className="text-[11px] text-ink-3">Total cotización</p>
					<p className="font-display text-lg font-bold tabular-nums">
						{money(formatCents(total))}
					</p>
				</div>
				<SubmitButton
					pending={pending}
					size="sm"
					className="w-auto shrink-0 sm:w-auto"
					onClick={() => onSetPrintIntent(false)}
				>
					{submitLabel}
				</SubmitButton>
			</div>
		</div>
	);
}

export function CounterQuoteForm({
	workshopID,
	branches,
	initial,
	pending = false,
	showPrint = false,
	submitLabel = "Guardar cotización",
	onCancel,
	onSubmit,
}: {
	submitLabel?: string;
	workshopID: string;
	branches: { branch_id: string; branch_name: string }[];
	initial: CounterQuoteValues;
	pending?: boolean;
	showPrint?: boolean;
	onCancel?: () => void;
	onSubmit: (
		body: Schemas["CounterQuoteInput"],
		print: boolean,
	) => Promise<void>;
}) {
	const intent = useRef(false);
	const form = useForm({
		mode: "onChange",
		resolver: zodResolver(counterQuoteSchema),
		defaultValues: initial,
	});
	const linked = form.watch("vehicle_id");
	const linkedCustomer = form.watch("customer_id");
	const [customer, customerPhone, model, make, year, items, validDays] =
		form.watch([
			"customer_name",
			"customer_phone",
			"vehicle_model",
			"vehicle_make",
			"vehicle_year",
			"items",
			"valid_days",
		]);

	const linkCustomer = (selected: CustomerRef) => {
		form.setValue("customer_id", selected.id);
		form.setValue("customer_name", selected.full_name, {
			shouldValidate: true,
		});
		form.setValue("customer_phone", selected.phone ?? "", {
			shouldValidate: true,
		});
	};

	const pickVehicle = (picked: VehicleSearchItem) => {
		form.setValue("vehicle_id", picked.id);
		form.setValue("vehicle_make", picked.make);
		form.setValue("vehicle_model", picked.model);
		form.setValue("vehicle_year", picked.year ? String(picked.year) : "");
		form.setValue("vehicle_plate", picked.plate ?? "");
		if (picked.customer) linkCustomer(picked.customer);
	};

	const submit = form.handleSubmit(async (values) => {
		const branch_id = values.branch_id || branches[0]?.branch_id;
		if (!branch_id) {
			form.setError("root", {
				message: "No hay una sucursal disponible para guardar la cotización.",
			});
			return;
		}
		form.clearErrors("root");
		try {
			await onSubmit(
				toCounterQuoteInput({ ...values, branch_id }),
				intent.current,
			);
		} catch (error) {
			applyFormError(form, error);
		}
	});

	const total = (items ?? []).reduce(
		(sum, item) => sum + lineCents(item.quantity, item.unit_price),
		0,
	);
	const vehicle = [make, model, year].filter(Boolean).join(" ");

	return (
		<Form {...form}>
			<form
				onSubmit={submit}
				className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]"
				noValidate
			>
				<div className="min-w-0 space-y-6">
					<RequiredLegend />
					<CustomerSection
						workshopID={workshopID}
						customer={customer}
						customerPhone={customerPhone}
						linkedCustomer={linkedCustomer}
						onLinkCustomer={linkCustomer}
						onUnlinkCustomer={() => form.setValue("customer_id", "")}
					/>
					<VehicleSection
						workshopID={workshopID}
						linked={linked}
						model={model}
						onPickVehicle={pickVehicle}
						onUnlinkVehicle={() => form.setValue("vehicle_id", "")}
					/>
					<SectionCard
						title={
							<StepTitle n={3} done={total > 0}>
								Repuestos y mano de obra
							</StepTitle>
						}
					>
						<QuoteItemsFields workshopID={workshopID} vehicle={vehicle} />
					</SectionCard>
					<ConditionsSection branches={branches} />
				</div>
				<QuoteSummarySidebar
					customer={customer}
					vehicle={vehicle}
					validDays={validDays}
					total={total}
					pending={pending}
					showPrint={showPrint}
					submitLabel={submitLabel}
					onCancel={onCancel}
					onSetPrintIntent={(print) => {
						intent.current = print;
					}}
				/>
				<MobileQuoteTotalBar
					total={total}
					pending={pending}
					submitLabel={submitLabel}
					onSetPrintIntent={(print) => {
						intent.current = print;
					}}
				/>
			</form>
		</Form>
	);
}
