import type { components } from "@kilora/contracts";
import { type QueryClient, useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import {
	ArrowLeft,
	ChevronLeft,
	ChevronRight,
	FileText,
	Pencil,
	Plus,
	Share2,
} from "lucide-react";
import {
	lazy,
	Suspense,
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { toast } from "sonner";
import { PartHistory } from "@/components/kilora/history-parts";
import { InstallAppDialog } from "@/components/kilora/install-app-dialog";
import { OwnerHistory } from "@/components/kilora/owner-history";
import { OwnerMaintenanceCard } from "@/components/kilora/owner-maintenance";
import { OwnerVehicleDialog } from "@/components/kilora/owner-vehicle-dialog";
import {
	CorrectionDialog,
	KmDialog,
} from "@/components/kilora/owner-vehicle-dialogs";
import { OwnerVehicleRemoval } from "@/components/kilora/owner-vehicle-removal";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table";
import { isNotFound } from "@/lib/api";
import { categoryLabels } from "@/lib/domain";
import { date, day, km as formatKm, money, plural } from "@/lib/format";
import {
	type OwnerHistoryFilters,
	ownerActions,
	ownerHistoryQuery,
	ownerMaintenanceQuery,
	ownerPartsMapQuery,
	ownerVehicleQuery,
	ownerVehiclesQuery,
	useOwnerMutation,
} from "@/lib/owner";
import { useListPage } from "@/lib/pagination";
import type { PartKey } from "@/lib/part-catalog";
import { consumePendingAddService } from "@/lib/pending-add-service";
import { type ServiceDialogEntry, trackOwnerEvent } from "@/lib/product-events";
import {
	canOfferInstall,
	installOfferDismissed,
	useInstallSupport,
} from "@/lib/pwa";
import { queryKeys } from "@/lib/query-keys";
import { warm } from "@/lib/route-data";
import { useDialogSession } from "@/lib/use-dialog-session";
import { cn } from "@/lib/utils";
import {
	OWNER_ADD_SERVICE_EVENT,
	Route as OwnerLayout,
} from "../mis-vehiculos";

const CarPartsMap = lazy(() =>
	import("@/components/kilora/car-parts-map").then((m) => ({
		default: m.CarPartsMap,
	})),
);
const MechanicShare = lazy(() =>
	import("@/components/kilora/mechanic-share").then((m) => ({
		default: m.MechanicShare,
	})),
);
const OwnerServiceDialog = lazy(() =>
	import("@/components/kilora/owner-service-dialog").then((m) => ({
		default: m.OwnerServiceDialog,
	})),
);
const ResaleReport = lazy(() =>
	import("@/components/kilora/resale-report").then((m) => ({
		default: m.ResaleReport,
	})),
);

const SHOW_3D_MAP = false;

type HistoryRecord = components["schemas"]["HistoryRecord"];
type OwnerVehicleDetail = components["schemas"]["OwnerVehicle"];
type OwnerHistorySummary = components["schemas"]["OwnerHistory"];
type MobileTab = "historial" | "mantenimiento" | "detalles";
type VehicleSearch = {
	escanear?: true;
	pestana?: MobileTab;
	q?: string;
	desde?: string;
	hasta?: string;
	taller?: string;
	categoria?: OwnerHistoryFilters["category"];
};
const READINGS_PAGE_SIZE = 8;

const LazyPartDialog = lazy(() =>
	import("@/components/kilora/car-anatomy").then((m) => ({
		default: m.PartDialog,
	})),
);

function withUniqueKeys<T>(
	items: readonly T[],
	baseKey: (item: T) => string,
): Array<{ key: string; item: T }> {
	const counts = new Map<string, number>();
	return items.map((item) => {
		const base = baseKey(item);
		const seen = counts.get(base) ?? 0;
		counts.set(base, seen + 1);
		return { key: seen === 0 ? base : `${base}-${seen}`, item };
	});
}

const textParam = (value: unknown) =>
	typeof value === "string" && value ? value : undefined;

const dateParam = (value: unknown) =>
	typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
		? value
		: undefined;

const isPartCategory = (
	value: unknown,
): value is NonNullable<OwnerHistoryFilters["category"]> =>
	typeof value === "string" && Object.hasOwn(categoryLabels, value);

function validateVehicleSearch(search: Record<string, unknown>): VehicleSearch {
	return {
		escanear:
			search.escanear === true || search.escanear === "true" ? true : undefined,
		pestana:
			search.pestana === "mantenimiento" || search.pestana === "detalles"
				? search.pestana
				: undefined,
		q: textParam(search.q),
		desde: dateParam(search.desde),
		hasta: dateParam(search.hasta),
		taller: textParam(search.taller),
		categoria: isPartCategory(search.categoria) ? search.categoria : undefined,
	};
}

export const Route = createFileRoute("/mis-vehiculos/$vehicleId")({
	validateSearch: validateVehicleSearch,
	loader: ({ context, params }) => {
		const { queryClient } = context;
		const load = async () => {
			try {
				await Promise.all([
					queryClient.ensureQueryData(ownerHistoryQuery(params.vehicleId)),
					queryClient.ensureQueryData(ownerVehicleQuery(params.vehicleId)),
					queryClient.ensureQueryData(ownerMaintenanceQuery(params.vehicleId)),
					queryClient
						.ensureQueryData(ownerVehiclesQuery())
						.catch(() => undefined),
				]);
			} catch (error) {
				if (isNotFound(error)) throw notFound();
				throw error;
			}
		};
		return warm(load());
	},
	notFoundComponent: VehicleNotFound,
	component: Page,
});
function VehicleNotFound() {
	return (
		<main className="mx-auto max-w-md space-y-4 px-5 py-16 text-center">
			<h1 className="font-display text-2xl font-bold">
				Vehículo no encontrado
			</h1>
			<p className="text-sm text-ink-2">
				Este vehículo ya no está vinculado a tu cuenta.
			</p>
			<Button asChild>
				<Link to="/mis-vehiculos">Ver mis vehículos</Link>
			</Button>
		</main>
	);
}

function countUrgentMaintenance(
	items: readonly { status?: string }[] | undefined,
) {
	let count = 0;
	let hasOverdue = false;
	for (const item of items ?? []) {
		if (item.status === "vencido") {
			count += 1;
			hasOverdue = true;
		} else if (item.status === "proximo") {
			count += 1;
		}
	}
	return { count, hasOverdue };
}

function buildPartDialogSubtitle(record: HistoryRecord) {
	return [
		day(record.performed_on),
		record.workshop_name,
		record.odometer_km != null ? formatKm(record.odometer_km) : null,
	]
		.filter(Boolean)
		.join(", ");
}

function useVehicleMutations(id: string) {
	const applyVehicle = (
		qc: QueryClient,
		_variables: unknown,
		saved: OwnerVehicleDetail,
	) =>
		qc.setQueryData(ownerVehicleQuery(id).queryKey, (current) =>
			current
				? {
						...current,
						make: saved.make,
						model: saved.model,
						year: saved.year,
						plate: saved.plate,
						body_type: saved.body_type,
					}
				: current,
		);
	const manual = useOwnerMutation(
		(body: Parameters<typeof ownerActions.manual>[1]) =>
			ownerActions.manual(id, body),
		{
			invalidateKeys: [
				queryKeys.owner.historyAll(id),
				queryKeys.owner.vehicle(id),
				queryKeys.owner.maintenance(id),
				queryKeys.owner.vehicles(),
			],
			background: true,
		},
	);
	const km = useOwnerMutation((n: number) => ownerActions.odometer(id, n), {
		invalidateKeys: [
			queryKeys.owner.vehicle(id),
			queryKeys.owner.maintenance(id),
			queryKeys.owner.vehicles(),
		],
		background: true,
	});
	const updateVehicle = useOwnerMutation(
		(body: Parameters<typeof ownerActions.update>[1]) =>
			ownerActions.update(id, body),
		{
			invalidateKeys: [
				queryKeys.owner.vehicle(id),
				queryKeys.owner.historyAll(id),
				queryKeys.owner.vehicles(),
			],
			apply: applyVehicle,
		},
	);
	const bodyType = useOwnerMutation(
		(type: Parameters<typeof ownerActions.bodyType>[1]) =>
			ownerActions.bodyType(id, type),
		{
			invalidateKeys: [queryKeys.owner.vehicle(id), queryKeys.owner.vehicles()],
			apply: applyVehicle,
		},
	);
	const correction = useOwnerMutation(
		(body: Parameters<typeof ownerActions.correction>[1]) =>
			ownerActions.correction(id, body),
		{
			invalidateKeys: [
				queryKeys.owner.historyAll(id),
				queryKeys.owner.vehicle(id),
				queryKeys.owner.maintenance(id),
				queryKeys.owner.vehicles(),
			],
			background: true,
		},
	);
	return { manual, km, updateVehicle, bodyType, correction };
}

function VehicleFact({ label, value }: { label: string; value: string }) {
	return (
		<div className="min-w-0">
			<dt className="text-xs text-ink-3">{label}</dt>
			<dd className="mt-0.5 font-display text-lg font-bold tabular-nums">
				{value}
			</dd>
		</div>
	);
}

function VehicleHeader({
	vehicle,
	onEditVehicle,
	onOpenShare,
	onOpenReport,
	onAddService,
	onOpenKm,
}: {
	vehicle: OwnerVehicleDetail;
	onEditVehicle: () => void;
	onOpenShare: () => void;
	onOpenReport: () => void;
	onAddService: () => void;
	onOpenKm: () => void;
}) {
	return (
		<header>
			<div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
				<div className="min-w-0">
					<div className="flex flex-wrap items-center gap-2">
						<span className="font-mono text-sm font-medium text-ink-2 uppercase wrap-anywhere">
							{vehicle.plate}
						</span>
						{vehicle.year ? (
							<span className="text-sm text-ink-3 tabular-nums">
								{vehicle.year}
							</span>
						) : null}
					</div>
					<div className="mt-1.5 flex items-center gap-1.5">
						<h1 className="min-w-0 font-display text-2xl leading-tight font-bold wrap-anywhere sm:text-3xl">
							{vehicle.make} {vehicle.model}
						</h1>
						<Button
							type="button"
							variant="ghost"
							size="icon"
							aria-label="Editar datos del vehículo"
							title="Editar datos del vehículo"
							className="size-9 shrink-0 touch-manipulation text-ink-3 hover:bg-secondary hover:text-foreground"
							onClick={onEditVehicle}
						>
							<Pencil className="size-4" aria-hidden />
						</Button>
					</div>
				</div>

				<div className="hidden shrink-0 flex-wrap items-center gap-2 lg:flex">
					<Button
						type="button"
						variant="outline"
						size="sm"
						className="h-9"
						onClick={onOpenShare}
					>
						<Share2 className="size-3.5" />
						Compartir con mi mecánico
					</Button>
					<Button
						type="button"
						variant="outline"
						size="sm"
						className="h-9"
						onClick={onOpenReport}
					>
						<FileText className="size-3.5" />
						Reporte para venta
					</Button>
					<Button
						type="button"
						size="sm"
						className="h-9"
						onClick={onAddService}
					>
						<Plus className="size-4" />
						Agregar servicio
					</Button>
				</div>
			</div>

			<dl className="mt-4 flex flex-wrap items-end gap-x-8 gap-y-3">
				<div className="flex items-end gap-1">
					<VehicleFact
						label="Kilometraje"
						value={formatKm(vehicle.last_odometer_km)}
					/>
					<Button
						type="button"
						variant="ghost"
						size="sm"
						className="touch-manipulation text-seal"
						onClick={onOpenKm}
					>
						Actualizar
					</Button>
				</div>
				{vehicle.spending && vehicle.spending.priced_count > 0 && (
					<>
						<VehicleFact
							label={`Gasto en ${vehicle.spending.year}`}
							value={money(vehicle.spending.year_total)}
						/>
						<VehicleFact
							label="Gasto total"
							value={money(vehicle.spending.all_total)}
						/>
					</>
				)}
			</dl>
		</header>
	);
}

function VehicleMobileActions({
	onAddService,
	onOpenShare,
	onOpenReport,
}: {
	onAddService: () => void;
	onOpenShare: () => void;
	onOpenReport: () => void;
}) {
	return (
		<div className="flex items-center gap-2 sm:flex-wrap lg:hidden">
			<Button
				type="button"
				className="h-11 flex-1 touch-manipulation text-sm font-medium sm:h-10 sm:flex-none"
				onClick={onAddService}
			>
				<Plus />
				Agregar servicio
			</Button>
			<DropdownMenu>
				<DropdownMenuTrigger asChild>
					<Button
						type="button"
						variant="outline"
						className="h-11 shrink-0 touch-manipulation bg-card sm:hidden"
					>
						<Share2 />
						Compartir
					</Button>
				</DropdownMenuTrigger>
				<DropdownMenuContent align="end" className="w-60">
					<DropdownMenuItem onSelect={onOpenShare}>
						<Share2 className="size-4" />
						Compartir con mi mecánico
					</DropdownMenuItem>
					<DropdownMenuItem onSelect={onOpenReport}>
						<FileText className="size-4" />
						Reporte para venta
					</DropdownMenuItem>
				</DropdownMenuContent>
			</DropdownMenu>
			<Button
				type="button"
				variant="outline"
				className="hidden sm:inline-flex"
				onClick={onOpenShare}
			>
				<Share2 />
				Compartir con mi mecánico
			</Button>
			<Button
				type="button"
				variant="outline"
				className="hidden sm:inline-flex"
				onClick={onOpenReport}
			>
				<FileText />
				Reporte para venta
			</Button>
		</div>
	);
}

const MOBILE_TABS: readonly (readonly [MobileTab, string])[] = [
	["historial", "Historial"],
	["mantenimiento", "Mantenimiento"],
	["detalles", "Detalles"],
];

function VehicleMobileTabs({
	activeTab,
	onTabChange,
	urgentMaintenance,
}: {
	activeTab: MobileTab;
	onTabChange: (tab: MobileTab) => void;
	urgentMaintenance: { count: number; hasOverdue: boolean };
}) {
	return (
		<nav
			aria-label="Secciones del vehículo"
			className="sticky top-14 z-30 -mx-4 border-y bg-background/95 px-4 py-2 backdrop-blur-md md:hidden"
		>
			<div className="flex rounded-xl bg-muted p-1">
				{MOBILE_TABS.map(([tab, label]) => {
					const active = activeTab === tab;
					const showMaintenanceBadge =
						tab === "mantenimiento" && urgentMaintenance.count > 0;
					return (
						<button
							key={tab}
							type="button"
							onClick={() => onTabChange(tab)}
							aria-current={active ? "page" : undefined}
							className={cn(
								"pressable inline-flex min-h-11 min-w-0 flex-auto touch-manipulation items-center justify-center gap-1.5 rounded-lg px-1.5 py-2.5 text-xs font-medium active:scale-[0.97]",
								active
									? "bg-card text-foreground shadow-xs"
									: "text-ink-3 hover:text-foreground",
							)}
						>
							<span className="truncate">{label}</span>
							{showMaintenanceBadge && (
								<>
									<span
										aria-hidden
										className={cn(
											"inline-flex min-w-4.5 shrink-0 items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] leading-none font-bold text-white tabular-nums",
											urgentMaintenance.hasOverdue
												? "bg-destructive"
												: "bg-warn",
										)}
									>
										{urgentMaintenance.count}
									</span>
									<span className="sr-only">
										{plural(
											urgentMaintenance.count,
											"alerta de mantenimiento",
											"alertas de mantenimiento",
										)}
									</span>
								</>
							)}
						</button>
					);
				})}
			</div>
		</nav>
	);
}

function LinkedWorkshopsCard({
	workshops,
}: {
	workshops: OwnerVehicleDetail["workshops"];
}) {
	const list = workshops ?? [];
	if (!list.length) return null;
	return (
		<Card className="gap-0 p-5 shadow-none">
			<h2 className="font-display text-base font-bold">Talleres vinculados</h2>
			<ul className="mt-3 divide-y text-sm">
				{withUniqueKeys(list, (w) => w.name).map(({ key, item: w }) => (
					<li className="py-2 wrap-anywhere first:pt-0 last:pb-0" key={key}>
						{w.name}
					</li>
				))}
			</ul>
		</Card>
	);
}

function OdometerReadingsCard({
	readings,
	page,
	onPageChange,
}: {
	readings: NonNullable<OwnerVehicleDetail["odometer_readings"]>;
	page: number;
	onPageChange: (page: number) => void;
}) {
	if (!readings.length) return null;
	const totalPages = Math.max(
		1,
		Math.ceil(readings.length / READINGS_PAGE_SIZE),
	);
	const visibleReadings = readings.slice(
		(page - 1) * READINGS_PAGE_SIZE,
		page * READINGS_PAGE_SIZE,
	);
	return (
		<Card className="gap-0 p-5 shadow-none">
			<h2 className="font-display text-base font-bold">
				Lecturas de kilometraje
			</h2>
			<Table className="mt-2">
				<TableBody>
					{withUniqueKeys(visibleReadings, (o) => `${o.read_at}-${o.km}`).map(
						({ key, item: o }) => (
							<TableRow key={key}>
								<TableCell className="pl-0 text-sm font-medium tabular-nums">
									{formatKm(o.km)}
								</TableCell>
								<TableCell className="pr-0 text-right text-xs text-ink-3 tabular-nums">
									{date(o.read_at)}
								</TableCell>
							</TableRow>
						),
					)}
				</TableBody>
			</Table>
			{readings.length > READINGS_PAGE_SIZE && (
				<nav
					aria-label="Paginación de lecturas de kilometraje"
					className="mt-3 flex items-center justify-between border-t pt-3"
				>
					<span className="text-xs text-ink-3 tabular-nums">
						{page} de {totalPages}
					</span>
					<div className="flex items-center gap-1.5">
						<Button
							type="button"
							variant="outline"
							size="icon-sm"
							className="min-h-10 min-w-10 touch-manipulation sm:size-8 sm:min-h-0 sm:min-w-0"
							aria-label="Lecturas anteriores"
							disabled={page <= 1}
							onClick={() => onPageChange(page - 1)}
						>
							<ChevronLeft className="size-4" />
						</Button>
						<Button
							type="button"
							variant="outline"
							size="icon-sm"
							className="min-h-10 min-w-10 touch-manipulation sm:size-8 sm:min-h-0 sm:min-w-0"
							aria-label="Siguientes lecturas"
							disabled={page >= totalPages}
							onClick={() => onPageChange(page + 1)}
						>
							<ChevronRight className="size-4" />
						</Button>
					</div>
				</nav>
			)}
		</Card>
	);
}

function VehiclePartsMapSection({
	records,
	currentKm,
	bodyType,
	onBodyTypeChange,
}: {
	records: HistoryRecord[] | undefined;
	currentKm: OwnerVehicleDetail["last_odometer_km"];
	bodyType: OwnerVehicleDetail["body_type"];
	onBodyTypeChange: (
		type: Parameters<typeof ownerActions.bodyType>[1],
	) => Promise<void>;
}) {
	if (!SHOW_3D_MAP) return null;
	if (!records) {
		return <Skeleton className="h-80 rounded-xl" aria-label="Cargando mapa…" />;
	}
	return (
		<Suspense
			fallback={
				<Skeleton className="h-80 rounded-xl" aria-label="Cargando mapa…" />
			}
		>
			<CarPartsMap
				records={records}
				currentKm={currentKm}
				bodyType={bodyType}
				onBodyTypeChange={onBodyTypeChange}
			/>
		</Suspense>
	);
}

function VehicleShareDialogs({
	vehicleId,
	shareOpen,
	onShareOpenChange,
	reportOpen,
	onReportOpenChange,
}: {
	vehicleId: string;
	shareOpen: boolean;
	onShareOpenChange: (open: boolean) => void;
	reportOpen: boolean;
	onReportOpenChange: (open: boolean) => void;
}) {
	return (
		<>
			{shareOpen && (
				<Suspense fallback={null}>
					<MechanicShare
						vehicleID={vehicleId}
						open={shareOpen}
						onOpenChange={onShareOpenChange}
					/>
				</Suspense>
			)}
			{reportOpen && (
				<Suspense fallback={null}>
					<ResaleReport
						vehicleID={vehicleId}
						open={reportOpen}
						onOpenChange={onReportOpenChange}
					/>
				</Suspense>
			)}
		</>
	);
}

function VehiclePartViewerDialog({
	viewing,
	bodyType,
	records,
	onClose,
}: {
	viewing: { part: PartKey; record: HistoryRecord } | null;
	bodyType: OwnerVehicleDetail["body_type"];
	records: HistoryRecord[];
	onClose: () => void;
}) {
	if (!viewing) return null;
	return (
		<Suspense fallback={null}>
			<LazyPartDialog
				part={viewing.part}
				bodyType={bodyType}
				onOpenChange={(open) => !open && onClose()}
				subtitle={buildPartDialogSubtitle(viewing.record)}
			>
				<PartHistory part={viewing.part} records={records} />
			</LazyPartDialog>
		</Suspense>
	);
}

function VehicleContentGrid({
	vehicleId,
	vehicle,
	userId,
	userEmail,
	emailsAllowed,
	mobileTab,
	historyFilters,
	onHistoryFiltersChange,
	readingsPage,
	onReadingsPageChange,
	onAddService,
	onOpenKm,
	onCorrect,
	onViewPart,
}: {
	vehicleId: string;
	vehicle: OwnerVehicleDetail;
	userId: string;
	userEmail: string;
	emailsAllowed: boolean;
	mobileTab: MobileTab;
	historyFilters: OwnerHistoryFilters;
	onHistoryFiltersChange: (filters: OwnerHistoryFilters) => void;
	readingsPage: number;
	onReadingsPageChange: (page: number) => void;
	onAddService: (entry: ServiceDialogEntry) => void;
	onOpenKm: () => void;
	onCorrect: (record: HistoryRecord) => void;
	onViewPart: (part: PartKey, record: HistoryRecord) => void;
}) {
	const readings = vehicle.odometer_readings ?? [];
	const vehicleDisplayName = [
		vehicle.make,
		vehicle.model,
		vehicle.year,
		vehicle.plate,
	]
		.filter(Boolean)
		.join(" ");

	return (
		<div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 md:grid-cols-[minmax(0,1fr)_310px] lg:grid-cols-[minmax(0,1fr)_360px]">
			<div className="min-w-0 space-y-5">
				<div
					className={cn(
						"space-y-4 sm:space-y-5",
						mobileTab === "historial" ? "block" : "hidden md:block",
					)}
				>
					<OwnerHistory
						key={vehicleId}
						vehicleID={vehicleId}
						userID={userId}
						filters={historyFilters}
						onFiltersChange={onHistoryFiltersChange}
						onAddService={() => onAddService("history")}
						onCorrect={onCorrect}
						onViewPart={onViewPart}
					/>
				</div>
			</div>

			<aside className="min-w-0 space-y-5 md:sticky md:top-20">
				<div
					className={cn(
						mobileTab === "mantenimiento" ? "block" : "hidden md:block",
					)}
				>
					<OwnerMaintenanceCard
						vehicleID={vehicleId}
						email={userEmail}
						emailsAllowed={emailsAllowed}
						onUpdateKm={onOpenKm}
						onAddService={() => onAddService("maintenance")}
					/>
				</div>
				<div
					className={cn(
						"space-y-4 sm:space-y-5",
						mobileTab === "detalles" ? "block" : "hidden md:block",
					)}
				>
					<LinkedWorkshopsCard workshops={vehicle.workshops} />
					<OdometerReadingsCard
						readings={readings}
						page={readingsPage}
						onPageChange={onReadingsPageChange}
					/>
					{vehicle.removal && (
						<OwnerVehicleRemoval
							vehicleID={vehicleId}
							removal={vehicle.removal}
							name={vehicleDisplayName}
						/>
					)}
				</div>
			</aside>
		</div>
	);
}

function Page() {
	const { vehicleId: id } = Route.useParams();
	const vehicle = useQuery(ownerVehicleQuery(id));
	const history = useQuery(ownerHistoryQuery(id));

	if (isNotFound(vehicle.error)) return <VehicleNotFound />;
	if (vehicle.error && !vehicle.data) throw vehicle.error;
	if (history.error && !history.data) throw history.error;
	if (!vehicle.data || !history.data || history.isPlaceholderData) {
		return (
			<main className="mx-auto max-w-7xl p-6 lg:p-8">
				<Skeleton className="h-32" aria-label="Cargando historial…" />
			</main>
		);
	}
	return (
		<VehiclePage id={id} vehicle={vehicle.data} historySummary={history.data} />
	);
}

function VehiclePage({
	id,
	vehicle: v,
	historySummary,
}: {
	id: string;
	vehicle: OwnerVehicleDetail;
	historySummary: OwnerHistorySummary;
}) {
	const { me } = OwnerLayout.useRouteContext();
	const { data: maintenance } = useQuery(ownerMaintenanceQuery(id));
	const {
		escanear,
		pestana: mobileTab = "historial",
		q,
		desde,
		hasta,
		taller,
		categoria,
	} = Route.useSearch();
	const navigate = Route.useNavigate();
	const [serviceDialog, setServiceDialog] = useState(() => ({
		open: consumePendingAddService(id),
		scanFirst: false,
	}));
	const installQueuedRef = useRef(false);
	const [installOpen, setInstallOpen] = useState(false);
	const installSupport = useInstallSupport();
	const [kmOpen, setKmOpen] = useState(false);
	const [shareOpen, setShareOpen] = useState(false);
	const [reportOpen, setReportOpen] = useState(false);
	const [vehicleOpen, setVehicleOpen] = useState(false);
	const vehicleDialog = useDialogSession(vehicleOpen);

	const [warning, setWarning] = useState("");
	const [editing, setEditing] = useState<HistoryRecord | null>(null);
	const correctionDialog = useDialogSession(editing);
	const [viewing, setViewing] = useState<{
		part: PartKey;
		record: HistoryRecord;
	} | null>(null);
	const partsMap = useQuery({
		...ownerPartsMapQuery(id),
		enabled: SHOW_3D_MAP || Boolean(viewing),
	});
	const { page: readingsPage, setPage: setReadingsPage } = useListPage(id);
	const { manual, km, updateVehicle, bodyType, correction } =
		useVehicleMutations(id);

	const openService = useCallback(
		(entry: ServiceDialogEntry) => {
			trackOwnerEvent({
				name: "service_dialog.opened",
				vehicle_id: id,
				entry,
			});
			setServiceDialog({ open: true, scanFirst: entry === "home_screen" });
		},
		[id],
	);

	useEffect(() => {
		if (!escanear) return;
		trackOwnerEvent({
			name: "service_dialog.opened",
			vehicle_id: id,
			entry: "home_screen",
		});
	}, [escanear, id]);

	useEffect(() => {
		const onAddService = () => openService("shortcut");
		window.addEventListener(OWNER_ADD_SERVICE_EVENT, onAddService);
		return () =>
			window.removeEventListener(OWNER_ADD_SERVICE_EVENT, onAddService);
	}, [openService]);

	const urgentMaintenance = useMemo(
		() => countUrgentMaintenance(maintenance?.items),
		[maintenance],
	);

	const manualOpen = serviceDialog.open || Boolean(escanear);
	const scanFirst = serviceDialog.scanFirst || Boolean(escanear);
	const totalHistory = v.history_count ?? historySummary.unfiltered_total ?? 0;

	const handleManualOpenChange = (nextOpen: boolean) => {
		setServiceDialog((prev) => ({
			open: nextOpen,
			scanFirst: nextOpen ? prev.scanFirst : false,
		}));
		if (!nextOpen && escanear) {
			void navigate({
				search: (prev) => ({ ...prev, escanear: undefined }),
				replace: true,
			});
		}
		if (!nextOpen && installQueuedRef.current) {
			installQueuedRef.current = false;
			setInstallOpen(true);
		}
	};

	const setMobileTab = (tab: MobileTab) =>
		void navigate({
			search: (prev) => ({
				...prev,
				pestana: tab === "historial" ? undefined : tab,
			}),
			replace: true,
			resetScroll: false,
		});
	const setHistoryFilters = (filters: OwnerHistoryFilters) =>
		void navigate({
			search: (prev) => ({
				...prev,
				q: filters.q,
				desde: filters.from,
				hasta: filters.to,
				taller: filters.workshop,
				categoria: filters.category,
			}),
			replace: true,
			resetScroll: false,
		});

	const saveManualService = async (
		body: Parameters<typeof ownerActions.manual>[1],
	) => {
		const firstService = totalHistory === 0;
		await manual.mutateAsync(body);
		if (
			firstService &&
			canOfferInstall(installSupport) &&
			!installOfferDismissed()
		) {
			installQueuedRef.current = true;
		}
	};

	const saveKm = async (value: number) => {
		const result = await km.mutateAsync(value);
		if (result.warning) setWarning(result.warning);
		setReadingsPage(1);
		toast.success("Kilometraje actualizado");
	};

	return (
		<main className="mx-auto max-w-7xl space-y-4 px-4 py-4 pb-[calc(6rem+env(safe-area-inset-bottom,0px))] sm:space-y-5 sm:px-6 sm:py-6 md:pb-12 lg:px-8">
			<Link
				to="/mis-vehiculos"
				className="inline-flex min-h-10 touch-manipulation items-center gap-1.5 py-1.5 text-sm font-medium text-seal hover:underline sm:min-h-0 sm:py-0 lg:hidden"
			>
				<ArrowLeft className="size-4" aria-hidden />
				Mis vehículos
			</Link>

			<VehicleHeader
				vehicle={v}
				onEditVehicle={() => setVehicleOpen(true)}
				onOpenShare={() => setShareOpen(true)}
				onOpenReport={() => setReportOpen(true)}
				onAddService={() => openService("header")}
				onOpenKm={() => setKmOpen(true)}
			/>

			<VehicleMobileActions
				onAddService={() => openService("header")}
				onOpenShare={() => setShareOpen(true)}
				onOpenReport={() => setReportOpen(true)}
			/>

			<VehicleShareDialogs
				vehicleId={id}
				shareOpen={shareOpen}
				onShareOpenChange={setShareOpen}
				reportOpen={reportOpen}
				onReportOpenChange={setReportOpen}
			/>

			{vehicleDialog.value && (
				<OwnerVehicleDialog
					key={vehicleDialog.key}
					open={vehicleOpen}
					onOpenChange={setVehicleOpen}
					title="Editar vehículo"
					submitLabel="Guardar cambios"
					pending={updateVehicle.isPending}
					vehicle={{
						make: v.make,
						model: v.model,
						year: v.year,
						plate: v.plate,
						bodyType: v.body_type,
					}}
					onSave={async (body) => {
						await updateVehicle.mutateAsync(body);
						toast.success("Datos del vehículo actualizados");
						setVehicleOpen(false);
					}}
				/>
			)}
			{manualOpen && (
				<Suspense fallback={null}>
					<OwnerServiceDialog
						key={`${me.user.id}:${id}`}
						ownerID={me.user.id}
						vehicleID={id}
						open={manualOpen}
						scanFirst={scanFirst}
						pending={manual.isPending}
						onOpenChange={handleManualOpenChange}
						onSave={saveManualService}
					/>
				</Suspense>
			)}
			<InstallAppDialog
				open={installOpen}
				support={installSupport}
				onOpenChange={setInstallOpen}
			/>
			<KmDialog
				open={kmOpen}
				warning={warning}
				pending={km.isPending}
				onOpenChange={setKmOpen}
				onSave={saveKm}
			/>
			{warning && !kmOpen && (
				<Alert>
					<AlertDescription>{warning}</AlertDescription>
				</Alert>
			)}

			<VehicleMobileTabs
				activeTab={mobileTab}
				onTabChange={setMobileTab}
				urgentMaintenance={urgentMaintenance}
			/>

			<VehiclePartsMapSection
				records={partsMap.data?.records}
				currentKm={v.last_odometer_km}
				bodyType={v.body_type}
				onBodyTypeChange={async (type) => {
					await bodyType.mutateAsync(type);
					toast.success("Tipo de vehículo actualizado");
				}}
			/>

			<VehicleContentGrid
				vehicleId={id}
				vehicle={v}
				userId={me.user.id}
				userEmail={me.user.email}
				emailsAllowed={me.user.maintenance_emails_enabled}
				mobileTab={mobileTab}
				historyFilters={{
					q,
					from: desde,
					to: hasta,
					workshop: taller,
					category: categoria,
				}}
				onHistoryFiltersChange={setHistoryFilters}
				readingsPage={readingsPage}
				onReadingsPageChange={setReadingsPage}
				onAddService={openService}
				onOpenKm={() => setKmOpen(true)}
				onCorrect={setEditing}
				onViewPart={(part, record) => setViewing({ part, record })}
			/>

			{correctionDialog.value && (
				<CorrectionDialog
					key={correctionDialog.key}
					open={editing !== null}
					record={correctionDialog.value}
					pending={correction.isPending}
					onOpenChange={(open) => {
						if (!open) setEditing(null);
					}}
					onSave={(body) => correction.mutateAsync(body)}
				/>
			)}
			<VehiclePartViewerDialog
				viewing={viewing}
				bodyType={v.body_type}
				records={partsMap.data?.records ?? historySummary.records ?? []}
				onClose={() => setViewing(null)}
			/>
		</main>
	);
}
