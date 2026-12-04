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
	Wallet,
} from "lucide-react";
import {
	lazy,
	Suspense,
	useCallback,
	useEffect,
	useMemo,
	useState,
} from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { PartDialog } from "@/components/kilora/car-anatomy";
import {
	applyFormError,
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
import {
	canOfferInstall,
	InstallAppDialog,
} from "@/components/kilora/install-app-dialog";
import { OwnerHistory } from "@/components/kilora/owner-history";
import { OwnerLastServices } from "@/components/kilora/owner-last-services";
import { OwnerMaintenanceCard } from "@/components/kilora/owner-maintenance";
import { OwnerVehicleDialog } from "@/components/kilora/owner-vehicle-dialog";
import { OwnerVehicleRemoval } from "@/components/kilora/owner-vehicle-removal";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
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
import { date, day, km as formatKm, money, plural } from "@/lib/format";
import {
	ownerActions,
	ownerHistoryQuery,
	ownerMaintenanceQuery,
	ownerPartsMapQuery,
	ownerVehicleQuery,
	useOwnerMutation,
} from "@/lib/owner";
import { useListPage } from "@/lib/pagination";
import type { PartKey } from "@/lib/part-catalog";
import { type ServiceDialogEntry, trackOwnerEvent } from "@/lib/product-events";
import { installOfferDismissed, useInstallSupport } from "@/lib/pwa";
import { cn } from "@/lib/utils";
import {
	consumePendingAddService,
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

const isFinePointer = () =>
	typeof window !== "undefined" && window.matchMedia("(pointer: fine)").matches;

// Mapa 3D oculto por ahora; poner en true para mostrarlo de nuevo.
const SHOW_3D_MAP = false;

type HistoryRecord = components["schemas"]["HistoryRecord"];
type CorrectionBody = Parameters<typeof ownerActions.correction>[1];
const READINGS_PAGE_SIZE = 8;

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
	loader: async ({ context, params }) => {
		try {
			const [history, vehicle, maintenance] = await Promise.all([
				context.queryClient.ensureQueryData(
					ownerHistoryQuery(params.vehicleId),
				),
				context.queryClient.ensureQueryData(
					ownerVehicleQuery(params.vehicleId),
				),
				context.queryClient.ensureQueryData(
					ownerMaintenanceQuery(params.vehicleId),
				),
			]);
			return { history, vehicle, maintenance };
		} catch (error) {
			// Vehículo borrado, de otra cuenta o enlace viejo: 404 amable, no un error.
			if (isNotFound(error)) throw notFound();
			throw error;
		}
	},
	validateSearch: (search: Record<string, unknown>): { escanear?: true } =>
		search.escanear === true || search.escanear === "true"
			? { escanear: true }
			: {},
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

function Page() {
	const { vehicleId: id } = Route.useParams();
	const { me } = OwnerLayout.useRouteContext();
	const initial = Route.useLoaderData();
	const { data: v } = useQuery({
		...ownerVehicleQuery(id),
		initialData: initial.vehicle,
	});
	const { data: historySummary } = useQuery({
		...ownerHistoryQuery(id),
		initialData: initial.history,
	});
	const { data: maintenance } = useQuery({
		...ownerMaintenanceQuery(id),
		initialData: initial.maintenance,
	});
	const [manualOpen, setManualOpen] = useState(false);
	const [scanFirst, setScanFirst] = useState(false);
	const [installQueued, setInstallQueued] = useState(false);
	const [installOpen, setInstallOpen] = useState(false);
	const installSupport = useInstallSupport();
	const { escanear } = Route.useSearch();
	const navigate = Route.useNavigate();
	const [kmOpen, setKmOpen] = useState(false);
	const [shareOpen, setShareOpen] = useState(false);
	const [reportOpen, setReportOpen] = useState(false);
	const [vehicleOpen, setVehicleOpen] = useState(false);
	const [mobileTab, setMobileTab] = useState<
		"history" | "maintenance" | "details"
	>("history");
	const [warning, setWarning] = useState("");
	const [editing, setEditing] = useState<HistoryRecord | null>(null);
	const [viewing, setViewing] = useState<{
		part: PartKey;
		record: HistoryRecord;
	} | null>(null);
	const partsMap = useQuery({
		...ownerPartsMapQuery(id),
		enabled: SHOW_3D_MAP || Boolean(viewing),
	});
	const { page: readingsPage, setPage: setReadingsPage } = useListPage(id);

	const openService = useCallback(
		(entry: ServiceDialogEntry) => {
			trackOwnerEvent({
				name: "service_dialog.opened",
				vehicle_id: id,
				entry,
			});
			setScanFirst(entry === "home_screen");
			setManualOpen(true);
		},
		[id],
	);

	useEffect(() => {
		if (!escanear) return;
		openService("home_screen");
		void navigate({ search: {}, replace: true });
	}, [escanear, openService, navigate]);

	useEffect(() => {
		if (manualOpen || !installQueued) return;
		setInstallQueued(false);
		setInstallOpen(true);
	}, [manualOpen, installQueued]);

	useEffect(() => {
		if (consumePendingAddService(id)) {
			openService("shortcut");
		}
		const onAddService = () => openService("shortcut");
		window.addEventListener(OWNER_ADD_SERVICE_EVENT, onAddService);
		return () =>
			window.removeEventListener(OWNER_ADD_SERVICE_EVENT, onAddService);
	}, [id, openService]);

	const manual = useOwnerMutation(
		(body: Parameters<typeof ownerActions.manual>[1]) =>
			ownerActions.manual(id, body),
		{
			invalidateKeys: [
				["owner", "history", id],
				["owner", "vehicle", id],
				["owner", "maintenance", id],
				["owner", "vehicles"],
			],
		},
	);
	const km = useOwnerMutation((n: number) => ownerActions.odometer(id, n), {
		invalidateKeys: [
			["owner", "vehicle", id],
			["owner", "maintenance", id],
			["owner", "vehicles"],
		],
	});
	const updateVehicle = useOwnerMutation(
		(body: Parameters<typeof ownerActions.update>[1]) =>
			ownerActions.update(id, body),
		{
			invalidateKeys: [
				["owner", "vehicle", id],
				["owner", "history", id],
				["owner", "vehicles"],
			],
		},
	);
	const bodyType = useOwnerMutation(
		(type: Parameters<typeof ownerActions.bodyType>[1]) =>
			ownerActions.bodyType(id, type),
		{
			invalidateKeys: [
				["owner", "vehicle", id],
				["owner", "vehicles"],
			],
		},
	);
	const correction = useOwnerMutation(
		(body: Parameters<typeof ownerActions.correction>[1]) =>
			ownerActions.correction(id, body),
		{
			invalidateKeys: [
				["owner", "history", id],
				["owner", "vehicle", id],
				["owner", "maintenance", id],
				["owner", "vehicles"],
			],
		},
	);

	const spending = v?.spending;
	const urgentMaintenance = useMemo(() => {
		const items = maintenance?.items ?? [];
		let count = 0;
		let hasOverdue = false;
		for (const item of items) {
			if (item.status === "vencido") {
				count += 1;
				hasOverdue = true;
			} else if (item.status === "proximo") {
				count += 1;
			}
		}
		return { count, hasOverdue };
	}, [maintenance]);

	if (!v)
		return (
			<main className="mx-auto max-w-7xl p-6 lg:p-8">
				<Skeleton className="h-32" aria-label="Cargando historial…" />
			</main>
		);
	const readings = v.odometer_readings ?? [];
	const readingsPages = Math.max(
		1,
		Math.ceil(readings.length / READINGS_PAGE_SIZE),
	);
	const visibleReadings = readings.slice(
		(readingsPage - 1) * READINGS_PAGE_SIZE,
		readingsPage * READINGS_PAGE_SIZE,
	);
	const totalHistory =
		v.history_count ??
		historySummary?.unfiltered_total ??
		initial.history.unfiltered_total;
	return (
		<main className="mx-auto max-w-7xl space-y-4 px-4 py-4 pb-[calc(8.5rem+env(safe-area-inset-bottom,0px))] sm:space-y-6 sm:px-6 sm:py-8 md:pb-12 lg:px-8">
			<Link
				to="/mis-vehiculos"
				className="inline-flex min-h-10 touch-manipulation items-center gap-1.5 py-1.5 text-sm font-medium text-seal hover:underline sm:min-h-0 sm:py-0"
			>
				<ArrowLeft className="size-4" aria-hidden />
				Mis vehículos
			</Link>

			<header className="rounded-2xl bg-foreground p-4 text-background sm:p-6">
				<div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
					<div className="min-w-0">
						<div className="flex flex-wrap items-center gap-2.5">
							<span className="inline-flex max-w-full items-center rounded-md bg-background/15 px-2.5 py-0.5 font-mono text-xs tracking-[0.14em] uppercase wrap-anywhere">
								{v.plate || "Sin placa"}
							</span>
							<span className="text-xs text-background/70 tabular-nums">
								{plural(totalHistory, "registro", "registros")}
							</span>
						</div>
						<div className="mt-2 flex items-start gap-2">
							<h1 className="min-w-0 font-display text-2xl leading-tight font-bold wrap-anywhere sm:text-3xl">
								{v.make} {v.model} {v.year}
							</h1>
							<Button
								type="button"
								variant="ghost"
								size="icon"
								aria-label="Editar datos del vehículo"
								title="Editar datos del vehículo"
								className="size-10 shrink-0 touch-manipulation text-background/80 hover:bg-background/15 hover:text-background sm:size-9"
								onClick={() => setVehicleOpen(true)}
							>
								<Pencil aria-hidden />
							</Button>
						</div>
						<button
							type="button"
							onClick={() => setKmOpen(true)}
							className="mt-3 flex min-h-11 w-full touch-manipulation items-center justify-between gap-3 rounded-xl bg-background/12 px-3.5 py-2 text-left text-sm transition-colors hover:bg-background/20 sm:inline-flex sm:min-h-10 sm:w-auto"
						>
							<span className="flex min-w-0 items-center gap-2 font-medium tabular-nums">
								<Gauge className="size-4 shrink-0 opacity-80" aria-hidden />
								{formatKm(v.last_odometer_km)}
							</span>
							<span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-background/80">
								<Pencil className="size-3" aria-hidden />
								Actualizar
							</span>
						</button>
					</div>

					<div className="hidden shrink-0 flex-wrap items-center gap-2 lg:flex">
						<Button
							type="button"
							variant="outline"
							className="border-background/25 bg-background/10 text-background hover:bg-background/20 hover:text-background"
							onClick={() => setShareOpen(true)}
						>
							<Share2 />
							Compartir con mi mecánico
						</Button>
						<Button
							type="button"
							variant="outline"
							className="border-background/25 bg-background/10 text-background hover:bg-background/20 hover:text-background"
							onClick={() => setReportOpen(true)}
						>
							<FileText />
							Reporte para venta
						</Button>
						<Button
							type="button"
							className="bg-background text-foreground hover:bg-background/90"
							onClick={() => openService("header")}
						>
							<Plus />
							Agregar servicio
						</Button>
					</div>
				</div>
			</header>

			<div className="flex items-center gap-2 sm:flex-wrap lg:hidden">
				<Button
					type="button"
					className="h-11 flex-1 touch-manipulation text-sm font-medium sm:h-10 sm:flex-none"
					onClick={() => openService("header")}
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
						<DropdownMenuItem onSelect={() => setShareOpen(true)}>
							<Share2 className="size-4" />
							Compartir con mi mecánico
						</DropdownMenuItem>
						<DropdownMenuItem onSelect={() => setReportOpen(true)}>
							<FileText className="size-4" />
							Reporte para venta
						</DropdownMenuItem>
					</DropdownMenuContent>
				</DropdownMenu>
				<Button
					type="button"
					variant="outline"
					className="hidden sm:inline-flex"
					onClick={() => setShareOpen(true)}
				>
					<Share2 />
					Compartir con mi mecánico
				</Button>
				<Button
					type="button"
					variant="outline"
					className="hidden sm:inline-flex"
					onClick={() => setReportOpen(true)}
				>
					<FileText />
					Reporte para venta
				</Button>
			</div>

			{shareOpen && (
				<Suspense fallback={null}>
					<MechanicShare
						vehicleID={id}
						open={shareOpen}
						onOpenChange={setShareOpen}
						hideTrigger
					/>
				</Suspense>
			)}
			{reportOpen && (
				<Suspense fallback={null}>
					<ResaleReport
						vehicleID={id}
						open={reportOpen}
						onOpenChange={setReportOpen}
						hideTrigger
					/>
				</Suspense>
			)}

			{vehicleOpen && (
				<OwnerVehicleDialog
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
						onOpenChange={setManualOpen}
						onSave={async (body) => {
							const firstService = totalHistory === 0;
							await manual.mutateAsync(body);
							if (
								firstService &&
								canOfferInstall(installSupport) &&
								!installOfferDismissed()
							) {
								setInstallQueued(true);
							}
						}}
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
				onSave={async (value) => {
					const result = await km.mutateAsync(value);
					if (result.warning) setWarning(result.warning);
					setReadingsPage(1);
					toast.success("Kilometraje actualizado");
				}}
			/>
			{warning && !kmOpen && (
				<Alert>
					<AlertDescription>{warning}</AlertDescription>
				</Alert>
			)}

			{totalHistory === 0 && (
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
								Paso siguiente: guardá tu primer servicio (foto de recibo o a
								mano en 30 segundos)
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
						onClick={() => openService("empty_state")}
					>
						<Plus className="size-4" aria-hidden />
						Guardar mi primer servicio
					</Button>
				</Card>
			)}

			<nav
				aria-label="Secciones del vehículo"
				className="sticky top-14 z-30 -mx-4 border-y bg-background/95 px-4 py-2 backdrop-blur-md md:hidden"
			>
				<div className="grid grid-cols-3 rounded-xl bg-muted p-1">
					{(
						[
							["history", "Historial"],
							["maintenance", "Mantenimiento"],
							["details", "Detalles"],
						] as const
					).map(([tab, label]) => {
						const active = mobileTab === tab;
						const showMaintenanceBadge =
							tab === "maintenance" && urgentMaintenance.count > 0;
						return (
							<button
								key={tab}
								type="button"
								onClick={() => setMobileTab(tab)}
								aria-current={active ? "page" : undefined}
								className={cn(
									"inline-flex min-h-11 touch-manipulation items-center justify-center gap-1.5 rounded-lg px-2 py-2.5 text-xs font-semibold transition-colors",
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

			{SHOW_3D_MAP &&
				(partsMap.data ? (
					<Suspense
						fallback={
							<Skeleton
								className="h-80 rounded-xl"
								aria-label="Cargando mapa…"
							/>
						}
					>
						<CarPartsMap
							records={partsMap.data.records}
							currentKm={v.last_odometer_km}
							bodyType={v.body_type}
							onBodyTypeChange={async (type) => {
								await bodyType.mutateAsync(type);
								toast.success("Tipo de vehículo actualizado");
							}}
						/>
					</Suspense>
				) : (
					<Skeleton className="h-80 rounded-xl" aria-label="Cargando mapa…" />
				))}

			<div className="grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_310px] lg:grid-cols-[minmax(0,1fr)_360px]">
				<div className="min-w-0 space-y-6">
					<div
						className={cn(
							mobileTab === "maintenance" ? "block" : "hidden md:block",
						)}
					>
						<OwnerLastServices
							vehicleID={id}
							onAddService={() => openService("last_services")}
						/>
					</div>
					<div
						className={cn(
							"space-y-4 sm:space-y-5",
							mobileTab === "history" ? "block" : "hidden md:block",
						)}
					>
						{spending && spending.priced_count > 0 && (
							<Card className="gap-3 p-4 shadow-none sm:p-5">
								<div className="flex flex-wrap items-center justify-between gap-2">
									<h2 className="flex items-center gap-2 text-sm font-bold">
										<Wallet className="size-4 text-seal" aria-hidden />
										Resumen de gastos
									</h2>
									<span className="text-xs text-ink-3 tabular-nums">
										{plural(
											spending.priced_count,
											"servicio con monto",
											"servicios con monto",
										)}
									</span>
								</div>
								<dl className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2">
									<div className="min-w-0 rounded-lg bg-muted/60 px-3 py-2.5">
										<dt className="text-[11px] font-medium text-ink-3">
											Año {spending.year}
										</dt>
										<dd className="mt-0.5 font-display text-lg font-bold tabular-nums sm:text-xl">
											{money(spending.year_total)}
										</dd>
									</div>
									<div className="min-w-0 rounded-lg bg-muted/60 px-3 py-2.5">
										<dt className="text-[11px] font-medium text-ink-3">
											Total histórico
										</dt>
										<dd className="mt-0.5 font-display text-lg font-bold tabular-nums sm:text-xl">
											{money(spending.all_total)}
										</dd>
									</div>
								</dl>
							</Card>
						)}
						<OwnerHistory
							key={id}
							vehicleID={id}
							userID={me.user.id}
							bodyType={v.body_type}
							initialHistory={initial.history}
							onAddService={() => openService("history")}
							onCorrect={setEditing}
							onViewPart={(part, record) => setViewing({ part, record })}
						/>
					</div>
				</div>

				<aside className="space-y-5 md:sticky md:top-20">
					<div
						className={cn(
							mobileTab === "maintenance" ? "block" : "hidden md:block",
						)}
					>
						<OwnerMaintenanceCard
							vehicleID={id}
							email={me.user.email}
							emailsAllowed={me.user.maintenance_emails_enabled}
							onUpdateKm={() => setKmOpen(true)}
							onAddService={() => openService("maintenance")}
						/>
					</div>
					<div
						className={cn(
							"space-y-4 sm:space-y-5",
							mobileTab === "details" ? "block" : "hidden md:block",
						)}
					>
						<Card className="gap-0 p-5 shadow-none">
							<h2 className="flex items-center gap-2 text-sm font-bold">
								<Store className="size-4 text-ink-3" aria-hidden />
								Talleres vinculados
							</h2>
							{(v.workshops || []).length ? (
								<ul className="mt-3 divide-y text-sm">
									{withUniqueKeys(v.workshops ?? [], (w) => w.name).map(
										({ key, item: w }) => (
											<li
												className="py-2 wrap-anywhere first:pt-0 last:pb-0"
												key={key}
											>
												{w.name}
											</li>
										),
									)}
								</ul>
							) : (
								<p className="mt-2 text-sm text-ink-3">
									Sin talleres vinculados
								</p>
							)}
						</Card>
						<Card className="gap-0 p-5 shadow-none">
							<div className="flex items-center justify-between gap-2">
								<h2 className="flex items-center gap-2 text-sm font-bold">
									<Gauge className="size-4 shrink-0 text-ink-3" aria-hidden />
									Lecturas de kilometraje
								</h2>
								<Button
									type="button"
									variant="ghost"
									size="sm"
									className="min-h-10 shrink-0 touch-manipulation px-2.5 text-xs text-seal sm:min-h-8"
									onClick={() => setKmOpen(true)}
								>
									Actualizar
								</Button>
							</div>
							{readings.length ? (
								<Table className="mt-2">
									<TableBody>
										{withUniqueKeys(
											visibleReadings,
											(o) => `${o.read_at}-${o.km}`,
										).map(({ key, item: o }) => (
											<TableRow key={key}>
												<TableCell className="pl-0 font-mono text-sm font-medium tabular-nums">
													{formatKm(o.km)}
												</TableCell>
												<TableCell className="pr-0 text-right text-xs text-ink-3 tabular-nums">
													{date(o.read_at)}
												</TableCell>
											</TableRow>
										))}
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
										Página {readingsPage} de {readingsPages}
									</span>
									<div className="flex items-center gap-1.5">
										<Button
											type="button"
											variant="outline"
											size="icon-sm"
											className="min-h-10 min-w-10 touch-manipulation sm:size-8 sm:min-h-0 sm:min-w-0"
											aria-label="Lecturas anteriores"
											disabled={readingsPage <= 1}
											onClick={() => setReadingsPage(readingsPage - 1)}
										>
											<ChevronLeft className="size-4" />
										</Button>
										<Button
											type="button"
											variant="outline"
											size="icon-sm"
											className="min-h-10 min-w-10 touch-manipulation sm:size-8 sm:min-h-0 sm:min-w-0"
											aria-label="Siguientes lecturas"
											disabled={readingsPage >= readingsPages}
											onClick={() => setReadingsPage(readingsPage + 1)}
										>
											<ChevronRight className="size-4" />
										</Button>
									</div>
								</nav>
							)}
						</Card>
						{v.removal && (
							<OwnerVehicleRemoval
								vehicleID={id}
								removal={v.removal}
								name={[v.make, v.model, v.year, v.plate]
									.filter(Boolean)
									.join(" · ")}
							/>
						)}
					</div>
				</aside>
			</div>
			{editing && (
				<CorrectionDialog
					record={editing}
					pending={correction.isPending}
					onOpenChange={(open) => {
						if (!open) setEditing(null);
					}}
					onSave={(body) => correction.mutateAsync(body)}
				/>
			)}
			<PartDialog
				part={viewing?.part ?? null}
				bodyType={v.body_type}
				onOpenChange={(open) => !open && setViewing(null)}
				subtitle={
					viewing &&
					[
						day(viewing.record.performed_on),
						viewing.record.workshop_name,
						viewing.record.odometer_km != null
							? formatKm(viewing.record.odometer_km)
							: null,
					]
						.filter(Boolean)
						.join(" · ")
				}
			>
				{viewing && (
					<PartHistory
						part={viewing.part}
						records={partsMap.data?.records ?? initial.history.records}
					/>
				)}
			</PartDialog>
		</main>
	);
}

function allowDatePopover(event: {
	preventDefault: () => void;
	target: EventTarget | null;
}) {
	const target = event.target;
	if (
		target instanceof Element &&
		target.closest("[data-slot=popover-content]")
	) {
		event.preventDefault();
	}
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
		<Dialog
			open={open}
			onOpenChange={(next) => {
				if (!next) close();
				else onOpenChange(true);
			}}
		>
			<DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
				<DialogHeader className="pr-8">
					<DialogTitle>Actualizar kilometraje</DialogTitle>
					<DialogDescription>
						Anotá la lectura actual del odómetro.
					</DialogDescription>
				</DialogHeader>
				<Form {...form}>
					<form onSubmit={submit} className="grid gap-5" noValidate>
						<RequiredLegend />
						<NumberField
							name="km"
							label="Kilometraje actual"
							suffix="km"
							min={0}
							step={1}
							autoFocus={isFinePointer()}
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
			</DialogContent>
		</Dialog>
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
	record,
	pending,
	onOpenChange,
	onSave,
}: {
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
		<Dialog open onOpenChange={onOpenChange}>
			<DialogContent
				className="max-h-[min(90dvh,42rem)] overflow-y-auto sm:max-w-xl"
				onInteractOutside={allowDatePopover}
			>
				<DialogHeader>
					<DialogTitle>Corregir servicio</DialogTitle>
					<DialogDescription>
						El motivo queda en el historial. Los demás campos solo se actualizan
						si los completás.
					</DialogDescription>
				</DialogHeader>
				<Form {...form}>
					<form onSubmit={submit} className="grid gap-5" noValidate>
						<RequiredLegend />
						<TextField
							name="reason"
							label="Motivo de la corrección"
							autoFocus={isFinePointer()}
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
			</DialogContent>
		</Dialog>
	);
}
