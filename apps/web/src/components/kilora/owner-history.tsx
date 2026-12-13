import type { components } from "@kilora/contracts";
import { useQuery } from "@tanstack/react-query";
import { BadgeCheck, Pencil } from "lucide-react";
import { useEffect, useRef, useState } from "react";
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
	bodyType,
	initialHistory,
	onAddService,
	onCorrect,
	onViewPart,
}: {
	vehicleID: string;
	userID: string;
	bodyType?: components["schemas"]["BodyType"] | null;
	initialHistory: components["schemas"]["OwnerHistory"];
	onAddService: () => void;
	onCorrect: (record: HistoryRecord) => void;
	onViewPart: (part: PartKey, record: HistoryRecord) => void;
}) {
	const [filters, setFilters] = useState<OwnerHistoryFilters>({});
	const [search, setSearch] = useState("");
	const debouncedSearch = useDebouncedValue(search.trim(), 250);

	useEffect(() => {
		const nextQ = debouncedSearch || undefined;
		setFilters((prev) => (prev.q === nextQ ? prev : { ...prev, q: nextQ }));
	}, [debouncedSearch]);

	const updateFilters = (next: OwnerHistoryFilters) => {
		setFilters(next);
		setSearch(next.q ?? "");
	};
	const active = Object.values(filters).some(Boolean);
	const { page: historyPage, setPage: setHistoryPage } = useListPage(
		JSON.stringify([vehicleID, filters]),
	);
	const historyRef = useRef<HTMLElement>(null);
	const history = useQuery({
		...ownerHistoryQuery(vehicleID, historyPage, filters),
		initialData: historyPage === 1 && !active ? initialHistory : undefined,
	});
	const h = history.data ?? { ...initialHistory, records: [], total: 0 };
	const total = h.total ?? 0;
	const changeHistoryPage = (page: number) => {
		setHistoryPage(page);
		historyRef.current?.scrollIntoView({ block: "start" });
	};
	return (
		<section ref={historyRef} className="scroll-mt-20">
			<div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
				<h2 className="font-display text-xl font-bold sm:text-2xl">
					Historial de servicios
				</h2>
				<output
					className="basis-full truncate text-xs text-ink-3 tabular-nums sm:basis-auto sm:text-sm"
					aria-live="polite"
				>
					{history.isError
						? "No se pudo actualizar la búsqueda"
						: history.isFetching
							? "Buscando servicios…"
							: `${plural(total, "servicio", "servicios")}${active ? ` de ${plural(h.unfiltered_total, "registrado", "registrados")}` : ""}`}
				</output>
			</div>
			<OwnerHistoryFiltersForm
				value={filters}
				workshops={h.workshops}
				onChange={updateFilters}
				search={search}
				onSearchChange={setSearch}
			/>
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
						<div className="rounded-xl border border-dashed bg-card p-6 text-center">
							<p className="font-medium">
								No encontramos servicios con esos filtros
							</p>
							<p className="mt-1 text-sm text-ink-3">
								Probá otra palabra o ampliá el rango de fechas.
							</p>
							<Button
								type="button"
								variant="outline"
								className="mt-3"
								onClick={() => updateFilters({})}
							>
								Limpiar filtros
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
						bodyType={bodyType}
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
						className="mt-4 rounded-xl border bg-card px-4"
					/>
				)}
		</section>
	);
}

const correctionFieldLabels: Record<string, string> = {
	summary: "Título",
	performed_on: "Fecha",
	odometer_km: "Kilometraje",
	items: "Ítems",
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
		return `${label}: ${plural(value.length, "ítem actualizado", "ítems actualizados")}`;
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
	bodyType,
	onCorrect,
	onViewPart,
}: {
	record: HistoryRecord;
	vehicleID: string;
	userID: string;
	bodyType?: components["schemas"]["BodyType"] | null;
	onCorrect: (record: HistoryRecord) => void;
	onViewPart: (part: PartKey, record: HistoryRecord) => void;
}) {
	const canCorrect = r.source === "propietario" && r.created_by === userID;
	return (
		<Card className="gap-0 p-3.5 shadow-none sm:p-4">
			<div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
				<div className="min-w-0">
					<p className="font-mono text-xs text-ink-3 tabular-nums">
						{day(r.performed_on)}
						{r.odometer_km != null ? ` · ${formatKm(r.odometer_km)}` : ""}
					</p>
					<h3 className="mt-0.5 font-display text-base leading-snug font-bold wrap-anywhere sm:text-lg">
						{r.summary}
					</h3>
					<OwnerHistorySource record={r} />
				</div>
				{r.total && (
					<div className="shrink-0 sm:text-right">
						<span className="block text-[11px] text-ink-3">Total</span>
						<span className="font-display text-base font-bold tabular-nums sm:text-lg">
							{money(r.total)}
						</span>
					</div>
				)}
			</div>

			<HistoryPartsStrip record={r} bodyType={bodyType} onOpen={onViewPart} />
			<HistoryItems items={r.items} appearance="categorized" />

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
					<div
						key={c.id}
						className="mt-3 rounded-md border border-warn/25 bg-warn-soft/50 px-3 py-2 text-xs text-ink-2"
					>
						<p className="font-medium text-foreground wrap-anywhere">
							Corrección del {day(c.created_at)}: {c.reason}
						</p>
						{changes.length > 0 && (
							<p className="mt-0.5 text-ink-3 wrap-anywhere">
								{changes.join(" · ")}
							</p>
						)}
					</div>
				);
			})}

			<div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-2">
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
		<div className="mb-4 flex flex-col gap-2.5 rounded-xl border bg-card p-3 lg:flex-row lg:items-center">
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
					placeholder="Buscar servicio, pieza, marca o taller…"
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
		(record.source === "propietario" ? "Registro personal" : "Taller");
	return (
		<div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
			<span className="font-medium text-seal wrap-anywhere">{sourceName}</span>
			{record.workshop_verified_at && (
				<span className="inline-flex items-center gap-1 font-medium text-seal">
					<BadgeCheck className="size-3.5 shrink-0" aria-hidden />
					Taller verificado
				</span>
			)}
			<span aria-hidden className="text-ink-3">
				·
			</span>
			<span className="text-ink-3">
				{record.source === "propietario"
					? "Agregado por el propietario"
					: "Registrado por el taller"}
			</span>
		</div>
	);
}

function OwnerHistoryEmpty({ onAddService }: { onAddService: () => void }) {
	return (
		<div className="space-y-2 rounded-xl border border-dashed bg-card p-6">
			<p className="font-medium">Empezá con el último servicio de tu carro</p>
			<p className="text-sm text-ink-3">
				Usá una foto del recibo o anotá lo que le hicieron. No necesitás que el
				taller use Kilora ni completar todo el historial de una vez.
			</p>
			<Button type="button" variant="outline" onClick={onAddService}>
				Guardar mi primer servicio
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
		<div className="mt-3 rounded-md bg-muted/50 px-3 py-2 text-sm text-ink-2">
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
