import type { components } from "@kilora/contracts";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Car, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import {
	type DateRange,
	DateRangeFilter,
} from "@/components/kilora/date-range-filter";
import { ClearFilters, FacetFilter } from "@/components/kilora/facet-filter";
import { FormDialog } from "@/components/kilora/form-dialog";
import { ListPagination } from "@/components/kilora/list-pagination";
import { QueryContent } from "@/components/kilora/query-content";
import { SortableHead, useTableSort } from "@/components/kilora/sortable-table";
import { VehicleForm } from "@/components/kilora/vehicle-form";
import {
	EmptyState,
	ListToolbar,
	Missing,
	PageBody,
	PageHeader,
	Plate,
	VehicleStatusBadge,
} from "@/components/kilora/workshop-ui";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SearchInput } from "@/components/ui/search-input";
import { Skeleton } from "@/components/ui/skeleton";
import {
	Table,
	TableBody,
	TableCell,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import {
	unlessFailed,
	useCanWriteWorkshop,
	useWorkshopId,
} from "@/features/taller/session";
import { vehiclesPageQuery } from "@/features/taller/vehicles";
import { km, number, phone, shortDate } from "@/lib/format";
import { LIST_PAGE_SIZE } from "@/lib/pagination";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { cn } from "@/lib/utils";

type VStatus = Exclude<components["schemas"]["VehicleStatus"], "archivado">;
const vStatusValues: VStatus[] = ["provisional", "vinculado"];

export const Route = createFileRoute("/taller/vehiculos/")({
	validateSearch: (
		search: Record<string, unknown>,
	): {
		q?: string;
		estado?: string;
		desde?: string;
		hasta?: string;
		pagina?: number;
	} => {
		const values = String(search.estado ?? "")
			.split(",")
			.filter((v): v is VStatus => vStatusValues.includes(v as VStatus));
		const day = (v: unknown) =>
			typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined;
		const q =
			typeof search.q === "string" && search.q.trim() ? search.q : undefined;
		const rawPage = Number(search.pagina);
		const pagina =
			Number.isInteger(rawPage) && rawPage > 1 ? rawPage : undefined;
		return {
			q,
			estado: values.length ? values.join(",") : undefined,
			desde: day(search.desde),
			hasta: day(search.hasta),
			pagina,
		};
	},
	loaderDeps: ({ search: { q, estado, desde, hasta, pagina } }) => ({
		q,
		estado,
		desde,
		hasta,
		pagina,
	}),
	loader: async ({ context, deps }) => {
		const workshopID = context.me.memberships[0].workshop_id;
		const statuses = (deps.estado ? deps.estado.split(",") : []) as VStatus[];
		const offset = ((deps.pagina ?? 1) - 1) * LIST_PAGE_SIZE;
		const normalizedQ = (deps.q ?? "")
			.trim()
			.toLowerCase()
			.replace(/[\s-]/g, "");
		await unlessFailed(
			context.queryClient.ensureQueryData(
				vehiclesPageQuery(workshopID, normalizedQ, statuses, offset, {
					from: deps.desde,
					to: deps.hasta,
				}),
			),
		);
	},
	component: VehiclesPage,
});

const statusOptions: { value: VStatus; label: string; dot: string }[] = [
	{ value: "provisional", label: "Provisional", dot: "bg-ink-3" },
	{ value: "vinculado", label: "Vinculado", dot: "bg-seal" },
];

type VehicleRow = components["schemas"]["Vehicle"];
type VehicleSortKey =
	| "plate"
	| "vehicle"
	| "customer"
	| "km"
	| "status"
	| "activity";

function VehicleStatusTabs({
	statuses,
	counts,
	onSelect,
}: {
	statuses: VStatus[];
	counts?: Record<string, number>;
	onSelect: (values: VStatus[]) => void;
}) {
	const totalCounts = counts
		? statusOptions.reduce((sum, o) => sum + (counts[o.value] ?? 0), 0)
		: undefined;

	return (
		<div
			role="tablist"
			aria-label="Filtrar vehículos por estado"
			className="flex gap-1.5 overflow-x-auto border-b px-4 py-2.5"
		>
			<button
				type="button"
				role="tab"
				aria-selected={statuses.length === 0}
				onClick={() => onSelect([])}
				className={cn(
					"inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
					statuses.length === 0
						? "border-seal bg-seal-soft text-seal"
						: "bg-card text-ink-2 hover:bg-secondary",
				)}
			>
				Todos
				{totalCounts !== undefined && (
					<span className="font-mono text-[11px] opacity-80 tabular-nums">
						{number(totalCounts)}
					</span>
				)}
			</button>
			{statusOptions.map((o) => {
				const active = statuses.length === 1 && statuses[0] === o.value;
				return (
					<button
						key={o.value}
						type="button"
						role="tab"
						aria-selected={active}
						onClick={() => onSelect(active ? [] : [o.value])}
						className={cn(
							"inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
							active
								? "border-seal bg-seal-soft text-seal"
								: "bg-card text-ink-2 hover:bg-secondary",
						)}
					>
						<span className={cn("size-2 rounded-full", o.dot)} />
						{o.label}
						<span className="font-mono text-[11px] opacity-80 tabular-nums">
							{number(counts?.[o.value] ?? 0)}
						</span>
					</button>
				);
			})}
		</div>
	);
}

function VehiclesMobileList({ rows }: { rows: VehicleRow[] }) {
	return (
		<ul className="divide-y md:hidden" aria-label="Vehículos">
			{rows.map((v) => (
				<li key={v.id}>
					<Link
						to="/taller/vehiculos/$vehicleId"
						params={{ vehicleId: v.id }}
						className="pressable block space-y-2 px-4 py-3.5 hover:bg-secondary/40 active:bg-secondary/60"
					>
						<div className="flex items-center justify-between gap-2">
							<Plate value={v.plate} />
							<span className="shrink-0">
								<VehicleStatusBadge status={v.status} />
							</span>
						</div>
						<p
							className="truncate text-[14px] font-semibold"
							title={[v.make, v.model, v.year].filter(Boolean).join(" ")}
						>
							{v.make} {v.model}
							{v.year ? (
								<span className="ml-1.5 font-normal text-ink-3">{v.year}</span>
							) : null}
						</p>
						<div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-ink-3">
							<span
								className="truncate"
								title={v.customer?.full_name || "Sin cliente"}
							>
								{v.customer?.full_name || "Sin cliente"}
							</span>
							<span className="shrink-0 font-mono tabular-nums">
								{v.last_odometer_km != null
									? `${km(v.last_odometer_km)} · `
									: ""}
								{shortDate(v.last_activity_at)}
							</span>
						</div>
					</Link>
				</li>
			))}
		</ul>
	);
}

function VehiclesDesktopTable({
	rows,
	sort,
	onSort,
	statuses,
	counts,
	onStatusesChange,
	onSelectVehicle,
}: {
	rows: VehicleRow[];
	sort: { key: VehicleSortKey; dir: "asc" | "desc" } | null;
	onSort: (key: VehicleSortKey) => void;
	statuses: VStatus[];
	counts?: Record<string, number>;
	onStatusesChange: (values: VStatus[]) => void;
	onSelectVehicle: (vehicleId: string) => void;
}) {
	return (
		<div className="hidden md:block">
			<Table>
				<TableHeader>
					<TableRow className="bg-secondary/40 hover:bg-secondary/40">
						<SortableHead
							sortKey="plate"
							sort={sort}
							onSort={onSort}
							className="pl-4"
						>
							Placa
						</SortableHead>
						<SortableHead sortKey="vehicle" sort={sort} onSort={onSort}>
							Vehículo
						</SortableHead>
						<SortableHead sortKey="customer" sort={sort} onSort={onSort}>
							Cliente
						</SortableHead>
						<SortableHead
							sortKey="km"
							sort={sort}
							onSort={onSort}
							className="text-right"
							align="right"
						>
							Kilometraje
						</SortableHead>
						<SortableHead
							sortKey="activity"
							sort={sort}
							onSort={onSort}
							className="hidden text-right lg:table-cell"
							align="right"
						>
							Última actividad
						</SortableHead>
						<SortableHead
							sortKey="status"
							sort={sort}
							onSort={onSort}
							className="pr-4"
							filter={
								<FacetFilter
									compact
									label="Estado"
									selected={statuses}
									onChange={onStatusesChange}
									options={statusOptions.map((o) => ({
										...o,
										count: counts?.[o.value] ?? 0,
									}))}
								/>
							}
						>
							Estado
						</SortableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{rows.map((v) => (
						<TableRow
							key={v.id}
							className="cursor-pointer"
							onClick={() => onSelectVehicle(v.id)}
						>
							<TableCell className="pl-4">
								<Link
									to="/taller/vehiculos/$vehicleId"
									params={{ vehicleId: v.id }}
									onClick={(e) => e.stopPropagation()}
									className="rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
								>
									<Plate value={v.plate} />
								</Link>
							</TableCell>
							<TableCell>
								<p
									className="max-w-[220px] truncate text-[13px] font-medium"
									title={`${v.make} ${v.model}`}
								>
									{v.make} {v.model}
								</p>
								{v.year ? <p className="text-xs text-ink-3">{v.year}</p> : null}
							</TableCell>
							<TableCell>
								<p
									className="max-w-[220px] truncate text-[13px]"
									title={v.customer?.full_name}
								>
									{v.customer ? (
										<Link
											to="/taller/clientes/$customerId"
											params={{ customerId: v.customer.id }}
											onClick={(e) => e.stopPropagation()}
											className="hover:underline"
										>
											{v.customer.full_name}
										</Link>
									) : (
										<Missing>Sin cliente</Missing>
									)}
								</p>
								<p className="font-mono text-xs text-ink-3 tabular-nums">
									{phone(v.customer?.phone)}
								</p>
							</TableCell>
							<TableCell className="text-right font-mono text-[12.5px] tabular-nums">
								{v.last_odometer_km != null ? (
									km(v.last_odometer_km)
								) : (
									<Missing />
								)}
							</TableCell>
							<TableCell className="hidden text-right text-[12.5px] text-ink-3 tabular-nums lg:table-cell">
								{shortDate(v.last_activity_at)}
							</TableCell>
							<TableCell className="pr-4">
								<VehicleStatusBadge status={v.status} />
							</TableCell>
						</TableRow>
					))}
				</TableBody>
			</Table>
		</div>
	);
}

function VehiclesPage() {
	const workshopID = useWorkshopId();
	const canWrite = useCanWriteWorkshop();
	const navigate = useNavigate({ from: "/taller/vehiculos/" });
	const { q: urlQ, estado, desde, hasta, pagina } = Route.useSearch();
	const [query, setQuery] = useState(urlQ ?? "");
	const debouncedQuery = useDebouncedValue(query, 250);
	const statuses = (estado ? estado.split(",") : []) as VStatus[];
	const range: DateRange = { from: desde, to: hasta };
	const page = pagina ?? 1;
	const offset = (page - 1) * LIST_PAGE_SIZE;
	const [open, setOpen] = useState(false);
	const q = debouncedQuery.trim().toLowerCase().replace(/[\s-]/g, "");

	useEffect(() => {
		setQuery(urlQ ?? "");
	}, [urlQ]);

	useEffect(() => {
		const nextQ = debouncedQuery.trim() || undefined;
		if (nextQ === urlQ) return;
		void navigate({
			search: (prev) => ({ ...prev, q: nextQ, pagina: undefined }),
			replace: true,
		});
	}, [debouncedQuery, urlQ, navigate]);

	const setPage = (nextPage: number) =>
		void navigate({
			search: (prev) => ({
				...prev,
				pagina: nextPage > 1 ? nextPage : undefined,
			}),
			replace: true,
		});
	const setStatuses = (values: VStatus[]) =>
		void navigate({
			search: (prev) => ({
				...prev,
				estado: values.length ? values.join(",") : undefined,
				pagina: undefined,
			}),
			replace: true,
		});
	const setRange = (next: DateRange) =>
		void navigate({
			search: (prev) => ({
				...prev,
				desde: next.from,
				hasta: next.to,
				pagina: undefined,
			}),
			replace: true,
		});

	const { data, isLoading, error, isFetching } = useQuery({
		...vehiclesPageQuery(workshopID, q, statuses, offset, range),
		placeholderData: keepPreviousData,
		enabled: !!workshopID,
	});
	const { rows, sort, toggle } = useTableSort(data?.items ?? [], {
		plate: (v) => v.plate,
		vehicle: (v) => `${v.make} ${v.model} ${v.year ?? ""}`,
		customer: (v) => v.customer?.full_name.toLowerCase(),
		km: (v) => v.last_odometer_km,
		status: (v) => v.status,
		activity: (v) => v.last_activity_at,
	});
	const filtering = !!q || statuses.length > 0 || !!range.from || !!range.to;

	const clearFilters = () => {
		setQuery("");
		void navigate({ search: {}, replace: true });
	};

	const emptyAction = filtering ? (
		<Button variant="outline" onClick={clearFilters}>
			Quitar filtros
		</Button>
	) : canWrite ? (
		<Button onClick={() => setOpen(true)}>Registrar vehículo</Button>
	) : undefined;

	return (
		<PageBody>
			<PageHeader
				eyebrow="Operación"
				title="Vehículos"
				description="Todos los vehículos que atendió el taller. Los provisionales pasan a vinculados cuando el propietario acepta la invitación."
				actions={
					canWrite ? (
						<Button onClick={() => setOpen(true)}>
							<Plus className="size-4" />
							Registrar vehículo
						</Button>
					) : undefined
				}
			/>

			<Card className="gap-0 overflow-hidden py-0 shadow-none">
				<VehicleStatusTabs
					statuses={statuses}
					counts={data?.counts}
					onSelect={setStatuses}
				/>
				<ListToolbar>
					<SearchInput
						containerClassName="min-w-[220px] flex-1 basis-full sm:basis-0 sm:max-w-sm"
						aria-label="Buscar vehículos"
						placeholder="Buscar por placa, marca, cliente o teléfono"
						value={query}
						onChange={(e) => setQuery(e.target.value)}
					/>
					<FacetFilter
						label="Estado"
						selected={statuses}
						onChange={setStatuses}
						options={statusOptions.map((o) => ({
							...o,
							count: data?.counts[o.value] ?? 0,
						}))}
					/>
					<DateRangeFilter
						label="Última actividad"
						value={range}
						onChange={setRange}
					/>
					<ClearFilters show={filtering} onClear={clearFilters} />
				</ListToolbar>
				<QueryContent
					pending={isLoading}
					error={error}
					empty={!rows.length}
					errorClassName="m-4"
					loading={
						<div className="space-y-2 p-4">
							<Skeleton className="h-11" />
							<Skeleton className="h-11" />
							<Skeleton className="h-11" />
						</div>
					}
					emptyState={
						<EmptyState
							icon={Car}
							title={
								filtering
									? "Ningún vehículo coincide"
									: "Todavía no hay vehículos"
							}
							description={
								filtering
									? "Probá con otra búsqueda o quitá el filtro."
									: "Registrá un vehículo provisional; no hace falta que el cliente tenga cuenta."
							}
							action={emptyAction}
						/>
					}
				>
					<VehiclesMobileList rows={rows} />
					<VehiclesDesktopTable
						rows={rows}
						sort={sort}
						onSort={toggle}
						statuses={statuses}
						counts={data?.counts}
						onStatusesChange={setStatuses}
						onSelectVehicle={(vehicleId) =>
							void navigate({
								to: "/taller/vehiculos/$vehicleId",
								params: { vehicleId },
							})
						}
					/>
				</QueryContent>
				<ListPagination
					page={page}
					total={data?.total}
					onPageChange={setPage}
					pending={isFetching}
				/>
			</Card>

			<FormDialog
				open={open}
				onOpenChange={setOpen}
				title="Registrar vehículo provisional"
				description="Cliente, marca y modelo son obligatorios. Podés invitar al propietario después."
			>
				<VehicleForm
					workshopID={workshopID}
					onCreated={(created) => {
						setOpen(false);
						void navigate({
							to: "/taller/vehiculos/$vehicleId",
							params: { vehicleId: created.id },
						});
					}}
				/>
			</FormDialog>
		</PageBody>
	);
}
