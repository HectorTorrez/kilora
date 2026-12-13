import type { components } from "@kilora/contracts";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { FileText, LayoutTemplate, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import {
	type DateRange,
	DateRangeFilter,
} from "@/components/kilora/date-range-filter";
import { ClearFilters, FacetFilter } from "@/components/kilora/facet-filter";
import { ListPagination } from "@/components/kilora/list-pagination";
import { QueryContent } from "@/components/kilora/query-content";
import { QuoteOutcomeBadge } from "@/components/kilora/quote-outcome";
import { outcomeDot } from "@/components/kilora/quote-outcomes";
import { SortableHead, useTableSort } from "@/components/kilora/sortable-table";
import {
	EmptyState,
	ListToolbar,
	Missing,
	PageBody,
	PageHeader,
	Plate,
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
import { counterQuotesQuery } from "@/features/taller/quotes";
import { useCanWriteWorkshop, useWorkshopId } from "@/features/taller/session";
import { quoteOutcomeLabels } from "@/lib/domain";
import { date, money, number, quoteCode, shortDate } from "@/lib/format";
import { LIST_PAGE_SIZE } from "@/lib/pagination";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { cn } from "@/lib/utils";

type Outcome = components["schemas"]["CounterQuote"]["outcome"];
const outcomeValues: Outcome[] = [
	"pendiente",
	"acepto",
	"rechazo",
	"no_respondio",
];

export const Route = createFileRoute("/taller/cotizaciones/")({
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
			.filter((v): v is Outcome => outcomeValues.includes(v as Outcome));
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
		const outcomes = (deps.estado ? deps.estado.split(",") : []) as Outcome[];
		const offset = ((deps.pagina ?? 1) - 1) * LIST_PAGE_SIZE;
		await context.queryClient.ensureQueryData(
			counterQuotesQuery(workshopID, (deps.q ?? "").trim(), outcomes, offset, {
				from: deps.desde,
				to: deps.hasta,
			}),
		);
	},
	component: QuotesPage,
});

type Row = components["schemas"]["CounterQuoteSummary"];

function vehicleName(row: Row) {
	return [row.vehicle_make, row.vehicle_model, row.vehicle_year]
		.filter(Boolean)
		.join(" ");
}

type QuoteSortKey =
	| "number"
	| "customer"
	| "vehicle"
	| "status"
	| "total"
	| "created";

function buildOutcomeOptions(counts: Record<string, number> | undefined) {
	return outcomeValues.map((value) => ({
		value,
		label: quoteOutcomeLabels[value],
		dot: outcomeDot(value),
		count: counts?.[value] ?? 0,
	}));
}

function QuoteOutcomeTabs({
	outcomes,
	counts,
	totalCounts,
	onChange,
}: {
	outcomes: Outcome[];
	counts: Record<string, number> | undefined;
	totalCounts: number | undefined;
	onChange: (values: Outcome[]) => void;
}) {
	return (
		<div
			role="tablist"
			aria-label="Filtrar cotizaciones por estado"
			className="flex gap-1.5 overflow-x-auto border-b px-4 py-2.5"
		>
			<button
				type="button"
				role="tab"
				aria-selected={outcomes.length === 0}
				onClick={() => onChange([])}
				className={cn(
					"inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
					outcomes.length === 0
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
			{outcomeValues.map((value) => {
				const active = outcomes.length === 1 && outcomes[0] === value;
				return (
					<button
						key={value}
						type="button"
						role="tab"
						aria-selected={active}
						onClick={() => onChange(active ? [] : [value])}
						className={cn(
							"inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
							active
								? "border-seal bg-seal-soft text-seal"
								: "bg-card text-ink-2 hover:bg-secondary",
						)}
					>
						<span className={cn("size-2 rounded-full", outcomeDot(value))} />
						{quoteOutcomeLabels[value]}
						<span className="font-mono text-[11px] opacity-80 tabular-nums">
							{number(counts?.[value] ?? 0)}
						</span>
					</button>
				);
			})}
		</div>
	);
}

function QuotesEmptyState({
	filtering,
	canWrite,
	onClearFilters,
}: {
	filtering: boolean;
	canWrite: boolean;
	onClearFilters: () => void;
}) {
	const action = filtering ? (
		<Button variant="outline" onClick={onClearFilters}>
			Quitar filtros
		</Button>
	) : canWrite ? (
		<Button asChild>
			<Link to="/taller/cotizaciones/nueva">
				<Plus className="size-4" />
				Nueva cotización
			</Link>
		</Button>
	) : undefined;

	return (
		<EmptyState
			icon={FileText}
			title={
				filtering
					? "Ninguna cotización coincide"
					: "Todavía no hay cotizaciones"
			}
			description={
				filtering
					? "Probá con otra búsqueda o cambiá el filtro."
					: "Armá un presupuesto de mostrador y entregalo impreso en menos de dos minutos."
			}
			action={action}
		/>
	);
}

function QuotesMobileList({ rows }: { rows: Row[] }) {
	return (
		<ul className="divide-y md:hidden" aria-label="Cotizaciones">
			{rows.map((row) => (
				<li key={row.id}>
					<Link
						to="/taller/cotizaciones/$quoteId"
						params={{ quoteId: row.id }}
						className="pressable block space-y-2 px-4 py-3.5 hover:bg-secondary/40 active:bg-secondary/60"
					>
						<div className="flex items-center justify-between gap-2">
							<span className="shrink-0 font-mono text-[13px] font-semibold text-seal tabular-nums">
								{quoteCode(row.number)}
							</span>
							<QuoteOutcomeBadge outcome={row.outcome} className="shrink-0" />
						</div>
						<div className="flex items-baseline justify-between gap-3">
							<p
								className="min-w-0 truncate text-[14px] font-semibold"
								title={row.customer_name || undefined}
							>
								{row.customer_name || <Missing>Sin nombre</Missing>}
							</p>
							<span className="shrink-0 font-mono text-[14px] font-semibold tabular-nums">
								{money(row.total)}
							</span>
						</div>
						<div className="flex items-center justify-between gap-2 text-xs text-ink-3">
							<span className="flex min-w-0 items-center gap-1.5 truncate">
								{row.vehicle_plate && (
									<Plate value={row.vehicle_plate} className="text-[11px]" />
								)}
								<span
									className="truncate"
									title={vehicleName(row) || "Sin vehículo"}
								>
									{vehicleName(row) || "Sin vehículo"}
								</span>
							</span>
							<span className="shrink-0 tabular-nums">
								{shortDate(row.created_at)}
							</span>
						</div>
					</Link>
				</li>
			))}
		</ul>
	);
}

function QuotesDesktopTable({
	rows,
	sort,
	onSort,
	outcomes,
	onOutcomesChange,
	counts,
}: {
	rows: Row[];
	sort: ReturnType<typeof useTableSort<Row, QuoteSortKey>>["sort"];
	onSort: (key: QuoteSortKey) => void;
	outcomes: Outcome[];
	onOutcomesChange: (values: Outcome[]) => void;
	counts: Record<string, number> | undefined;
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
							className="w-28 pl-4"
						>
							Número
						</SortableHead>
						<SortableHead sortKey="customer" sort={sort} onSort={onSort}>
							Cliente
						</SortableHead>
						<SortableHead sortKey="vehicle" sort={sort} onSort={onSort}>
							Vehículo
						</SortableHead>
						<SortableHead
							sortKey="total"
							sort={sort}
							onSort={onSort}
							className="text-right"
							align="right"
						>
							Total
						</SortableHead>
						<SortableHead
							sortKey="created"
							sort={sort}
							onSort={onSort}
							className="hidden text-right lg:table-cell"
							align="right"
						>
							Fecha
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
									selected={outcomes}
									onChange={onOutcomesChange}
									options={buildOutcomeOptions(counts)}
								/>
							}
						>
							Estado
						</SortableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{rows.map((row) => (
						<TableRow key={row.id} className="relative cursor-pointer">
							<TableCell className="pl-4">
								<Link
									className="font-mono text-[13px] font-semibold text-seal after:absolute after:inset-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
									to="/taller/cotizaciones/$quoteId"
									params={{ quoteId: row.id }}
								>
									{quoteCode(row.number)}
								</Link>
							</TableCell>
							<TableCell
								className="max-w-[220px] truncate text-[13px] font-medium"
								title={row.customer_name || undefined}
							>
								{row.customer_name || <Missing>Sin nombre</Missing>}
							</TableCell>
							<TableCell>
								<div className="flex items-center gap-2.5">
									{row.vehicle_plate && <Plate value={row.vehicle_plate} />}
									<span
										className="max-w-[220px] truncate text-[13px] text-ink-2"
										title={vehicleName(row) || undefined}
									>
										{vehicleName(row) || <Missing>Sin vehículo</Missing>}
									</span>
								</div>
							</TableCell>
							<TableCell className="text-right font-mono text-[13px] tabular-nums">
								{money(row.total)}
							</TableCell>
							<TableCell
								className="hidden text-right text-[12.5px] text-ink-3 tabular-nums lg:table-cell"
								title={date(row.created_at)}
							>
								{shortDate(row.created_at)}
							</TableCell>
							<TableCell className="pr-4">
								<QuoteOutcomeBadge outcome={row.outcome} />
							</TableCell>
						</TableRow>
					))}
				</TableBody>
			</Table>
		</div>
	);
}

function QuotesPage() {
	const workshopID = useWorkshopId();
	const canWrite = useCanWriteWorkshop();
	const { q: urlQ, estado, desde, hasta, pagina } = Route.useSearch();
	const navigate = useNavigate({ from: "/taller/cotizaciones/" });
	const [query, setQuery] = useState(urlQ ?? "");
	const debouncedQuery = useDebouncedValue(query, 250);
	const q = debouncedQuery.trim();
	const outcomes = (estado ? estado.split(",") : []) as Outcome[];
	const range: DateRange = { from: desde, to: hasta };
	const page = pagina ?? 1;
	const offset = (page - 1) * LIST_PAGE_SIZE;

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
	const setOutcomes = (values: Outcome[]) =>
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
		...counterQuotesQuery(workshopID, q, outcomes, offset, range),
		placeholderData: keepPreviousData,
	});
	const { rows, sort, toggle } = useTableSort(data?.items ?? [], {
		number: (r) => r.number,
		customer: (r) => r.customer_name,
		vehicle: (r) => vehicleName(r) || r.vehicle_plate,
		status: (r) => quoteOutcomeLabels[r.outcome],
		total: (r) => Number(r.total),
		created: (r) => r.created_at,
	});
	const filtering =
		q !== "" || outcomes.length > 0 || !!range.from || !!range.to;
	const clearFilters = () => {
		setQuery("");
		void navigate({ search: {}, replace: true });
	};
	const totalCounts = data
		? outcomeValues.reduce((sum, s) => sum + (data.counts[s] ?? 0), 0)
		: undefined;

	return (
		<PageBody>
			<PageHeader
				eyebrow="Operación"
				title="Cotizaciones"
				description="Presupuestos de mostrador para clientes que todavía no dejan el vehículo. Si aceptan, se convierten en orden."
				actions={
					<>
						<Button asChild variant="outline">
							<Link to="/taller/cotizaciones/plantillas">
								<LayoutTemplate className="size-4" />
								Plantillas
							</Link>
						</Button>
						{canWrite && (
							<Button asChild>
								<Link to="/taller/cotizaciones/nueva">
									<Plus className="size-4" />
									Nueva cotización
								</Link>
							</Button>
						)}
					</>
				}
			/>
			<Card className="gap-0 overflow-hidden py-0 shadow-none">
				<QuoteOutcomeTabs
					outcomes={outcomes}
					counts={data?.counts}
					totalCounts={totalCounts}
					onChange={setOutcomes}
				/>
				<ListToolbar>
					<SearchInput
						containerClassName="min-w-[220px] flex-1 basis-full sm:basis-0 sm:max-w-sm"
						aria-label="Buscar cotizaciones"
						placeholder="Buscar por número, cliente, placa o teléfono"
						value={query}
						onChange={(event) => setQuery(event.target.value)}
					/>
					<FacetFilter
						label="Estado"
						selected={outcomes}
						onChange={setOutcomes}
						options={buildOutcomeOptions(data?.counts)}
					/>
					<DateRangeFilter label="Fecha" value={range} onChange={setRange} />
					<ClearFilters show={filtering} onClear={clearFilters} />
				</ListToolbar>
				<QueryContent
					pending={isLoading}
					error={error}
					empty={rows.length === 0}
					errorClassName="m-4"
					loading={
						<div className="space-y-2 p-4">
							<Skeleton className="h-11" aria-label="Cargando cotizaciones…" />
							<Skeleton className="h-11" />
							<Skeleton className="h-11" />
						</div>
					}
					emptyState={
						<QuotesEmptyState
							filtering={filtering}
							canWrite={canWrite}
							onClearFilters={clearFilters}
						/>
					}
				>
					<QuotesMobileList rows={rows} />
					<QuotesDesktopTable
						rows={rows}
						sort={sort}
						onSort={toggle}
						outcomes={outcomes}
						onOutcomesChange={setOutcomes}
						counts={data?.counts}
					/>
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
