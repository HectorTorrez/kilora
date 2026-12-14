import { zodResolver } from "@hookform/resolvers/zod";
import type { components } from "@kilora/contracts";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Lock, Plus } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { FormDialog } from "@/components/kilora/form-dialog";
import {
	FormError,
	NumberField,
	RequiredLegend,
	RootError,
	SelectField,
	TextareaField,
	TextField,
} from "@/components/kilora/form-fields";
import {
	kmField,
	optionalText,
	requiredText,
} from "@/components/kilora/form-schemas";
import { OrderIntakeEditor } from "@/components/kilora/order-intake-editor";
import { VehicleForm } from "@/components/kilora/vehicle-form";
import {
	BackLink,
	DetailList,
	PageBody,
	PageHeader,
	Plate,
	SectionCard,
	StepTitle,
} from "@/components/kilora/workshop-ui";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { SearchInput } from "@/components/ui/search-input";
import { Skeleton } from "@/components/ui/skeleton";
import { useWorkshopMutation } from "@/features/taller/mutation";
import { intakeActions } from "@/features/taller/order-intake";
import { createOrderAction, orderQuery } from "@/features/taller/orders";
import {
	unlessFailed,
	useActiveBranch,
	useTallerContext,
	useWorkshopId,
} from "@/features/taller/session";
import { vehicleQuery, vehiclesPageQuery } from "@/features/taller/vehicles";
import { applyFormError } from "@/lib/form-errors";
import { km as formatKm } from "@/lib/format";
import {
	emptyIntakeDraft,
	hasIntakeDraftData,
	type IntakeDraftState,
	toIntakeInput,
} from "@/lib/intake";
import { warm } from "@/lib/route-data";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { cn } from "@/lib/utils";
import { selectedWorkspace } from "@/lib/workspace-selection";

const VEHICLE_PICKER_LIMIT = 6;

export const Route = createFileRoute("/taller/ordenes/nueva")({
	validateSearch: (search: Record<string, unknown>): { vehiculo?: string } => ({
		vehiculo: typeof search.vehiculo === "string" ? search.vehiculo : undefined,
	}),
	loaderDeps: ({ search: { vehiculo } }) => ({ vehiculo }),
	loader: async ({ context, deps }) => {
		const { workshopID } = selectedWorkspace(context.me);
		const { queryClient } = context;
		const vehicles = warm(
			unlessFailed(
				queryClient.ensureQueryData(
					vehiclesPageQuery(workshopID, "", [], 0, {}, VEHICLE_PICKER_LIMIT),
				),
			),
		);
		if (deps.vehiculo)
			await unlessFailed(
				queryClient.ensureQueryData(vehicleQuery(workshopID, deps.vehiculo)),
			);
		await vehicles;
	},
	component: NewOrderPage,
});

const reasons = [
	"Cambio de aceite y filtro",
	"Revisión de frenos",
	"Mantenimiento preventivo",
	"Ruido en suspensión",
	"Revisión de batería",
	"Diagnóstico general",
];

const receptionSchema = z.object({
	branch: z.string().min(1, "Elegí una sucursal"),
	reason: requiredText("Ingresá el motivo de ingreso"),
	km: kmField(),
	notes: optionalText,
});

type Vehicle = components["schemas"]["Vehicle"];
type BranchOption = { branch_id: string; branch_name: string };

function VehiclePickerCard({
	chosen,
	search,
	onSearchChange,
	matches,
	isLoading,
	error,
	onSelect,
	onClear,
	onCreateClick,
}: {
	chosen?: Vehicle;
	search: string;
	onSearchChange: (value: string) => void;
	matches: Vehicle[];
	isLoading: boolean;
	error: Error | null;
	onSelect: (vehicle: Vehicle) => void;
	onClear: () => void;
	onCreateClick: () => void;
}) {
	return (
		<SectionCard
			title={
				<StepTitle n={1} done={!!chosen}>
					Vehículo
				</StepTitle>
			}
			actions={
				!chosen && (
					<Button
						type="button"
						variant="ghost"
						size="sm"
						onClick={onCreateClick}
					>
						<Plus className="size-4" />
						Registrar vehículo
					</Button>
				)
			}
		>
			{chosen ? (
				<div className="flex items-center gap-3 rounded-md border border-seal/30 bg-seal-soft/50 p-3">
					<Plate value={chosen.plate} />
					<div className="min-w-0 flex-1">
						<p className="truncate text-[13.5px] font-semibold">
							{chosen.make} {chosen.model} {chosen.year ?? ""}
						</p>
						<p className="truncate text-xs text-ink-3">
							{chosen.customer?.full_name || "Sin cliente"} · último km{" "}
							{formatKm(chosen.last_odometer_km)}
						</p>
					</div>
					<Button type="button" variant="ghost" size="sm" onClick={onClear}>
						Cambiar
					</Button>
				</div>
			) : (
				<div className="space-y-3">
					<SearchInput
						containerClassName=""
						autoFocus
						aria-label="Buscar vehículo"
						placeholder="Buscar por placa, marca o cliente"
						value={search}
						onChange={(e) => onSearchChange(e.target.value)}
					/>
					{error ? (
						<FormError error={error} />
					) : isLoading ? (
						<Skeleton className="h-24" />
					) : matches.length ? (
						<ul className="grid gap-2 sm:grid-cols-2">
							{matches.map((v) => (
								<li key={v.id}>
									<button
										type="button"
										onClick={() => onSelect(v)}
										className="pressable flex w-full items-center gap-3 rounded-md border bg-background/50 p-2.5 text-left hover:border-seal/40 hover:bg-seal-soft/40"
									>
										<Plate value={v.plate} />
										<span className="min-w-0 flex-1">
											<span className="block truncate text-[13px] font-medium">
												{v.make} {v.model}
											</span>
											<span className="block truncate text-xs text-ink-3">
												{v.customer?.full_name || "Sin cliente"}
											</span>
										</span>
									</button>
								</li>
							))}
						</ul>
					) : (
						<div className="rounded-md border border-dashed p-5 text-center text-sm text-ink-3">
							No encontramos ese vehículo.{" "}
							<button
								type="button"
								className="font-semibold text-seal hover:underline"
								onClick={onCreateClick}
							>
								Registrarlo ahora
							</button>
						</div>
					)}
				</div>
			)}
		</SectionCard>
	);
}

function ReceptionFormCard({
	reason,
	onPickReason,
	lastKm,
	kmBelow,
	branches,
}: {
	reason: string;
	onPickReason: (value: string) => void;
	lastKm?: number | null;
	kmBelow: boolean;
	branches: BranchOption[];
}) {
	return (
		<SectionCard
			title={
				<StepTitle n={2} done={!!reason}>
					Recepción
				</StepTitle>
			}
		>
			<div className="grid gap-5">
				<div className="grid gap-2">
					<TextField
						name="reason"
						label="Motivo de ingreso"
						required
						placeholder="¿Qué reporta el cliente?"
					/>
					<div className="flex flex-wrap gap-1.5">
						{reasons.map((r) => (
							<button
								key={r}
								type="button"
								onClick={() => onPickReason(r)}
								className={cn(
									"rounded-full border px-2.5 py-1 text-xs text-ink-2 hover:border-seal/40 hover:text-seal",
									reason === r && "border-seal bg-seal-soft text-seal",
								)}
							>
								{r}
							</button>
						))}
					</div>
				</div>
				<div className="grid gap-5 sm:grid-cols-2">
					<NumberField
						name="km"
						label="Kilometraje actual"
						suffix="km"
						optional
						min="0"
						placeholder={lastKm != null ? String(lastKm) : "Ej. 85000"}
						description={
							lastKm != null ? (
								<span className={kmBelow ? "font-medium text-warn" : undefined}>
									{kmBelow
										? `Es menor que la última lectura (${formatKm(lastKm)}).`
										: `Última lectura: ${formatKm(lastKm)}`}
								</span>
							) : undefined
						}
					/>
					<SelectField
						name="branch"
						label="Sucursal"
						required
						options={branches.map((b) => ({
							value: b.branch_id,
							label: b.branch_name,
						}))}
					/>
				</div>
				<TextareaField
					name="notes"
					label={
						<span className="inline-flex items-center gap-1.5">
							<Lock className="size-3.5 text-ink-3" aria-hidden="true" />
							Notas internas
						</span>
					}
					optional
					placeholder="Ej. El cliente pide que lo llamen antes de cambiar piezas"
					description="Solo las ve tu taller. Nunca se muestran al propietario ni a otros talleres."
				/>
				<RootError />
			</div>
		</SectionCard>
	);
}

function OrderSummaryAside({
	chosen,
	reason,
	km,
	branchName,
	isPending,
}: {
	chosen?: Vehicle;
	reason: string;
	km: string;
	branchName?: string;
	isPending: boolean;
}) {
	return (
		<aside className="lg:sticky lg:top-6">
			<SectionCard title="Resumen">
				<DetailList
					items={[
						{
							label: "Vehículo",
							value: chosen && <Plate value={chosen.plate} />,
							empty: "Sin elegir",
						},
						{ label: "Motivo", value: reason },
						{
							label: "Kilometraje",
							value: km && formatKm(km),
							mono: true,
						},
						{
							label: "Sucursal",
							value: branchName,
						},
					]}
				/>
				<Button
					type="submit"
					form="new-order"
					className="mt-5 w-full"
					loading={isPending}
					disabled={!chosen || !reason || isPending}
				>
					{isPending ? "Registrando…" : "Registrar orden"}
				</Button>
				<p className="mt-2 text-center text-[11.5px] text-ink-3">
					La orden queda en estado Recibido.
				</p>
			</SectionCard>
		</aside>
	);
}

function MobileSubmitBar({
	chosen,
	reason,
	isPending,
}: {
	chosen?: Vehicle;
	reason: string;
	isPending: boolean;
}) {
	return (
		<div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom,0px))] z-20 border-t bg-card/95 px-4 py-2.5 backdrop-blur lg:hidden print:hidden">
			<div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
				<div className="min-w-0">
					<p className="truncate text-xs font-medium">
						{chosen
							? `${chosen.plate || "Sin placa"} · ${chosen.make} ${chosen.model}`
							: "Elegí un vehículo"}
					</p>
					<p className="truncate text-[11px] text-ink-3">
						{reason || "Ingresá el motivo"}
					</p>
				</div>
				<Button
					type="submit"
					form="new-order"
					size="sm"
					className="shrink-0"
					loading={isPending}
					disabled={!chosen || !reason || isPending}
				>
					{isPending ? "Registrando…" : "Registrar orden"}
				</Button>
			</div>
		</div>
	);
}

function NewOrderPage() {
	const workshopID = useWorkshopId();
	const { vehiculo } = Route.useSearch();
	const { me } = useTallerContext();
	const branches = me.memberships.filter((m) => m.workshop_id === workshopID);
	const activeBranch = useActiveBranch().id;
	const navigate = useNavigate();

	const [search, setSearch] = useState("");
	const debouncedSearch = useDebouncedValue(search, 220);
	const [vehicle, setVehicle] = useState(vehiculo ?? "");
	const [picked, setPicked] = useState<Vehicle | undefined>(undefined);
	const [creating, setCreating] = useState(false);
	const [intakeDraft, setIntakeDraft] = useState<IntakeDraftState>(() =>
		emptyIntakeDraft(),
	);
	const [savingIntake, setSavingIntake] = useState(false);
	const form = useForm({
		mode: "onChange",
		resolver: zodResolver(receptionSchema),
		defaultValues: {
			branch: activeBranch || (branches[0]?.branch_id ?? ""),
			reason: "",
			km: "",
			notes: "",
		},
	});
	const { branch: branchID, reason, km } = form.watch();
	const q = debouncedSearch.trim().toLowerCase().replace(/[\s-]/g, "");
	const { data, isLoading, error } = useQuery({
		...vehiclesPageQuery(workshopID, q, [], 0, {}, VEHICLE_PICKER_LIMIT),
		enabled: !!workshopID && !vehicle,
	});
	const selectedVehicleQuery = useQuery({
		...vehicleQuery(workshopID, vehicle),
		enabled: !!workshopID && !!vehicle && picked?.id !== vehicle,
	});
	const create = useWorkshopMutation(
		workshopID,
		createOrderAction(workshopID),
		{
			inlineErrors: true,
			apply: (qc, _variables, created) =>
				qc.setQueryData(orderQuery(workshopID, created.id).queryKey, {
					...created,
					jobs: [],
				}),
		},
	);
	const matches = data?.items ?? [];
	const chosen =
		picked?.id === vehicle
			? picked
			: (matches.find((v) => v.id === vehicle) ?? selectedVehicleQuery.data);
	const lastKm = chosen?.last_odometer_km;
	const kmBelow = km !== "" && lastKm != null && Number(km) < lastKm;
	const branchName = branches.find(
		(b) => b.branch_id === branchID,
	)?.branch_name;

	const submit = form.handleSubmit(async (values) => {
		if (!chosen) {
			form.setError("root", { message: "Elegí un vehículo del taller" });
			return;
		}
		try {
			const order = await create.mutateAsync({
				vehicle_id: vehicle,
				branch_id: values.branch,
				reason: values.reason,
				odometer_km: values.km ? Number(values.km) : null,
				internal_notes: values.notes || null,
			});
			const intakePayloadDraft: IntakeDraftState = {
				...intakeDraft,
				odometerKm: values.km || intakeDraft.odometerKm,
			};
			if (hasIntakeDraftData(intakeDraft)) {
				setSavingIntake(true);
				try {
					await intakeActions(workshopID, order.id).create(
						toIntakeInput(intakePayloadDraft),
					);
				} catch {
					toast.error(
						"La orden se creó, pero no pudimos guardar el acta de recepción. Podés registrarla desde la orden.",
					);
				} finally {
					setSavingIntake(false);
				}
			}
			await navigate({
				to: "/taller/ordenes/$orderId",
				params: { orderId: order.id },
			});
		} catch (submitError) {
			applyFormError(form, submitError);
		}
	});

	return (
		<PageBody>
			<PageHeader
				back={<BackLink to="/taller/ordenes">Órdenes</BackLink>}
				title="Nueva orden"
				description="Elegí el vehículo y escribí el motivo de ingreso. Trabajos, piezas y cotización se agregan después, desde la orden."
			/>

			<div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
				<div className="min-w-0 space-y-6">
					<RequiredLegend />
					<VehiclePickerCard
						chosen={chosen}
						search={search}
						onSearchChange={setSearch}
						matches={matches}
						isLoading={isLoading}
						error={error}
						onSelect={(v) => {
							setVehicle(v.id);
							setPicked(v);
						}}
						onClear={() => {
							setVehicle("");
							setPicked(undefined);
						}}
						onCreateClick={() => setCreating(true)}
					/>

					<Form {...form}>
						<form id="new-order" onSubmit={submit} noValidate>
							<ReceptionFormCard
								reason={reason}
								onPickReason={(r) =>
									form.setValue("reason", r, { shouldValidate: true })
								}
								lastKm={lastKm}
								kmBelow={kmBelow}
								branches={branches}
							/>
						</form>
					</Form>

					<SectionCard
						title={
							<StepTitle n={3} done={hasIntakeDraftData(intakeDraft)}>
								Recepción express y tablero (opcional)
							</StepTitle>
						}
						description="Escaneá el tablero con IA para llenar el kilometraje y dejar constancia fechada de combustible, testigos y estado exterior."
					>
						<OrderIntakeEditor
							workshopID={workshopID}
							value={intakeDraft}
							onChange={setIntakeDraft}
							showOdometerInput={false}
							disabled={create.isPending || savingIntake}
							onDashboardOdometerDetected={(detectedKm) =>
								form.setValue("km", String(detectedKm), {
									shouldValidate: true,
								})
							}
						/>
					</SectionCard>
				</div>

				<FormDialog
					open={creating}
					onOpenChange={setCreating}
					title="Registrar vehículo"
					description="Queda como provisional hasta que el propietario acepte la invitación. Cliente, marca y modelo son obligatorios."
				>
					<VehicleForm
						workshopID={workshopID}
						onCancel={() => setCreating(false)}
						onCreated={(created) => {
							setVehicle(created.id);
							setPicked(undefined);
							setCreating(false);
							setSearch("");
						}}
					/>
				</FormDialog>

				<OrderSummaryAside
					chosen={chosen}
					reason={reason}
					km={km}
					branchName={branchName}
					isPending={create.isPending || savingIntake}
				/>
			</div>

			<MobileSubmitBar
				chosen={chosen}
				reason={reason}
				isPending={create.isPending || savingIntake}
			/>
		</PageBody>
	);
}
