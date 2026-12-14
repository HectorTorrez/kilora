import type { components } from "@kilora/contracts";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
	ArrowRight,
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
import { toast } from "sonner";
import { ListPagination } from "@/components/kilora/list-pagination";
import { OwnerVehicleDialog } from "@/components/kilora/owner-vehicle-dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SearchInput } from "@/components/ui/search-input";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { day, km, plural } from "@/lib/format";
import {
	ownerActions,
	ownerVehiclesQuery,
	useOwnerMutation,
} from "@/lib/owner";
import { useListPage } from "@/lib/pagination";
import { queryKeys } from "@/lib/query-keys";
import { warm } from "@/lib/route-data";
import { useDialogSession } from "@/lib/use-dialog-session";
import { cn } from "@/lib/utils";
import { OWNER_ADD_VEHICLE_EVENT, Route as OwnerRoute } from "../mis-vehiculos";

type OwnerVehicle = components["schemas"]["OwnerVehicle"];
const VEHICLES_PAGE_SIZE = 24;

export const Route = createFileRoute("/mis-vehiculos/")({
	loader: ({ context }) =>
		warm(
			context.queryClient
				.ensureQueryData(ownerVehiclesQuery())
				.catch(() => undefined),
		),
	component: Page,
});

function filterOwnerVehicles(list: OwnerVehicle[], query: string) {
	const term = query.trim().toLowerCase();
	if (!term) return list;
	return list.filter((v) =>
		`${v.make} ${v.model} ${v.year ?? ""} ${v.plate ?? ""}`
			.toLowerCase()
			.includes(term),
	);
}

function VehiclesHeader({
	pending,
	hasError,
	showEmpty,
	count,
	query,
	onQueryChange,
	onOpenNew,
}: {
	pending: boolean;
	hasError: boolean;
	showEmpty: boolean;
	count: number;
	query: string;
	onQueryChange: (value: string) => void;
	onOpenNew: () => void;
}) {
	return (
		<div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
			<div className="flex items-center justify-between gap-3">
				<div className="min-w-0 space-y-1 sm:space-y-1.5">
					<p className="hidden font-mono text-[11px] tracking-[0.14em] text-ink-3 uppercase sm:block">
						Tu historial, siempre a mano
					</p>
					<div className="flex flex-wrap items-center gap-2">
						<h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
							Mis vehículos
						</h1>
						{pending ? (
							<Skeleton className="h-5 w-20 rounded-full" />
						) : hasError ? null : (
							<Badge
								variant="outline"
								className="bg-card text-ink-2 tabular-nums"
							>
								{plural(count, "vehículo", "vehículos")}
							</Badge>
						)}
					</div>
				</div>
				{!showEmpty && (
					<Button
						type="button"
						className="h-10 shrink-0 touch-manipulation md:hidden"
						onClick={onOpenNew}
					>
						<Plus />
						<span className="sm:hidden">Nuevo</span>
						<span className="hidden sm:inline">Registrar vehículo</span>
					</Button>
				)}
			</div>
			<div className="flex items-center gap-2">
				{!pending && count >= 3 && (
					<SearchInput
						type="search"
						value={query}
						onChange={(event) => onQueryChange(event.target.value)}
						aria-label="Filtrar mis vehículos"
						placeholder="Buscar por placa o modelo…"
						containerClassName="w-full md:w-64"
					/>
				)}
				{!showEmpty && (
					<Button
						type="button"
						className="hidden h-10 shrink-0 touch-manipulation md:inline-flex"
						onClick={onOpenNew}
					>
						<Plus />
						Registrar vehículo
					</Button>
				)}
			</div>
		</div>
	);
}

function VehiclesErrorAlert({
	message,
	isFetching,
	onRetry,
}: {
	message: string;
	isFetching: boolean;
	onRetry: () => void;
}) {
	return (
		<Alert variant="destructive">
			<AlertDescription className="flex flex-wrap items-center justify-between gap-2">
				<span>{message}</span>
				<Button
					type="button"
					variant="link"
					size="sm"
					loading={isFetching}
					className="h-auto p-0 text-destructive underline"
					onClick={onRetry}
				>
					Reintentar
				</Button>
			</AlertDescription>
		</Alert>
	);
}

function EmptyVehiclesCard({ onOpenNew }: { onOpenNew: () => void }) {
	return (
		<Card className="items-center gap-6 border-dashed px-6 py-16 text-center shadow-none sm:px-10 sm:py-20">
			<div className="grid size-16 place-items-center rounded-full bg-seal-soft text-seal dark:bg-accent dark:text-accent-foreground">
				<Car className="size-7" aria-hidden />
			</div>
			<div className="max-w-md space-y-2">
				<h2 className="font-display text-2xl font-bold">
					Todavía no tenés vehículos
				</h2>
				<p className="text-sm leading-relaxed text-ink-3">
					Agregá tu carro y guardá su primer servicio con una foto del recibo o
					con tus palabras. Tu taller no necesita usar Kilora.
				</p>
			</div>
			<Button type="button" onClick={onOpenNew}>
				Registrar mi primer vehículo
			</Button>
		</Card>
	);
}

function NoMatchingVehiclesCard({
	query,
	onClear,
}: {
	query: string;
	onClear: () => void;
}) {
	return (
		<Card className="items-center gap-3 border-dashed px-6 py-12 text-center shadow-none">
			<p className="font-medium wrap-anywhere">
				No encontramos vehículos que coincidan con “{query.trim()}”
			</p>
			<Button type="button" variant="outline" size="sm" onClick={onClear}>
				Ver todos los vehículos
			</Button>
		</Card>
	);
}

function WorkshopOwnerBanner() {
	return (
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
			<Button variant="outline" className="w-full shrink-0 sm:w-auto" asChild>
				<Link to="/onboarding">
					Registrar mi taller
					<ArrowRight className="size-4" aria-hidden="true" />
				</Link>
			</Button>
		</section>
	);
}

function VehiclesContent({
	pending,
	showEmpty,
	vehiclesCount,
	filtered,
	visibleVehicles,
	query,
	page,
	onPageChange,
	onClearQuery,
	onOpenNew,
}: {
	pending: boolean;
	showEmpty: boolean;
	vehiclesCount: number;
	filtered: OwnerVehicle[];
	visibleVehicles: OwnerVehicle[];
	query: string;
	page: number;
	onPageChange: (page: number) => void;
	onClearQuery: () => void;
	onOpenNew: () => void;
}) {
	if (pending) return <VehicleSkeletons />;
	if (showEmpty) return <EmptyVehiclesCard onOpenNew={onOpenNew} />;
	if (vehiclesCount > 0 && filtered.length === 0) {
		return <NoMatchingVehiclesCard query={query} onClear={onClearQuery} />;
	}
	if (filtered.length === 0) return null;
	return (
		<>
			<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
				{visibleVehicles.map((vehicle) => (
					<VehicleCard key={vehicle.id} vehicle={vehicle} />
				))}
			</div>
			{filtered.length > VEHICLES_PAGE_SIZE && (
				<ListPagination
					page={page}
					total={filtered.length}
					pageSize={VEHICLES_PAGE_SIZE}
					onPageChange={onPageChange}
					className="rounded-xl border bg-card px-4"
				/>
			)}
		</>
	);
}

function Page() {
	const { me } = OwnerRoute.useRouteContext();
	const { data, error, isFetching, isPending, refetch } = useQuery(
		ownerVehiclesQuery(),
	);
	const vehicles = data ?? [];
	const pending = data == null && (isPending || isFetching);
	const showEmpty = !pending && !error && vehicles.length === 0;
	const [open, setOpen] = useState(false);
	const vehicleDialog = useDialogSession(open);
	const [query, setQuery] = useState("");
	const create = useOwnerMutation(ownerActions.create, {
		invalidateKeys: [queryKeys.owner.vehicles()],
		background: true,
	});
	const navigate = useNavigate();
	useEffect(() => {
		const onAddVehicle = () => setOpen(true);
		window.addEventListener(OWNER_ADD_VEHICLE_EVENT, onAddVehicle);
		return () =>
			window.removeEventListener(OWNER_ADD_VEHICLE_EVENT, onAddVehicle);
	}, []);
	const save = async (body: components["schemas"]["OwnerVehicleInput"]) => {
		const vehicle = await create.mutateAsync(body);
		toast.success("Vehículo guardado");
		setOpen(false);
		if (vehicle.id)
			await navigate({
				to: "/mis-vehiculos/$vehicleId",
				params: { vehicleId: vehicle.id },
			});
	};

	const filtered = useMemo(
		() => filterOwnerVehicles(data ?? [], query),
		[data, query],
	);
	const { page, setPage } = useListPage(query.trim().toLowerCase());
	const visibleVehicles = filtered.slice(
		(page - 1) * VEHICLES_PAGE_SIZE,
		page * VEHICLES_PAGE_SIZE,
	);

	return (
		<main className="mx-auto max-w-7xl space-y-6 px-4 py-5 pb-[calc(8.5rem+env(safe-area-inset-bottom,0px))] sm:space-y-8 sm:px-6 sm:py-8 md:pb-12 lg:px-8">
			<VehiclesHeader
				pending={pending}
				hasError={Boolean(error)}
				showEmpty={showEmpty}
				count={vehicles.length}
				query={query}
				onQueryChange={setQuery}
				onOpenNew={() => setOpen(true)}
			/>

			{vehicleDialog.value && (
				<OwnerVehicleDialog
					key={vehicleDialog.key}
					open={open}
					onOpenChange={setOpen}
					title="Registrar vehículo"
					description="Guardá los datos básicos; podés completar el resto después."
					submitLabel="Guardar"
					pending={create.isPending}
					onSave={save}
				/>
			)}

			{error && (
				<VehiclesErrorAlert
					message={error.message}
					isFetching={isFetching}
					onRetry={() => void refetch()}
				/>
			)}

			<VehiclesContent
				pending={pending}
				showEmpty={showEmpty}
				vehiclesCount={vehicles.length}
				filtered={filtered}
				visibleVehicles={visibleVehicles}
				query={query}
				page={page}
				onPageChange={setPage}
				onClearQuery={() => setQuery("")}
				onOpenNew={() => setOpen(true)}
			/>

			{me.memberships.length === 0 && <WorkshopOwnerBanner />}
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
							title={vehicle.plate || "Sin placa"}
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
							<span className="shrink-0 font-mono text-xs font-medium text-ink-3 tabular-nums">
								{vehicle.year}
							</span>
						) : null}
					</div>
					<ChevronRight
						aria-hidden
						className="size-4 shrink-0 text-ink-3 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-seal dark:group-hover:text-primary"
					/>
				</div>
				<h2 className="mt-3 font-display text-lg leading-tight font-bold wrap-anywhere sm:text-xl">
					{vehicle.make} {vehicle.model}
				</h2>
				{vehicle.last_service ? (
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
							className="mt-1 line-clamp-2 text-sm leading-snug font-medium text-foreground wrap-anywhere"
							title={service}
						>
							{service}
						</p>
					</div>
				) : (
					<div className="mt-3 flex flex-1 items-center gap-2.5 rounded-lg border border-dashed border-seal/30 bg-seal-soft/40 px-3 py-2.5 text-seal dark:border-primary/30 dark:bg-accent/40 dark:text-primary">
						<Plus className="size-4 shrink-0" aria-hidden="true" />
						<p className="text-sm leading-snug font-medium">
							Agregá su primer servicio
						</p>
					</div>
				)}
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
				className="mt-1 text-sm leading-snug font-medium tabular-nums"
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
