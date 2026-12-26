import type { components } from "@kilora/contracts";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ChevronRight, Plus } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { ListPagination } from "@/components/kilora/list-pagination";
import { OwnerVehicleDialog } from "@/components/kilora/owner-vehicle-dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SearchInput } from "@/components/ui/search-input";
import { Skeleton } from "@/components/ui/skeleton";
import { day, km } from "@/lib/format";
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
	showEmpty,
	count,
	query,
	onQueryChange,
	onOpenNew,
}: {
	pending: boolean;
	showEmpty: boolean;
	count: number;
	query: string;
	onQueryChange: (value: string) => void;
	onOpenNew: () => void;
}) {
	return (
		<div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
			<div className="flex items-center justify-between gap-3">
				<div className="min-w-0">
					<h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
						Mis vehículos
					</h1>
				</div>
				{!showEmpty && (
					<Button
						type="button"
						className="h-10 shrink-0 touch-manipulation md:hidden"
						onClick={onOpenNew}
					>
						<Plus />
						Registrar vehículo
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
		<Card className="items-center gap-6 px-6 py-16 text-center shadow-none sm:px-10 sm:py-20">
			<div className="max-w-md space-y-2">
				<h2 className="font-display text-2xl font-bold">
					Todavía no tienes vehículos
				</h2>
				<p className="text-sm leading-relaxed text-ink-3">
					Agrega tu carro y guarda sus servicios con una foto del recibo. Te
					avisamos cuando le toque mantenimiento.
				</p>
			</div>
			<Button type="button" onClick={onOpenNew}>
				Registrar vehículo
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
		<Card className="items-center gap-3 px-6 py-12 text-center shadow-none">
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
			<div className="min-w-0 flex-1">
				<p className="font-display text-base font-semibold">
					¿Tienes un taller?
				</p>
				<p className="mt-1 text-sm leading-relaxed text-ink-3">
					Registra tus órdenes y comparte el historial con tus clientes.
				</p>
			</div>
			<Button variant="outline" className="w-full shrink-0 sm:w-auto" asChild>
				<Link to="/onboarding">Registrar mi taller</Link>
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
					className="px-0"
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
								"truncate text-xs",
								vehicle.plate
									? "font-mono font-medium text-ink-2 uppercase"
									: "text-ink-3",
							)}
						>
							{vehicle.plate || "Sin placa"}
						</span>
						{vehicle.year ? (
							<span className="shrink-0 text-xs text-ink-3 tabular-nums">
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
					<div className="mt-3 flex-1">
						<p className="flex items-center justify-between gap-2 text-xs text-ink-3">
							<span>Último servicio</span>
							{serviceDate && (
								<span className="shrink-0 tabular-nums">{serviceDate}</span>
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
					<p className="mt-3 flex-1 text-sm font-medium text-seal dark:text-primary">
						Agregar primer servicio
					</p>
				)}
				{vehicle.last_odometer_km != null && (
					<p className="mt-3 text-sm text-ink-2 tabular-nums">
						{km(vehicle.last_odometer_km)}
					</p>
				)}
			</Card>
		</Link>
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
						<Skeleton className="h-4 w-28" /> <Skeleton className="h-6 w-40" />{" "}
						<Skeleton className="h-10 w-full" />{" "}
						<Skeleton className="h-4 w-20" />
					</Card>
				))}
			</div>
		</section>
	);
}
