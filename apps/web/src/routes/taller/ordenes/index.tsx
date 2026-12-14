import type { components } from "@kilora/contracts";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ClipboardList } from "lucide-react";
import { useEffect, useState } from "react";
import {
	type DateRange,
	DateRangeFilter,
} from "@/components/kilora/date-range-filter";
import { ClearFilters, FacetFilter } from "@/components/kilora/facet-filter";
import { ListPagination } from "@/components/kilora/list-pagination";
import { orderDot } from "@/components/kilora/order-status";
import { QueryContent } from "@/components/kilora/query-content";
import { SortableHead, useTableSort } from "@/components/kilora/sortable-table";
import { StatusFilterTabs } from "@/components/kilora/status-filter-tabs";
import {
	EmptyState,
	ListToolbar,
	OrderStatusBadge,
	PageBody,
	PageHeader,
	Plate,
} from "@/components/kilora/workshop-ui";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SearchInput } from "@/components/ui/search-input";
import {
	Table,
	TableBody,
	TableCell,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { ordersPageQuery } from "@/features/taller/orders";
import {
	useActiveBranch,
	useTallerContext,
	useWorkshopId,
} from "@/features/taller/session";
import { date, shortDate, statusLabel } from "@/lib/format";
import { validateFilteredListSearch } from "@/lib/list-search";
import { LIST_PAGE_SIZE } from "@/lib/pagination";
import { warm } from "@/lib/route-data";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { selectedWorkspace } from "@/lib/workspace-selection";

type Status = components["schemas"]["WorkOrderStatus"];
const statusValues: Status[] = [
	"recibido",
	"diagnostico",
	"en_reparacion",
	"listo",
	"cancelado",
];

const orderStatusOptions = statusValues.map((value) => ({
	value,
	label: statusLabel(value),
	dot: orderDot(value),
}));

export const Route = createFileRoute("/taller/ordenes/")({
	validateSearch: (search: Record<string, unknown>) =>
		validateFilteredListSearch(search, statusValues),
	loaderDeps: ({ search: { q, estado, desde, hasta, pagina } }) => ({
		q,
		estado,
		desde,
		hasta,
		pagina,
	}),
	loader: ({ context, deps }) => {
		const { workshopID, branchID } = selectedWorkspace(context.me);
		const statuses = (deps.estado ? deps.estado.split(",") : []) as Status[];
		const offset = ((deps.pagina ?? 1) - 1) * LIST_PAGE_SIZE;
		return warm(
			context.queryClient.ensureQueryData(
				ordersPageQuery(
					workshopID,
					(deps.q ?? "").trim().toLowerCase(),
					statuses,
					offset,
					branchID,
					{ from: deps.desde, to: deps.hasta },
				),
			),
		);
	},
	component: OrdersPage,
});

type OrderRow = components["schemas"]["WorkOrderSummary"];
type OrderSortKey = "number" | "vehicle" | "reason" | "status" | "received";

function OrdersMobileList({ rows }: { rows: OrderRow[] }) {
	return (
		<ul className="divide-y md:hidden" aria-label="Órdenes de trabajo">
			{rows.map((o) => (
				<li key={o.id}>
					<Link
						to="/taller/ordenes/$orderId"
						params={{ orderId: o.id }}
						className="pressable block space-y-2 px-4 py-3.5 hover:bg-secondary/40 active:bg-secondary/60"
					>
						<div className="flex items-center justify-between gap-2">
							<div className="flex min-w-0 items-center gap-2">
								<span className="shrink-0 font-mono text-[13px] font-semibold text-seal tabular-nums">
									#{o.number}
								</span>
								<Plate value={o.plate} />
							</div>
							<OrderStatusBadge status={o.status} className="shrink-0" />
						</div>
						<p
							className="line-clamp-2 text-[13.5px] font-medium wrap-anywhere"
							title={o.reason}
						>
							{o.reason}
						</p>
						<div className="flex items-center justify-between gap-2 text-xs text-ink-3">
							<span
								className="truncate wrap-anywhere"
								title={`${o.make} ${o.model}`}
							>
								{o.make} {o.model}
							</span>
							<span className="shrink-0 tabular-nums">
								{shortDate(o.received_at)}
							</span>
						</div>
					</Link>
				</li>
			))}
		</ul>
	);
}

function OrdersDesktopTable({
	rows,
	sort,
	onSort,
}: {
	rows: OrderRow[];
	sort: { key: OrderSortKey; dir: "asc" | "desc" } | null;
	onSort: (key: OrderSortKey) => void;
}) {
	return (
		<div className="hidden md:block">
			<Table>
				<TableHeader>
					<TableRow className="bg-secondary/40 hover:bg-secondary/40">
						<SortableHead
							sortKey="number"
							sort={sort}
							onSort={onSort}
							className="w-20 pl-4"
						>
							Orden
						</SortableHead>
						<SortableHead sortKey="vehicle" sort={sort} onSort={onSort}>
							Vehículo
						</SortableHead>
						<SortableHead sortKey="reason" sort={sort} onSort={onSort}>
							Motivo
						</SortableHead>
						<SortableHead
							sortKey="received"
							sort={sort}
							onSort={onSort}
							className="text-right"
							align="right"
						>
							Recibida
						</SortableHead>
						<SortableHead
							sortKey="status"
							sort={sort}
							onSort={onSort}
							className="w-[136px] pr-4 whitespace-nowrap"
						>
							Estado
						</SortableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{rows.map((o) => (
						<TableRow key={o.id} className="relative cursor-pointer">
							<TableCell className="pl-4">
								<Link
									className="font-mono text-[13px] font-semibold text-seal after:absolute after:inset-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
									to="/taller/ordenes/$orderId"
									params={{ orderId: o.id }}
								>
									#{o.number}
								</Link>
							</TableCell>
							<TableCell>
								<div className="flex items-center gap-2.5">
									<Plate value={o.plate} />
									<span
										className="max-w-[150px] truncate text-[13px] text-ink-2 xl:max-w-[220px]"
										title={`${o.make} ${o.model}`}
									>
										{o.make} {o.model}
									</span>
								</div>
							</TableCell>
							<TableCell
								className="max-w-[180px] truncate text-[13px] xl:max-w-[280px]"
								title={o.reason}
							>
								{o.reason}
							</TableCell>
							<TableCell
								className="text-right text-[12.5px] text-ink-3 tabular-nums"
								title={date(o.received_at)}
							>
								{shortDate(o.received_at)}
							</TableCell>
							<TableCell className="w-[136px] pr-4 whitespace-nowrap">
								<OrderStatusBadge status={o.status} />
							</TableCell>
						</TableRow>
					))}
				</TableBody>
			</Table>
		</div>
	);
}

function OrdersPage() {
	const workshopID = useWorkshopId();
	const { q: urlQ, estado, desde, hasta, pagina } = Route.useSearch();
	const range = { from: desde, to: hasta };
	const statuses = (estado ? estado.split(",") : []) as Status[];
	const page = pagina ?? 1;
	const offset = (page - 1) * LIST_PAGE_SIZE;
	const navigate = useNavigate({ from: "/taller/ordenes/" });
	const { me } = useTallerContext();
	const branches = me.memberships.filter((m) => m.workshop_id === workshopID);
	const { id: branch, setId: setBranch } = useActiveBranch();
	const [query, setQuery] = useState(urlQ ?? "");
	const debouncedQuery = useDebouncedValue(query, 250);
	const q = debouncedQuery.trim().toLowerCase();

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

	const {
		data,
		isLoading,
		error,
		isFetching,
		isPlaceholderData,
		isStale,
		refetch,
	} = useQuery({
		...ordersPageQuery(
			workshopID,
			q,
			statuses,
			offset,
			branch || undefined,
			range,
		),
		placeholderData: keepPreviousData,
	});
	const { rows, sort, toggle } = useTableSort(data?.items ?? [], {
		number: (o) => o.number,
		vehicle: (o) => o.plate ?? `${o.make} ${o.model}`,
		reason: (o) => o.reason,
		status: (o) => statusValues.indexOf(o.status),
		received: (o) => o.received_at,
	});
	const setStatuses = (values: Status[]) =>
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
	const filtering = !!q || statuses.length > 0 || !!desde || !!hasta;

	const clearFilters = () => {
		setQuery("");
		void navigate({ search: {}, replace: true });
	};

	return (
		<PageBody>
			<PageHeader eyebrow="Operación" title="Órdenes de trabajo" />

			<Card className="gap-0 overflow-hidden py-0 shadow-none">
				<StatusFilterTabs
					ariaLabel="Filtrar órdenes por estado"
					allLabel="Todas"
					options={orderStatusOptions}
					selected={statuses}
					counts={data?.counts}
					onSelect={setStatuses}
				/>
				<ListToolbar>
					<SearchInput
						containerClassName="min-w-[220px] flex-1 basis-full sm:basis-0 sm:max-w-sm"
						aria-label="Buscar órdenes"
						placeholder="Buscar por placa, motivo o número"
						value={query}
						onChange={(e) => setQuery(e.target.value)}
					/>
					<DateRangeFilter label="Recibida" value={range} onChange={setRange} />
					{branches.length > 1 && (
						<FacetFilter
							label="Sucursal"
							multiple={false}
							selected={branch ? [branch] : []}
							onChange={(values) => setBranch(values[0] ?? "")}
							options={branches.map((b) => ({
								value: b.branch_id,
								label: b.branch_name,
							}))}
						/>
					)}
					<ClearFilters show={filtering} onClear={clearFilters} />
				</ListToolbar>
				<QueryContent
					pending={isLoading}
					error={error}
					empty={!rows.length}
					refreshing={isPlaceholderData}
					stale={isStale && !isFetching}
					onRetry={() => void refetch()}
					errorClassName="m-4"
					emptyState={
						<EmptyState
							icon={ClipboardList}
							title={
								filtering ? "Ninguna orden coincide" : "Todavía no hay órdenes"
							}
							description={
								filtering
									? "Probá con otra búsqueda o quitá algún filtro."
									: "Registrá la primera orden para empezar el historial."
							}
							action={
								filtering && (
									<Button variant="outline" onClick={clearFilters}>
										Quitar filtros
									</Button>
								)
							}
						/>
					}
				>
					<OrdersMobileList rows={rows} />
					<OrdersDesktopTable rows={rows} sort={sort} onSort={toggle} />
				</QueryContent>
				<ListPagination
					page={page}
					total={data?.total}
					onPageChange={setPage}
					pending={isFetching}
				/>
			</Card>
		</PageBody>
	);
}
