import { zodResolver } from "@hookform/resolvers/zod";
import type { components } from "@kilora/contracts";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
	Car,
	ChevronRight,
	Gauge,
	History,
	type LucideIcon,
	Plus,
	Store,
	Wrench,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import {
	applyFormError,
	FormActions,
	RequiredLegend,
	RootError,
	SelectField,
	SubmitButton,
	TextField,
} from "@/components/kilora/form-fields";
import {
	optionalYearField,
	plateField,
	vehicleText,
} from "@/components/kilora/form-schemas";
import {
	VehicleMakeField,
	VehicleModelField,
	VehicleYearField,
} from "@/components/kilora/vehicle-fields";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Form } from "@/components/ui/form";
import { SearchInput } from "@/components/ui/search-input";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { bodyTypeLabels } from "@/lib/domain";
import { day, km, plural } from "@/lib/format";
import {
	ownerActions,
	ownerVehiclesQuery,
	useOwnerMutation,
} from "@/lib/owner";
import { cn } from "@/lib/utils";
import { OWNER_ADD_VEHICLE_EVENT, Route as OwnerRoute } from "../mis-vehiculos";

const isFinePointer = () =>
	typeof window !== "undefined" && window.matchMedia("(pointer: fine)").matches;

const bodyTypeOptions = Object.entries(bodyTypeLabels).map(
	([value, label]) => ({ value, label }),
);

type OwnerVehicle = components["schemas"]["OwnerVehicle"];

export const Route = createFileRoute("/mis-vehiculos/")({
	loader: ({ context }) =>
		context.queryClient.ensureQueryData(ownerVehiclesQuery()),
	component: Page,
});

function Page() {
	const { me } = OwnerRoute.useRouteContext();
	const initial = Route.useLoaderData();
	const { data, error, isFetching, isPending } = useQuery({
		...ownerVehiclesQuery(),
		initialData: initial,
	});
	const vehicles = data ?? [];
	const pending = data == null && (isPending || isFetching);
	const [open, setOpen] = useState(false);
	const [query, setQuery] = useState("");
	const create = useOwnerMutation(ownerActions.create, {
		invalidateKeys: [["owner", "vehicles"]],
	});
	const navigate = useNavigate();
	useEffect(() => {
		const onAddVehicle = () => setOpen(true);
		window.addEventListener(OWNER_ADD_VEHICLE_EVENT, onAddVehicle);
		return () =>
			window.removeEventListener(OWNER_ADD_VEHICLE_EVENT, onAddVehicle);
	}, []);
	const form = useForm({
		mode: "onChange",
		resolver: zodResolver(
			z.object({
				make: vehicleText,
				model: vehicleText,
				year: optionalYearField(),
				plate: plateField,
				bodyType: z.string(),
			}),
		),
		defaultValues: { make: "", model: "", year: "", plate: "", bodyType: "" },
	});
	const onDialogChange = (next: boolean) => {
		setOpen(next);
		if (!next) form.reset();
	};
	const submit = form.handleSubmit(async (values) => {
		form.clearErrors("root");
		try {
			const vehicle = await create.mutateAsync({
				plate: values.plate.toUpperCase(),
				make: values.make,
				model: values.model,
				...(values.year ? { year: Number(values.year) } : {}),
				...(values.bodyType
					? { body_type: values.bodyType as keyof typeof bodyTypeLabels }
					: {}),
			});
			toast.success("Vehículo guardado");
			onDialogChange(false);
			if (vehicle.id)
				await navigate({
					to: "/mis-vehiculos/$vehicleId",
					params: { vehicleId: vehicle.id },
				});
		} catch (error) {
			applyFormError(form, error, { toast: true });
		}
	});

	const filtered = useMemo(() => {
		const term = query.trim().toLowerCase();
		if (!term) return vehicles;
		return vehicles.filter((v) =>
			`${v.make} ${v.model} ${v.year ?? ""} ${v.plate ?? ""}`
				.toLowerCase()
				.includes(term),
		);
	}, [vehicles, query]);

	return (
		<main className="mx-auto max-w-7xl space-y-6 px-4 py-5 pb-[calc(8.5rem+env(safe-area-inset-bottom,0px))] sm:space-y-8 sm:px-6 sm:py-8 md:pb-12 lg:px-8">
			<div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
				<div className="flex items-end justify-between gap-3">
					<div className="min-w-0 space-y-1 sm:space-y-2">
						<p className="font-mono text-[11px] tracking-[0.14em] text-ink-3 uppercase">
							Tu historial, siempre a mano
						</p>
						<div className="flex flex-wrap items-center gap-2">
							<h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
								Mis vehículos
							</h1>
							{pending ? (
								<Skeleton className="h-5 w-20 rounded-full" />
							) : (
								<Badge variant="secondary">
									{plural(vehicles.length, "vehículo", "vehículos")}
								</Badge>
							)}
						</div>
					</div>
					<Button
						type="button"
						className="h-10 shrink-0 touch-manipulation md:hidden"
						onClick={() => onDialogChange(true)}
					>
						<Plus />
						<span className="sm:hidden">Nuevo</span>
						<span className="hidden sm:inline">Registrar vehículo</span>
					</Button>
				</div>
				<div className="flex items-center gap-2">
					{!pending && vehicles.length >= 3 && (
						<SearchInput
							type="search"
							value={query}
							onChange={(event) => setQuery(event.target.value)}
							aria-label="Filtrar mis vehículos"
							placeholder="Buscar por placa o modelo…"
							containerClassName="w-full md:w-64"
						/>
					)}
					<Button
						type="button"
						className="hidden h-10 shrink-0 touch-manipulation md:inline-flex"
						onClick={() => onDialogChange(true)}
					>
						<Plus />
						Registrar vehículo
					</Button>
				</div>
			</div>

			<Dialog open={open} onOpenChange={onDialogChange}>
				<DialogContent className="max-h-[min(40rem,calc(100dvh-2rem))] overflow-y-auto sm:max-w-xl">
					<DialogHeader className="pr-8">
						<DialogTitle className="font-display text-xl">
							Registrar vehículo
						</DialogTitle>
						<DialogDescription>
							Guardá los datos básicos; podés completar el resto después.
						</DialogDescription>
					</DialogHeader>
					<Form {...form}>
						<form
							onSubmit={submit}
							className="grid gap-5 sm:grid-cols-2"
							noValidate
						>
							<RequiredLegend className="sm:col-span-2" />
							<VehicleMakeField
								bodyTypeFieldName="bodyType"
								autoFocus={isFinePointer()}
								required
							/>
							<VehicleModelField bodyTypeFieldName="bodyType" required />
							<VehicleYearField optional />
							<TextField
								name="plate"
								label="Placa"
								optional
								uppercase
								placeholder="P123456"
							/>
							<SelectField
								name="bodyType"
								label="Tipo de vehículo"
								options={bodyTypeOptions}
								placeholder="Elegí el tipo"
								optional
								className="sm:col-span-2"
							/>
							<RootError />
							<DialogFooter className="sm:col-span-2">
								<FormActions className="w-full">
									<Button
										type="button"
										variant="outline"
										className="w-full sm:w-auto"
										onClick={() => onDialogChange(false)}
									>
										Cancelar
									</Button>
									<SubmitButton pending={create.isPending}>
										Guardar
									</SubmitButton>
								</FormActions>
							</DialogFooter>
						</form>
					</Form>
				</DialogContent>
			</Dialog>

			{error && (
				<Alert variant="destructive">
					<AlertDescription>{error.message}</AlertDescription>
				</Alert>
			)}

			{pending && <VehicleSkeletons />}

			{!pending && !error && vehicles.length === 0 && (
				<Card className="items-center gap-6 border-dashed px-6 py-16 text-center shadow-none sm:px-10 sm:py-20">
					<div className="grid size-16 place-items-center rounded-full bg-seal-soft text-seal dark:bg-accent dark:text-accent-foreground">
						<Car className="size-7" aria-hidden />
					</div>
					<div className="max-w-md space-y-2">
						<h2 className="font-display text-2xl font-bold">
							Todavía no tenés vehículos
						</h2>
						<p className="text-sm leading-relaxed text-ink-3">
							Agregá tu carro y guardá su primer servicio con una foto del
							recibo o con tus palabras. Tu taller no necesita usar Kilora.
						</p>
					</div>
					<Button type="button" onClick={() => onDialogChange(true)}>
						Registrar mi primer vehículo
					</Button>
				</Card>
			)}

			{!pending && vehicles.length > 0 && filtered.length === 0 && (
				<Card className="items-center gap-3 border-dashed px-6 py-12 text-center shadow-none">
					<p className="font-medium">
						No encontramos vehículos que coincidan con “{query.trim()}”
					</p>
					<Button
						type="button"
						variant="outline"
						size="sm"
						onClick={() => setQuery("")}
					>
						Ver todos los vehículos
					</Button>
				</Card>
			)}

			{!pending && filtered.length > 0 && (
				<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
					{filtered.map((vehicle) => (
						<VehicleCard key={vehicle.id} vehicle={vehicle} />
					))}
				</div>
			)}

			{me.memberships.length === 0 && (
				<section className="flex flex-col gap-4 rounded-xl border bg-card p-5 sm:flex-row sm:items-center">
					<div className="flex min-w-0 flex-1 items-start gap-4">
						<div className="grid size-11 shrink-0 place-items-center rounded-full bg-seal-soft text-seal dark:bg-accent dark:text-accent-foreground">
							<Store className="size-5" aria-hidden />
						</div>
						<div className="min-w-0">
							<p className="font-display text-base font-semibold">
								¿Tenés un taller?
							</p>
							<p className="mt-1 text-sm leading-relaxed text-ink-3">
								Registrá tus órdenes y compartí el historial con tus clientes.
							</p>
						</div>
					</div>
					<Button
						variant="outline"
						className="w-full shrink-0 sm:w-auto"
						asChild
					>
						<Link to="/onboarding">Registrar mi taller →</Link>
					</Button>
				</section>
			)}
		</main>
	);
}

function VehicleCard({ vehicle }: { vehicle: OwnerVehicle }) {
	const service = serviceSummary(vehicle.last_service);
	const serviceDate = vehicle.last_service?.performed_on
		? day(vehicle.last_service.performed_on)
		: null;
	return (
		<Link
			to="/mis-vehiculos/$vehicleId"
			params={{ vehicleId: vehicle.id || "" }}
			className="group block h-full rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
		>
			<Card className="h-full gap-0 p-4 shadow-none transition-[border-color,box-shadow] duration-200 ease-out motion-reduce:transition-none group-hover:border-seal group-hover:shadow-sm group-focus-visible:border-seal group-focus-visible:shadow-sm dark:group-hover:border-primary dark:group-focus-visible:border-primary sm:p-5">
				<div className="flex items-center justify-between gap-3">
					<div className="flex min-w-0 items-center gap-2">
						<span
							className={cn(
								"inline-flex max-w-full items-center truncate rounded-md border px-2.5 py-0.5 font-mono text-xs tracking-[0.14em]",
								vehicle.plate
									? "border-foreground/15 bg-secondary font-medium text-foreground uppercase"
									: "border-dashed text-ink-3",
							)}
						>
							{vehicle.plate || "Sin placa"}
						</span>
						{vehicle.year ? (
							<span className="font-mono text-xs font-medium text-ink-3 tabular-nums">
								{vehicle.year}
							</span>
						) : null}
					</div>
					<ChevronRight
						aria-hidden
						className="size-4 shrink-0 text-ink-3 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-seal dark:group-hover:text-primary"
					/>
				</div>
				<h2 className="mt-3 font-display text-lg leading-tight font-bold sm:text-xl">
					{vehicle.make} {vehicle.model}
				</h2>
				<div className="mt-3 flex-1 rounded-lg bg-muted/60 px-3 py-2.5">
					<p className="flex items-center justify-between gap-2 text-[11px] font-medium text-ink-3">
						<span className="flex items-center gap-1.5">
							<Wrench className="size-3 shrink-0" aria-hidden="true" />
							<span>Último servicio</span>
						</span>
						{serviceDate && (
							<span className="shrink-0 font-mono text-[10.5px] tabular-nums">
								{serviceDate}
							</span>
						)}
					</p>
					<p
						className="mt-1 line-clamp-2 text-sm leading-snug font-medium text-foreground"
						title={service}
					>
						{service}
					</p>
				</div>
				<Separator className="my-3.5" />
				<div className="grid grid-cols-2 gap-3">
					<Stat
						icon={Gauge}
						label="Kilometraje"
						value={km(vehicle.last_odometer_km)}
					/>
					<Stat
						icon={History}
						label="Historial"
						value={plural(vehicle.history_count ?? 0, "registro", "registros")}
					/>
				</div>
			</Card>
		</Link>
	);
}

function Stat({
	icon: Icon,
	label,
	value,
}: {
	icon: LucideIcon;
	label: string;
	value: string;
}) {
	return (
		<div className="min-w-0">
			<p className="flex items-center gap-1 text-[11px] text-ink-3">
				<Icon className="size-3.5 shrink-0" aria-hidden="true" />
				<span>{label}</span>
			</p>
			<p
				className="mt-1 truncate text-sm leading-snug font-medium tabular-nums"
				title={value}
			>
				{value}
			</p>
		</div>
	);
}

function serviceSummary(
	service: components["schemas"]["LastService"] | null | undefined,
) {
	if (!service) return "Sin servicios";
	return service.summary || day(service.performed_on) || "Registrado";
}

function VehicleSkeletons() {
	return (
		<section aria-busy="true">
			<h2 className="sr-only">Cargando vehículos</h2>
			<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
				{["a", "b", "c"].map((key) => (
					<Card key={key} className="gap-4 p-5 shadow-none">
						<Skeleton className="h-6 w-28" />
						<Skeleton className="h-6 w-40" />
						<Skeleton className="h-14 w-full rounded-lg" />
						<Skeleton className="h-px w-full" />
						<div className="grid grid-cols-2 gap-3">
							<Skeleton className="h-10" />
							<Skeleton className="h-10" />
						</div>
					</Card>
				))}
			</div>
		</section>
	);
}
