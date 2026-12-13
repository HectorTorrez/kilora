import { zodResolver } from "@hookform/resolvers/zod";
import type { components } from "@kilora/contracts";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import {
	ArrowLeft,
	ChevronLeft,
	ChevronRight,
	FileText,
	Gauge,
	Pencil,
	Plus,
	Share2,
	Sparkles,
	Store,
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
import { useFieldArray, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { FormDialog } from "@/components/kilora/form-dialog";
import {
	DateField,
	FormActions,
	NumberField,
	RequiredLegend,
	RootError,
	SubmitButton,
	TextField,
} from "@/components/kilora/form-fields";
import {
	kmField,
	moneyField,
	optionalDateField,
	optionalText,
	requiredText,
} from "@/components/kilora/form-schemas";
import { PartHistory } from "@/components/kilora/history-parts";
import { InstallAppDialog } from "@/components/kilora/install-app-dialog";
import { OwnerHistory } from "@/components/kilora/owner-history";
import { OwnerMaintenanceCard } from "@/components/kilora/owner-maintenance";
import { OwnerVehicleDialog } from "@/components/kilora/owner-vehicle-dialog";
import { OwnerVehicleRemoval } from "@/components/kilora/owner-vehicle-removal";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { DialogFooter } from "@/components/ui/dialog";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
	Form,
	FormControl,
	FormField,
	FormItem,
	FormLabel,
} from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table";
import { isNotFound } from "@/lib/api";
import { applyFormError } from "@/lib/form-errors";
import { date, day, km as formatKm, money, plural } from "@/lib/format";
import {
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
type CorrectionBody = Parameters<typeof ownerActions.correction>[1];
type MobileTab = "history" | "maintenance" | "details";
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
export const Route = createFileRoute("/mis-vehiculos/$vehicleId")({
	validateSearch: (search: Record<string, unknown>): { escanear?: true } =>
		search.escanear === true || search.escanear === "true"
			? { escanear: true }
			: {},
	loader: async ({ context, params }) => {
		try {
			await Promise.all([
				context.queryClient.ensureQueryData(
					ownerHistoryQuery(params.vehicleId),
				),
				context.queryClient.ensureQueryData(
					ownerVehicleQuery(params.vehicleId),
				),
				context.queryClient.ensureQueryData(
					ownerMaintenanceQuery(params.vehicleId),
				),
				context.queryClient
					.ensureQueryData(ownerVehiclesQuery())
					.catch(() => undefined),
			]);
		} catch (error) {
			if (isNotFound(error)) throw notFound();
			throw error;
		}
	},
	notFoundComponent: VehicleNotFound,
	component: Page,
});
function VehicleNotFound() {
	return (
		<main className="mx-auto max-w-md space-y-4 px-5 py-16 text-center">
			<p className="font-mono text-sm text-ink-3">404</p>
			<h1 className="font-display text-2xl font-bold">
				Vehículo no encontrado
			</h1>
			<p className="text-sm text-ink-2">
				Puede que el enlace sea viejo o que el vehículo ya no esté vinculado a
				tu cuenta.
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
		.join(" · ");
}

function useVehicleMutations(id: string) {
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
		},
	);
	const km = useOwnerMutation((n: number) => ownerActions.odometer(id, n), {
		invalidateKeys: [
			queryKeys.owner.vehicle(id),
			queryKeys.owner.maintenance(id),
			queryKeys.owner.vehicles(),
		],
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
		},
	);
	const bodyType = useOwnerMutation(
		(type: Parameters<typeof ownerActions.bodyType>[1]) =>
			ownerActions.bodyType(id, type),
		{
			invalidateKeys: [queryKeys.owner.vehicle(id), queryKeys.owner.vehicles()],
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
		},
	);
	return { manual, km, updateVehicle, bodyType, correction };
}

function VehicleSpendingStats({
	spending,
}: {
	spending: OwnerVehicleDetail["spending"];
}) {
	if (spending && spending.priced_count > 0) {
		return (
			<>
				<div className="min-w-0 rounded-lg bg-muted/45 px-3 py-2">
					<p className="text-[11px] font-medium text-ink-3">
						Gasto {spending.year}
					</p>
					<p className="mt-0.5 font-display text-base font-bold text-foreground tabular-nums sm:text-lg">
						{money(spending.year_total)}
					</p>
				</div>
				<div className="min-w-0 rounded-lg bg-muted/45 px-3 py-2">
					<p className="text-[11px] font-medium text-ink-3">Total histórico</p>
					<p className="mt-0.5 font-display text-base font-bold text-foreground tabular-nums sm:text-lg">
						{money(spending.all_total)}
					</p>
				</div>
			</>
		);
	}
	return (
		<div className="min-w-0 rounded-lg bg-muted/45 px-3 py-2 sm:col-span-2">
			<p className="text-[11px] font-medium text-ink-3">Gastos</p>
			<p className="mt-0.5 text-sm font-medium text-ink-2">
				Sin montos registrados
			</p>
		</div>
	);
}

function VehicleHeader({
	vehicle,
	totalHistory,
	onEditVehicle,
	onOpenShare,
	onOpenReport,
	onAddService,
	onOpenKm,
}: {
	vehicle: OwnerVehicleDetail;
	totalHistory: number;
	onEditVehicle: () => void;
	onOpenShare: () => void;
	onOpenReport: () => void;
	onAddService: () => void;
	onOpenKm: () => void;
}) {
	return (
		<header className="rounded-2xl border bg-card p-4 text-card-foreground sm:p-5">
			<div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
				<div className="min-w-0">
					<div className="flex flex-wrap items-center gap-2">
						<span className="inline-flex max-w-full items-center rounded-md border border-foreground/15 bg-secondary px-2.5 py-0.5 font-mono text-xs font-medium tracking-[0.14em] text-foreground uppercase wrap-anywhere">
							{vehicle.plate || "Sin placa"}
						</span>
						{vehicle.year ? (
							<span className="font-mono text-xs font-medium text-ink-3 tabular-nums">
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

			<div className="mt-4 grid grid-cols-2 gap-2.5 border-t pt-3.5 sm:grid-cols-4 sm:gap-3">
				<button
					type="button"
					onClick={onOpenKm}
					aria-label={`Actualizar kilometraje (${formatKm(vehicle.last_odometer_km)})`}
					className="group flex min-w-0 flex-col items-start rounded-lg border bg-muted/45 px-3 py-2 text-left transition-colors hover:border-seal/40 hover:bg-muted/80"
				>
					<span className="flex w-full items-center justify-between gap-1.5 text-[11px] font-medium text-ink-3">
						<span className="flex min-w-0 items-center gap-1">
							<Gauge className="size-3 shrink-0" aria-hidden />
							<span>Kilometraje</span>
						</span>
						<span className="inline-flex shrink-0 items-center gap-0.5 text-seal group-hover:underline">
							<Pencil className="size-3 sm:size-2.5" aria-hidden />
							<span className="hidden sm:inline">Actualizar</span>
						</span>
					</span>
					<span className="mt-0.5 font-display text-base font-bold text-foreground tabular-nums sm:text-lg">
						{formatKm(vehicle.last_odometer_km)}
					</span>
				</button>
				<VehicleSpendingStats spending={vehicle.spending} />
				<div className="min-w-0 rounded-lg bg-muted/45 px-3 py-2">
					<p className="text-[11px] font-medium text-ink-3">Historial</p>
					<p className="mt-0.5 font-display text-base font-bold text-foreground tabular-nums sm:text-lg">
						{plural(totalHistory, "servicio", "servicios")}
					</p>
				</div>
			</div>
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

function FirstServiceBanner({ onAddService }: { onAddService: () => void }) {
	return (
		<Card className="gap-4 border-seal/30 bg-seal-soft/45 p-4 shadow-none dark:border-primary/30 dark:bg-accent/40 sm:flex-row sm:items-center sm:justify-between sm:p-5">
			<div className="flex min-w-0 items-start gap-3">
				<span
					aria-hidden
					className="grid size-10 shrink-0 place-items-center rounded-xl bg-seal text-white dark:bg-primary dark:text-primary-foreground"
				>
					<Sparkles className="size-5" />
				</span>
				<div className="min-w-0 space-y-1">
					<h2 className="font-display text-base leading-snug font-bold text-foreground sm:text-lg">
						Paso siguiente: guardá tu primer servicio (foto de recibo o a mano
						en 30 segundos)
					</h2>
					<p className="text-xs leading-relaxed text-ink-2 sm:text-sm">
						Con tu primer registro activás el historial del vehículo y las
						estimaciones de próximo mantenimiento.
					</p>
				</div>
			</div>
			<Button
				type="button"
				size="lg"
				className="h-11 w-full shrink-0 touch-manipulation sm:w-auto"
				onClick={onAddService}
			>
				<Plus className="size-4" aria-hidden />
				Guardar mi primer servicio
			</Button>
		</Card>
	);
}

const MOBILE_TABS: readonly (readonly [MobileTab, string])[] = [
	["history", "Historial"],
	["maintenance", "Mantenimiento"],
	["details", "Detalles"],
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
						tab === "maintenance" && urgentMaintenance.count > 0;
					return (
						<button
							key={tab}
							type="button"
							onClick={() => onTabChange(tab)}
							aria-current={active ? "page" : undefined}
							className={cn(
								"pressable inline-flex min-h-11 min-w-0 flex-auto touch-manipulation items-center justify-center gap-1.5 rounded-lg px-1.5 py-2.5 text-xs font-semibold active:scale-[0.97]",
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
	return (
		<Card className="gap-0 p-5 shadow-none">
			<h2 className="flex items-center gap-2 font-display text-base font-bold">
				<Store className="size-4 shrink-0 text-seal" aria-hidden />
				Talleres vinculados
			</h2>
			{list.length ? (
				<ul className="mt-3 divide-y text-sm">
					{withUniqueKeys(list, (w) => w.name).map(({ key, item: w }) => (
						<li className="py-2 wrap-anywhere first:pt-0 last:pb-0" key={key}>
							{w.name}
						</li>
					))}
				</ul>
			) : (
				<p className="mt-2 text-sm text-ink-3">Sin talleres vinculados</p>
			)}
		</Card>
	);
}

function OdometerReadingsCard({
	readings,
	page,
	onPageChange,
	onOpenKm,
}: {
	readings: NonNullable<OwnerVehicleDetail["odometer_readings"]>;
	page: number;
	onPageChange: (page: number) => void;
	onOpenKm: () => void;
}) {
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
			<div className="flex items-center justify-between gap-2">
				<h2 className="flex items-center gap-2 font-display text-base font-bold">
					<Gauge className="size-4 shrink-0 text-seal" aria-hidden />
					Lecturas de kilometraje
				</h2>
				<Button
					type="button"
					variant="ghost"
					size="sm"
					className="min-h-10 shrink-0 touch-manipulation px-2.5 text-xs text-seal sm:min-h-8"
					onClick={onOpenKm}
				>
					Actualizar
				</Button>
			</div>
			{readings.length ? (
				<Table className="mt-2">
					<TableBody>
						{withUniqueKeys(visibleReadings, (o) => `${o.read_at}-${o.km}`).map(
							({ key, item: o }) => (
								<TableRow key={key}>
									<TableCell className="pl-0 font-mono text-sm font-medium tabular-nums">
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
			) : (
				<p className="mt-2 text-sm text-ink-3">Sin lecturas</p>
			)}
			{readings.length > READINGS_PAGE_SIZE && (
				<nav
					aria-label="Paginación de lecturas de kilometraje"
					className="mt-3 flex items-center justify-between border-t pt-3"
				>
					<span className="text-xs text-ink-3 tabular-nums">
						Página {page} de {totalPages}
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
						hideTrigger
					/>
				</Suspense>
			)}
			{reportOpen && (
				<Suspense fallback={null}>
					<ResaleReport
						vehicleID={vehicleId}
						open={reportOpen}
						onOpenChange={onReportOpenChange}
						hideTrigger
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
		.join(" · ");

	return (
		<div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 md:grid-cols-[minmax(0,1fr)_310px] lg:grid-cols-[minmax(0,1fr)_360px]">
			<div className="min-w-0 space-y-5">
				<div
					className={cn(
						"space-y-4 sm:space-y-5",
						mobileTab === "history" ? "block" : "hidden md:block",
					)}
				>
					<OwnerHistory
						key={vehicleId}
						vehicleID={vehicleId}
						userID={userId}
						bodyType={vehicle.body_type}
						onAddService={() => onAddService("history")}
						onCorrect={onCorrect}
						onViewPart={onViewPart}
					/>
				</div>
			</div>

			<aside className="min-w-0 space-y-5 md:sticky md:top-20">
				<div
					className={cn(
						mobileTab === "maintenance" ? "block" : "hidden md:block",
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
						mobileTab === "details" ? "block" : "hidden md:block",
					)}
				>
					<LinkedWorkshopsCard workshops={vehicle.workshops} />
					<OdometerReadingsCard
						readings={readings}
						page={readingsPage}
						onPageChange={onReadingsPageChange}
						onOpenKm={onOpenKm}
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
	const { me } = OwnerLayout.useRouteContext();
	const { data: v } = useQuery(ownerVehicleQuery(id));
	const { data: historySummary } = useQuery(ownerHistoryQuery(id));
	const { data: maintenance } = useQuery(ownerMaintenanceQuery(id));
	const { escanear } = Route.useSearch();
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
	const [mobileTab, setMobileTab] = useState<MobileTab>("history");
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

	if (!v) {
		return (
			<main className="mx-auto max-w-7xl p-6 lg:p-8">
				<Skeleton className="h-32" aria-label="Cargando historial…" />
			</main>
		);
	}

	const manualOpen = serviceDialog.open || Boolean(escanear);
	const scanFirst = serviceDialog.scanFirst || Boolean(escanear);
	const totalHistory = v.history_count ?? historySummary?.unfiltered_total ?? 0;

	const handleManualOpenChange = (nextOpen: boolean) => {
		setServiceDialog((prev) => ({
			open: nextOpen,
			scanFirst: nextOpen ? prev.scanFirst : false,
		}));
		if (!nextOpen && escanear) {
			void navigate({ search: {}, replace: true });
		}
		if (!nextOpen && installQueuedRef.current) {
			installQueuedRef.current = false;
			setInstallOpen(true);
		}
	};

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
				totalHistory={totalHistory}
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
					description="Corregí la marca, el modelo, el año, la placa o el tipo. El historial no cambia."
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

			{totalHistory === 0 && (
				<FirstServiceBanner onAddService={() => openService("empty_state")} />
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
				records={partsMap.data?.records ?? historySummary?.records ?? []}
				onClose={() => setViewing(null)}
			/>
		</main>
	);
}

function KmDialog({
	open,
	warning,
	pending,
	onOpenChange,
	onSave,
}: {
	open: boolean;
	warning: string;
	pending: boolean;
	onOpenChange: (open: boolean) => void;
	onSave: (km: number) => Promise<unknown>;
}) {
	const form = useForm({
		mode: "onChange",
		resolver: zodResolver(z.object({ km: kmField(true) })),
		defaultValues: { km: "" },
	});
	const close = () => {
		form.reset();
		form.clearErrors();
		onOpenChange(false);
	};
	const submit = form.handleSubmit(async (values) => {
		form.clearErrors("root");
		try {
			await onSave(Number(values.km));
			close();
		} catch (error) {
			applyFormError(form, error, { toast: true });
		}
	});
	return (
		<FormDialog
			open={open}
			onOpenChange={(next) => {
				if (!next) close();
				else onOpenChange(true);
			}}
			title="Actualizar kilometraje"
			description="Anotá la lectura actual del odómetro."
			className="sm:max-w-lg"
		>
			<Form {...form}>
				<form onSubmit={submit} className="grid gap-5" noValidate>
					<RequiredLegend />
					<NumberField
						name="km"
						label="Kilometraje actual"
						suffix="km"
						min={0}
						step={1}
						autoFocus
						required
					/>
					{warning ? (
						<Alert>
							<AlertDescription>{warning}</AlertDescription>
						</Alert>
					) : null}
					<RootError />
					<DialogFooter>
						<FormActions className="w-full sm:col-span-1">
							<Button
								type="button"
								variant="outline"
								className="w-full sm:w-auto"
								onClick={close}
							>
								Cancelar
							</Button>
							<SubmitButton pending={pending}>Guardar</SubmitButton>
						</FormActions>
					</DialogFooter>
				</form>
			</Form>
		</FormDialog>
	);
}

const correctionSchema = z
	.object({
		reason: requiredText("Ingresá el motivo de la corrección"),
		summary: optionalText,
		date: optionalDateField(),
		km: kmField(false),
		editItems: z.boolean(),
		items: z.array(
			z.object({
				kind: z.enum(["trabajo", "pieza"]),
				description: z.string(),
				brand: optionalText.max(100, "Usá como máximo 100 caracteres"),
				price: moneyField(false),
			}),
		),
	})
	.superRefine((value, ctx) => {
		if (!value.editItems) return;
		value.items.forEach((item, index) => {
			if (!item.description.trim())
				ctx.addIssue({
					code: "custom",
					path: ["items", index, "description"],
					message: "Ingresá la descripción",
				});
		});
	});

function CorrectionDialog({
	open,
	record,
	pending,
	onOpenChange,
	onSave,
}: {
	open: boolean;
	record: HistoryRecord;
	pending: boolean;
	onOpenChange: (open: boolean) => void;
	onSave: (body: CorrectionBody) => Promise<unknown>;
}) {
	const form = useForm({
		mode: "onChange",
		resolver: zodResolver(correctionSchema),
		defaultValues: {
			reason: "",
			summary: "",
			date: "",
			km: "",
			editItems: false,
			items: record.items.map((item) => ({
				kind: item.kind === "pieza" ? ("pieza" as const) : ("trabajo" as const),
				description: item.description,
				brand: item.brand ?? "",
				price: item.price ?? "",
			})),
		},
	});
	const rows = useFieldArray({ control: form.control, name: "items" });
	const editItems = form.watch("editItems");
	const submit = form.handleSubmit(async (values) => {
		form.clearErrors("root");
		try {
			await onSave({
				history_record_id: record.id,
				reason: values.reason,
				changes: {
					...(values.summary.trim() ? { summary: values.summary.trim() } : {}),
					...(values.date ? { performed_on: values.date } : {}),
					...(values.km ? { odometer_km: Number(values.km) } : {}),
					...(values.editItems
						? {
								items: values.items.map(
									({ kind, description, brand, price }) => ({
										kind,
										description: description.trim(),
										...(brand ? { brand } : {}),
										...(price ? { price } : {}),
									}),
								),
							}
						: {}),
				},
			});
			toast.success("Corrección guardada");
			onOpenChange(false);
		} catch (error) {
			applyFormError(form, error, { toast: true });
		}
	});
	return (
		<FormDialog
			open={open}
			onOpenChange={onOpenChange}
			title="Corregir servicio"
			description="El motivo queda en el historial. Los demás campos solo se actualizan si los completás."
			className="max-h-[min(90dvh,42rem)] sm:max-w-xl"
		>
			<Form {...form}>
				<form onSubmit={submit} className="grid gap-5" noValidate>
					<RequiredLegend />
					<TextField
						name="reason"
						label="Motivo de la corrección"
						autoFocus
						required
					/>
					<TextField
						name="summary"
						label="Nuevo título del servicio"
						placeholder="Ej. Cambio de aceite y filtro"
						maxLength={200}
						optional
					/>
					<div className="grid gap-4 sm:grid-cols-2">
						<DateField name="date" label="Nueva fecha" optional />
						<NumberField
							name="km"
							label="Nuevo kilometraje"
							optional
							suffix="km"
							min={0}
							step={1}
						/>
					</div>
					<FormField
						control={form.control}
						name="editItems"
						render={({ field }) => (
							<FormItem className="flex flex-row items-center gap-2">
								<FormControl>
									<Checkbox
										checked={field.value}
										onCheckedChange={(checked) =>
											field.onChange(checked === true)
										}
									/>
								</FormControl>
								<FormLabel className="font-normal">Corregir ítems</FormLabel>
							</FormItem>
						)}
					/>
					{editItems && (
						<div className="grid gap-4">
							{rows.fields.map((row, index) => (
								<div
									key={row.id}
									className="grid gap-4 rounded-lg border bg-muted/20 p-3 sm:grid-cols-2 sm:items-end"
								>
									<TextField
										name={`items.${index}.description`}
										label="Descripción"
										required
									/>
									<TextField
										name={`items.${index}.brand`}
										label="Marca del repuesto"
										placeholder="Sin registrar"
										maxLength={100}
										optional
									/>
									<NumberField
										name={`items.${index}.price`}
										label="Precio"
										optional
										prefix="$"
										min={0}
										step="0.01"
									/>
									<Button
										type="button"
										variant="outline"
										className="w-full sm:w-auto"
										onClick={() => rows.remove(index)}
									>
										Quitar
									</Button>
								</div>
							))}
							<Button
								type="button"
								variant="outline"
								className="w-full sm:w-auto"
								onClick={() =>
									rows.append({
										kind: "trabajo",
										description: "",
										brand: "",
										price: "",
									})
								}
							>
								Agregar ítem
							</Button>
						</div>
					)}
					<RootError />
					<DialogFooter>
						<FormActions className="w-full">
							<Button
								type="button"
								variant="outline"
								className="w-full sm:w-auto"
								onClick={() => onOpenChange(false)}
							>
								Cancelar
							</Button>
							<SubmitButton pending={pending}>Guardar</SubmitButton>
						</FormActions>
					</DialogFooter>
				</form>
			</Form>
		</FormDialog>
	);
}
