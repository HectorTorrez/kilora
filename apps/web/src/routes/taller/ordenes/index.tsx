import type { components } from "@kilora/contracts";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ClipboardList, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import {
	type DateRange,
	DateRangeFilter,
} from "@/components/kilora/date-range-filter";
import { ClearFilters, FacetFilter } from "@/components/kilora/facet-filter";
import { ListPagination } from "@/components/kilora/list-pagination";
import { QueryContent } from "@/components/kilora/query-content";
import { SortableHead, useTableSort } from "@/components/kilora/sortable-table";
import {
	EmptyState,
	ListToolbar,
	OrderStatusBadge,
	orderDot,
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
	useCanWriteWorkshop,
	useTallerContext,
	useWorkshopId,
} from "@/features/taller/session";
import { date, number, shortDate, statusLabel } from "@/lib/format";
import { LIST_PAGE_SIZE } from "@/lib/pagination";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { cn } from "@/lib/utils";

type Status = components["schemas"]["WorkOrderStatus"];
const statusValues: Status[] = [
	"recibido",
	"diagnostico",
	"en_reparacion",
	"listo",
	"cancelado",
];

export const Route = createFileRoute("/taller/ordenes/")({
	// ?estado=recibido,diagnostico: uno o varios estados separados por coma.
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
			.filter((v): v is Status => statusValues.includes(v as Status));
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
	loader: async ({ context }) => {
		const workshopID = context.me.memberships[0].workshop_id;
		return context.queryClient.ensureQueryData(ordersPageQuery(workshopID));
	},
	component: OrdersPage,
});

function OrdersPage() {
	const workshopID = useWorkshopId();
	const initial = Route.useLoaderData();
	const { q: urlQ, estado, desde, hasta, pagina } = Route.useSearch();
	const range = { from: desde, to: hasta };
	const statuses = (estado ? estado.split(",") : []) as Status[];
	const page = pagina ?? 1;
	const offset = (page - 1) * LIST_PAGE_SIZE;
	const navigate = useNavigate({ from: "/taller/ordenes/" });
	const { me } = useTallerContext();
	const canWrite = useCanWriteWorkshop();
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

	const { data, isLoading, error, isFetching } = useQuery({
		...ordersPageQuery(
			workshopID,
			q,
			statuses,
			offset,
			branch || undefined,
			range,
		),
		placeholderData: keepPreviousData,
		initialData:
			!q &&
			!estado &&
			!desde &&
			!hasta &&
			!branch &&
			page === 1 &&
			workshopID === me.memberships[0].workshop_id
				? initial
				: undefined,
	});
	const { rows, sort, toggle } = useTableSort(data?.items ?? [], {
		number: (o) => o.number,
		vehicle: (o) => o.plate ?? `${o.make} ${o.model}`,
		reason: (o) => o.reason,
		status: (o) => statusValues.indexOf(o.status),
		received: (o) => o.received_at,
	});
	const setStatuses = (values: Status[]) =>
		navigate({
			search: (prev) => ({
				...prev,
				estado: values.length ? values.join(",") : undefined,
				pagina: undefined,
			}),
			replace: true,
		});
	const setRange = (next: DateRange) =>
		navigate({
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
		navigate({ search: {}, replace: true });
	};
	const totalCounts = data
		? statusValues.reduce((sum, s) => sum + (data.counts[s] ?? 0), 0)
		: undefined;
	return (
		<PageBody>
			<PageHeader
				eyebrow="Operación"
				title="Órdenes de trabajo"
				description="Seguimiento de cada vehículo desde que entra hasta que se publica en su historial."
				actions={
					canWrite ? (
						<Button asChild>
							<Link to="/taller/ordenes/nueva" search={{ vehiculo: undefined }}>
								<Plus className="size-4" />
								Nueva orden
							</Link>
						</Button>
					) : undefined
				}
			/>

			<Card className="gap-0 overflow-hidden py-0 shadow-none">
				<div
					role="tablist"
					aria-label="Filtrar órdenes por estado"
					className="flex gap-1.5 overflow-x-auto border-b px-4 py-2.5"
				>
					<button
						type="button"
						role="tab"
						aria-selected={statuses.length === 0}
						onClick={() => void setStatuses([])}
						className={cn(
							"inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
							statuses.length === 0
								? "border-seal bg-seal-soft text-seal"
								: "bg-card text-ink-2 hover:bg-secondary",
						)}
					>
						Todas
						{totalCounts !== undefined && (
							<span className="font-mono text-[11px] opacity-80 tabular-nums">
								{number(totalCounts)}
							</span>
						)}
					</button>
					{statusValues.map((value) => {
						const active = statuses.length === 1 && statuses[0] === value;
						return (
							<button
								key={value}
								type="button"
								role="tab"
								aria-selected={active}
								onClick={() => void setStatuses(active ? [] : [value])}
								className={cn(
									"inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
									active
										? "border-seal bg-seal-soft text-seal"
										: "bg-card text-ink-2 hover:bg-secondary",
								)}
							>
								<span className={cn("size-2 rounded-full", orderDot(value))} />
								{statusLabel(value)}
								<span className="font-mono text-[11px] opacity-80 tabular-nums">
									{number(data?.counts[value] ?? 0)}
								</span>
							</button>
						);
					})}
				</div>
				<ListToolbar>
					<SearchInput
						containerClassName="min-w-[220px] flex-1 basis-full sm:basis-0 sm:max-w-sm"
						aria-label="Buscar órdenes"
						placeholder="Buscar por placa, motivo o número"
						value={query}
						onChange={(e) => setQuery(e.target.value)}
					/>
					<FacetFilter
						label="Estado"
						selected={statuses}
						onChange={setStatuses}
						options={statusValues.map((value) => ({
							value,
							label: statusLabel(value),
							dot: orderDot(value),
							count: data?.counts[value] ?? 0,
						}))}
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
					<div className="hidden md:block">
						<Table>
							<TableHeader>
								<TableRow className="bg-secondary/40 hover:bg-secondary/40">
									<SortableHead
										sortKey="number"
										sort={sort}
										onSort={toggle}
										className="w-20 pl-4"
									>
										Orden
									</SortableHead>
									<SortableHead sortKey="vehicle" sort={sort} onSort={toggle}>
										Vehículo
									</SortableHead>
									<SortableHead sortKey="reason" sort={sort} onSort={toggle}>
										Motivo
									</SortableHead>
									<SortableHead
										sortKey="received"
										sort={sort}
										onSort={toggle}
										className="text-right"
										align="right"
									>
										Recibida
									</SortableHead>
									<SortableHead
										sortKey="status"
										sort={sort}
										onSort={toggle}
										className="pr-4"
										filter={
											<FacetFilter
												compact
												label="Estado"
												selected={statuses}
												onChange={setStatuses}
												options={statusValues.map((value) => ({
													value,
													label: statusLabel(value),
													dot: orderDot(value),
													count: data?.counts[value] ?? 0,
												}))}
											/>
										}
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
													className="max-w-[220px] truncate text-[13px] text-ink-2"
													title={`${o.make} ${o.model}`}
												>
													{o.make} {o.model}
												</span>
											</div>
										</TableCell>
										<TableCell
											className="max-w-[280px] truncate text-[13px]"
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
										<TableCell className="pr-4">
											<OrderStatusBadge status={o.status} />
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					</div>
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
