import type { components } from "@kilora/contracts";
import { useQuery } from "@tanstack/react-query";
import { BadgeCheck, Pencil } from "lucide-react";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SearchInput } from "@/components/ui/search-input";
import { categoryLabels } from "@/lib/domain";
import { day, km as formatKm, money, plural } from "@/lib/format";
import {
	OWNER_HISTORY_PAGE_SIZE,
	type OwnerHistoryFilters,
	ownerHistoryQuery,
} from "@/lib/owner";
import { useListPage } from "@/lib/pagination";
import type { PartKey } from "@/lib/part-catalog";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { cn } from "@/lib/utils";
import { DateRangeFilter } from "./date-range-filter";
import { ClearFilters, FacetFilter } from "./facet-filter";
import { HistoryPartsStrip } from "./history-parts";
import { HistoryItems } from "./history-record";
import { ListPagination } from "./list-pagination";
import { OwnerReceiptDownload } from "./owner-receipt-download";
import { ServiceExplanation } from "./service-explanation";

type HistoryRecord = components["schemas"]["HistoryRecord"];
type Category = components["schemas"]["PartCategory"];

export function OwnerHistory({
	vehicleID,
	userID,
	filters,
	onFiltersChange,
	onAddService,
	onCorrect,
	onViewPart,
}: {
	vehicleID: string;
	userID: string;
	filters: OwnerHistoryFilters;
	onFiltersChange: (filters: OwnerHistoryFilters) => void;
	onAddService: () => void;
	onCorrect: (record: HistoryRecord) => void;
	onViewPart: (part: PartKey, record: HistoryRecord) => void;
}) {
	const [search, setSearch] = useState(filters.q ?? "");
	const debouncedSearch = useDebouncedValue(search.trim(), 250);

	const applySearch = useEffectEvent((term: string) => {
		const nextQ = term || undefined;
		if (nextQ !== filters.q) onFiltersChange({ ...filters, q: nextQ });
	});

	useEffect(() => {
		applySearch(debouncedSearch);
	}, [debouncedSearch]);

	const updateFilters = (next: OwnerHistoryFilters) => {
		onFiltersChange(next);
		setSearch(next.q ?? "");
	};
	const active = Object.values(filters).some(Boolean);
	const { page: historyPage, setPage: setHistoryPage } = useListPage(
		JSON.stringify([vehicleID, filters]),
	);
	const historyRef = useRef<HTMLElement>(null);
	const history = useQuery(ownerHistoryQuery(vehicleID, historyPage, filters));
	const h = history.data ?? {
		records: [],
		total: 0,
		unfiltered_total: 0,
		workshops: [],
	};
	const total = h.total ?? 0;
	const changeHistoryPage = (page: number) => {
		setHistoryPage(page);
		historyRef.current?.scrollIntoView({ block: "start" });
	};
	return (
		<section ref={historyRef} className="scroll-mt-20">
			<h2 className="mb-3 font-display text-xl font-bold sm:text-2xl">
				Historial de servicios
			</h2>
			<output className="sr-only" aria-live="polite">
				{history.isError
					? "No se pudo actualizar la búsqueda"
					: history.isFetching
						? "Buscando servicios…"
						: plural(total, "servicio", "servicios")}
			</output>
			{(h.unfiltered_total > 0 || active) && (
				<OwnerHistoryFiltersForm
					value={filters}
					workshops={h.workshops}
					onChange={updateFilters}
					search={search}
					onSearchChange={setSearch}
				/>
			)}
			{history.isError && (
				<Alert variant="destructive" className="mb-4">
					<AlertDescription>
						No pudimos cargar el historial.{" "}
						<Button
							type="button"
							variant="link"
							loading={history.isFetching}
							onClick={() => history.refetch()}
						>
							Reintentar
						</Button>
					</AlertDescription>
				</Alert>
			)}
			<div
				className={cn(
					"space-y-4 transition-opacity",
					history.isPlaceholderData && "opacity-60",
				)}
				aria-busy={history.isFetching}
			>
				{total === 0 &&
					!history.isFetching &&
					!history.isError &&
					(active ? (
						<div className="py-6 text-center">
							<p className="font-medium">
								No encontramos servicios con esos filtros
							</p>
							<p className="mt-1 text-sm text-ink-3">
								Prueba otra palabra o amplía el rango de fechas.
							</p>
							<Button
								type="button"
								variant="outline"
								className="mt-3"
								onClick={() => updateFilters({})}
							>
								Quitar filtros
							</Button>
						</div>
					) : (
						<OwnerHistoryEmpty onAddService={onAddService} />
					))}
				{h.records.map((record) => (
					<OwnerHistoryRecord
						key={record.id}
						record={record}
						vehicleID={vehicleID}
						userID={userID}
						onCorrect={onCorrect}
						onViewPart={onViewPart}
					/>
				))}
			</div>
			{!history.isError &&
				(total > OWNER_HISTORY_PAGE_SIZE || historyPage > 1) && (
					<ListPagination
						page={historyPage}
						total={total}
						pageSize={OWNER_HISTORY_PAGE_SIZE}
						pending={history.isPlaceholderData}
						onPageChange={changeHistoryPage}
						className="mt-4 px-0"
					/>
				)}
		</section>
	);
}

const correctionFieldLabels: Record<string, string> = {
	summary: "Título",
	performed_on: "Fecha",
	odometer_km: "Kilometraje",
	items: "Trabajos y repuestos",
	total: "Total",
	workshop_notes: "Notas",
};

function formatCorrectionChange(key: string, value: unknown): string {
	const label = correctionFieldLabels[key] ?? key;
	if (key === "performed_on" && typeof value === "string") {
		return `${label}: ${day(value)}`;
	}
	if (key === "odometer_km" && typeof value === "number") {
		return `${label}: ${formatKm(value)}`;
	}
	if (
		key === "total" &&
		(typeof value === "string" || typeof value === "number")
	) {
		return `${label}: ${money(String(value))}`;
	}
	if (key === "items" && Array.isArray(value)) {
		return `${label}: ${plural(value.length, "línea actualizada", "líneas actualizadas")}`;
	}
	if (typeof value === "string" || typeof value === "number") {
		return `${label}: ${value}`;
	}
	return label;
}

function OwnerHistoryRecord({
	record: r,
	vehicleID,
	userID,
	onCorrect,
	onViewPart,
}: {
	record: HistoryRecord;
	vehicleID: string;
	userID: string;
	onCorrect: (record: HistoryRecord) => void;
	onViewPart: (part: PartKey, record: HistoryRecord) => void;
}) {
	const canCorrect = r.source === "propietario" && r.created_by === userID;
	return (
		<Card className="gap-0 p-3.5 shadow-none sm:p-4">
			<div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
				<div className="min-w-0">
					<p className="flex flex-wrap gap-x-3 text-xs text-ink-3 tabular-nums">
						<span>{day(r.performed_on)}</span>{" "}
						{r.odometer_km != null && <span>{formatKm(r.odometer_km)}</span>}
					</p>
					<h3 className="mt-0.5 font-display text-base leading-snug font-bold wrap-anywhere sm:text-lg">
						{r.summary}
					</h3>
					<OwnerHistorySource record={r} />
				</div>
				{r.total && (
					<p className="shrink-0 font-display text-base font-bold tabular-nums sm:text-lg">
						{money(r.total)}
					</p>
				)}
			</div>

			<HistoryPartsStrip record={r} onOpen={onViewPart} />
			<HistoryItems items={r.items} />

			{r.workshop_notes && <WorkshopNotes notes={r.workshop_notes} />}
			{r.receipt && (
				<OwnerReceiptDownload
					vehicleID={vehicleID}
					recordID={r.id}
					receipt={r.receipt}
				/>
			)}
			{r.corrections?.map((c) => {
				const changes = Object.entries(c.changes).map(([k, v]) =>
					formatCorrectionChange(k, v),
				);
				return (
					<div key={c.id} className="mt-3 text-xs text-ink-2">
						<p className="font-medium text-foreground wrap-anywhere">
							Corrección del {day(c.created_at)}: {c.reason}
						</p>
						{changes.length > 0 && (
							<p className="mt-0.5 text-ink-3 wrap-anywhere">
								{changes.join(", ")}
							</p>
						)}
					</div>
				);
			})}

			<div className="mt-3 flex flex-wrap items-center justify-between gap-2">
				<ServiceExplanation
					vehicleID={vehicleID}
					recordID={r.id}
					corrections={r.corrections?.length ?? 0}
					summary={r.summary}
					performedOn={day(r.performed_on)}
					className="mt-0 -ml-2 h-9 touch-manipulation px-2.5 text-seal"
				/>
				{canCorrect && (
					<Button
						type="button"
						variant="outline"
						size="sm"
						onClick={() => onCorrect(r)}
					>
						<Pencil className="size-3.5" aria-hidden />
						Corregir
					</Button>
				)}
			</div>
		</Card>
	);
}

const categoryOptions = Object.entries(categoryLabels).map(
	([value, label]) => ({ value: value as Category, label }),
);
function OwnerHistoryFiltersForm({
	value,
	workshops,
	onChange,
	search,
	onSearchChange,
}: {
	value: OwnerHistoryFilters;
	workshops: string[];
	onChange: (filters: OwnerHistoryFilters) => void;
	search: string;
	onSearchChange: (value: string) => void;
}) {
	const active = Object.values(value).some(Boolean) || search.length > 0;
	return (
		<div className="mb-4 flex flex-col gap-2.5 lg:flex-row lg:items-center">
			<form
				className="flex min-w-0 flex-1 gap-2"
				onSubmit={(event) => {
					event.preventDefault();
					onChange({ ...value, q: search.trim() || undefined });
				}}
			>
				<SearchInput
					type="search"
					aria-label="Buscar en el historial de servicios"
					placeholder="Buscar servicio, repuesto o taller"
					value={search}
					maxLength={200}
					onChange={(event) => onSearchChange(event.target.value)}
					containerClassName="min-w-0 flex-1"
				/>
			</form>
			<div className="-mx-1 flex shrink-0 gap-2 overflow-x-auto px-1 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0 [&>button]:shrink-0 [&>button]:max-w-full [&>button>span]:truncate">
				<DateRangeFilter
					label="Fecha"
					value={{ from: value.from, to: value.to }}
					onChange={(range) =>
						onChange({
							...value,
							q: search.trim() || undefined,
							from: range.from,
							to: range.to,
						})
					}
				/>
				<FacetFilter
					label="Taller"
					multiple={false}
					options={workshops.map((name) => ({ value: name, label: name }))}
					selected={value.workshop ? [value.workshop] : []}
					onChange={(selected) =>
						onChange({
							...value,
							q: search.trim() || undefined,
							workshop: selected[0],
						})
					}
				/>
				<FacetFilter
					label="Categoría"
					multiple={false}
					options={categoryOptions}
					selected={value.category ? [value.category] : []}
					onChange={(selected) =>
						onChange({
							...value,
							q: search.trim() || undefined,
							category: selected[0],
						})
					}
				/>
				<ClearFilters
					show={active}
					onClear={() => {
						onSearchChange("");
						onChange({});
					}}
				/>
			</div>
		</div>
	);
}
function OwnerHistorySource({ record }: { record: HistoryRecord }) {
	const externalWorkshop =
		record.source === "propietario" &&
		record.workshop_notes?.startsWith("Realizado en: ")
			? record.workshop_notes
					.slice("Realizado en: ".length)
					.split(/\r?\n/)[0]
					?.trim() || null
			: null;
	const sourceName =
		record.workshop_name ||
		externalWorkshop ||
		(record.source === "propietario" ? "Agregado por ti" : "Taller");
	return (
		<div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
			<span className="text-ink-2 wrap-anywhere">{sourceName}</span>
			{record.workshop_verified_at && (
				<span className="inline-flex items-center gap-1 font-medium text-seal">
					<BadgeCheck className="size-3.5 shrink-0" aria-hidden />
					Taller verificado
				</span>
			)}
		</div>
	);
}

function OwnerHistoryEmpty({ onAddService }: { onAddService: () => void }) {
	return (
		<div className="space-y-2 rounded-xl border bg-card p-6">
			<p className="font-medium">Todavía no hay servicios</p>
			<p className="text-sm text-ink-3">
				Agrega el último con una foto del recibo y te avisamos cuándo toca el
				próximo mantenimiento.
			</p>
			<Button type="button" variant="outline" onClick={onAddService}>
				Agregar servicio
			</Button>
		</div>
	);
}

function WorkshopNotes({ notes }: { notes: string }) {
	const textRef = useRef<HTMLParagraphElement>(null);
	const [expanded, setExpanded] = useState(false);
	const [overflows, setOverflows] = useState(false);

	useEffect(() => {
		const text = textRef.current;
		if (!text || expanded) return;
		const measure = () =>
			setOverflows(text.scrollHeight > text.clientHeight + 1);
		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(text);
		return () => observer.disconnect();
	}, [expanded]);

	return (
		<div className="mt-3 text-sm text-ink-2">
			<p
				ref={textRef}
				className={cn(
					"whitespace-pre-line wrap-anywhere",
					!expanded && "line-clamp-4",
				)}
			>
				<span className="font-medium text-foreground">Notas del taller:</span>{" "}
				{notes}
			</p>
			{(overflows || expanded) && (
				<button
					type="button"
					onClick={() => setExpanded((value) => !value)}
					aria-expanded={expanded}
					className="mt-1 -mx-1 inline-flex min-h-8 touch-manipulation items-center rounded px-1 text-xs font-semibold text-primary hover:underline"
				>
					{expanded ? "Ver menos" : "Ver más"}
				</button>
			)}
		</div>
	);
}
