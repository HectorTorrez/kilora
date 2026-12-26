import type { components } from "@kilora/contracts";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
	Building2,
	Car,
	ChevronRight,
	ClipboardList,
	FileText,
	History,
	Lightbulb,
	Mail,
	ShieldCheck,
	Users,
	Wrench,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { ClearFilters, FacetFilter } from "@/components/kilora/facet-filter";
import { ListPagination } from "@/components/kilora/list-pagination";
import { QueryContent } from "@/components/kilora/query-content";
import {
	EmptyState,
	ListToolbar,
	PageBody,
	PageHeader,
} from "@/components/kilora/workshop-ui";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SearchInput } from "@/components/ui/search-input";
import { useWorkshopId } from "@/features/taller/session";
import { auditPageQuery } from "@/features/taller/team";
import { date, TIME_ZONE } from "@/lib/format";
import { validatePaginatedSearch } from "@/lib/list-search";
import { LIST_PAGE_SIZE } from "@/lib/pagination";
import { warm } from "@/lib/route-data";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { selectedWorkspace } from "@/lib/workspace-selection";

type Event = components["schemas"]["AuditEvent"];

function validateActivitySearch(search: Record<string, unknown>): {
	q?: string;
	pagina?: number;
	seccion?: string;
} {
	const sections = String(search.seccion ?? "")
		.split(",")
		.filter((value) => value in entityLabels);
	return {
		...validatePaginatedSearch(search),
		seccion: sections.length ? sections.join(",") : undefined,
	};
}

export const Route = createFileRoute("/taller/actividad")({
	validateSearch: validateActivitySearch,
	loaderDeps: ({ search: { pagina } }) => ({ pagina }),
	loader: ({ context, deps }) => {
		const { workshopID } = selectedWorkspace(context.me);
		const offset = ((deps.pagina ?? 1) - 1) * LIST_PAGE_SIZE;
		return warm(
			context.queryClient
				.ensureQueryData(auditPageQuery(workshopID, offset))
				.catch(() => undefined),
		);
	},
	component: ActivityPage,
});

const actions: Record<string, string> = {
	"workshop.create": "creó el taller",
	"workshop.update": "editó los datos del taller",
	"vehicle.create": "registró un vehículo",
	"work_order.create": "abrió una orden",
	"work_order.status": "cambió el estado de una orden",
	"work_order.update": "editó una orden",
	"history.publish": "publicó un servicio en el historial",
	"job.create": "agregó un trabajo a una orden",
	"job.delete": "quitó un trabajo de una orden",
	"part.create": "agregó un repuesto a una orden",
	"part.delete": "quitó un repuesto de una orden",
	"history.manual": "agregó un servicio manual al historial",
	"history.correct": "corrigió un registro del historial",
	"quote.create": "creó una cotización",
	"quote.update": "editó una cotización",
	"quote.convert": "convirtió una cotización en orden",
	"quote.save": "guardó una cotización",
	"quote.share": "compartió una cotización",
	"quote.outcome": "marcó la respuesta de una cotización",
	"quote_template.create": "creó una plantilla de cotización",
	"quote_template.update": "editó una plantilla de cotización",
	"quote_template.delete": "eliminó una plantilla de cotización",
	"work_order.tracking_updated": "actualizó el seguimiento de una orden",
	"work_order.tracking_shared": "creó un enlace de seguimiento",
	"work_order.tracking_revoked": "desactivó un enlace de seguimiento",
	"invitation.create": "invitó a un propietario",
	"invitation.accept": "aceptó una invitación",
	"recommendation.create": "registró una recomendación",
	"recommendation.hecha": "marcó una recomendación como hecha",
	"recommendation.descartada": "descartó una recomendación",
	"membership.create": "agregó un miembro al equipo",
	"membership.delete": "quitó un miembro del equipo",
};

const OTHER_ACTION = "hizo un cambio";

const icons: Record<string, typeof Car> = {
	vehicle: Car,
	work_order: ClipboardList,
	history_record: History,
	quote: FileText,
	quote_template: FileText,
	invitation: Mail,
	recommendation: Lightbulb,
	membership: Users,
	workshop: Building2,
	job: Wrench,
	part: Wrench,
};

const entityLabels: Record<string, string> = {
	work_order: "Órdenes",
	quote: "Cotizaciones",
	quote_template: "Plantillas",
	vehicle: "Vehículos",
	customer: "Clientes",
	history_record: "Historial",
	recommendation: "Recomendaciones",
	invitation: "Invitaciones",
	membership: "Equipo",
	workshop: "Taller",
	job: "Trabajos",
	part: "Repuestos",
};

const dayKeyFormatter = new Intl.DateTimeFormat("es-SV", {
	weekday: "long",
	day: "numeric",
	month: "long",
	timeZone: TIME_ZONE,
});

const timeFormatter = new Intl.DateTimeFormat("es-SV", {
	hour: "numeric",
	minute: "2-digit",
	timeZone: TIME_ZONE,
});

const dayKey = (value: string) => dayKeyFormatter.format(new Date(value));

const time = (value: string) => timeFormatter.format(new Date(value));

function ActivityPage() {
	const workshopID = useWorkshopId();
	const navigate = useNavigate({ from: "/taller/actividad" });
	const { q: urlQ, seccion, pagina } = Route.useSearch();
	const page = pagina ?? 1;
	const offset = (page - 1) * LIST_PAGE_SIZE;
	const [query, setQuery] = useState(urlQ ?? "");
	const debouncedQuery = useDebouncedValue(query, 250);
	const entities = useMemo(() => seccion?.split(",") ?? [], [seccion]);

	useEffect(() => {
		setQuery(urlQ ?? "");
	}, [urlQ]);

	useEffect(() => {
		const nextQ = debouncedQuery.trim() || undefined;
		if (nextQ === urlQ) return;
		void navigate({
			search: (prev) => ({ ...prev, q: nextQ }),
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
	const setEntities = (next: string[]) =>
		void navigate({
			search: (prev) => ({
				...prev,
				seccion: next.length ? next.join(",") : undefined,
			}),
			replace: true,
		});
	const { data, isLoading, error, isFetching } = useQuery(
		auditPageQuery(workshopID, offset),
	);
	const items = useMemo(() => data?.items ?? [], [data?.items]);

	const q = debouncedQuery.trim().toLowerCase();
	const filtered = useMemo(() => {
		const entitySet = new Set(entities);
		return items.filter((ev) => {
			if (entitySet.size > 0 && !entitySet.has(ev.entity)) return false;
			if (!q) return true;
			const actor = (ev.actor_name ?? "Sistema").toLowerCase();
			const action = (actions[ev.action] ?? OTHER_ACTION).toLowerCase();
			return actor.includes(q) || action.includes(q);
		});
	}, [items, entities, q]);
	const entityCounts = useMemo(() => {
		const counts = new Map<string, number>();
		for (const ev of items) {
			counts.set(ev.entity, (counts.get(ev.entity) ?? 0) + 1);
		}
		return counts;
	}, [items]);
	const availableEntities = useMemo(
		() => [...entityCounts.keys()],
		[entityCounts],
	);
	const filtering = !!q || entities.length > 0;
	const clearFilters = () => {
		setQuery("");
		void navigate({
			search: ({ pagina }) => ({ pagina }),
			replace: true,
		});
	};
	return (
		<PageBody>
			<PageHeader title="Actividad" />
			<Card className="gap-0 overflow-hidden py-0 shadow-none">
				{items.length > 0 && (
					<ListToolbar>
						<SearchInput
							containerClassName="min-w-[220px] flex-1 basis-full sm:basis-0 sm:max-w-sm"
							aria-label="Filtrar eventos de esta página"
							placeholder="Filtrar por persona o acción"
							value={query}
							onChange={(e) => setQuery(e.target.value)}
						/>
						{availableEntities.length > 1 && (
							<FacetFilter
								label="Sección"
								selected={entities}
								onChange={setEntities}
								options={availableEntities.map((entity) => ({
									value: entity,
									label: entityLabels[entity] ?? entity,
									count: entityCounts.get(entity) ?? 0,
								}))}
							/>
						)}
						<ClearFilters show={filtering} onClear={clearFilters} />
					</ListToolbar>
				)}
				<QueryContent
					pending={isLoading}
					error={
						error?.message.includes("administrador")
							? new Error("Solo los administradores pueden ver la actividad.")
							: error
					}
					errorClassName="m-4"
					empty={!filtered.length}
					emptyState={
						<EmptyState
							icon={ShieldCheck}
							title={
								filtering
									? "Ningún evento coincide en esta página"
									: "Sin actividad registrada"
							}
							description={
								filtering
									? "Prueba con otro texto o quita los filtros."
									: "Aquí verás lo que hace tu equipo, con autor y hora."
							}
							action={
								filtering ? (
									<Button variant="outline" onClick={clearFilters}>
										Quitar filtros
									</Button>
								) : undefined
							}
						/>
					}
				>
					<AuditEvents events={filtered} />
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

function isLinkable(ev: Event) {
	return (
		!!ev.entity_id &&
		(ev.entity === "work_order" ||
			ev.entity === "vehicle" ||
			ev.entity === "quote" ||
			ev.entity === "customer")
	);
}

function AuditEvents({ events }: { events: Event[] }) {
	const groups: [string, Event[]][] = [];
	for (const ev of events) {
		const key = dayKey(ev.created_at);
		const g = groups.at(-1);
		if (g && g[0] === key) g[1].push(ev);
		else groups.push([key, [ev]]);
	}
	return (
		<>
			{groups.map(([label, items]) => (
				<section key={label}>
					<h2 className="sticky top-14 z-10 border-b bg-secondary/85 px-4 py-1.5 text-[11.5px] font-semibold text-ink-2 first-letter:uppercase backdrop-blur sm:px-5 lg:top-0">
						{label}
					</h2>
					<ul className="divide-y">
						{items.map((ev) => {
							const Icon = icons[ev.entity] ?? ShieldCheck;
							const content = (
								<>
									<Icon
										className="mt-0.5 size-4 shrink-0 text-ink-3"
										aria-hidden="true"
									/>
									<p className="min-w-0 flex-1 text-[13px] wrap-anywhere">
										<span className="font-semibold">
											{ev.actor_name ?? "Sistema"}
										</span>{" "}
										<span className="text-ink-2">
											{actions[ev.action] ?? OTHER_ACTION}
										</span>
									</p>
									<time
										dateTime={ev.created_at}
										className="mt-0.5 shrink-0 text-xs text-ink-3 tabular-nums"
										title={date(ev.created_at)}
									>
										{time(ev.created_at)}
									</time>
									{isLinkable(ev) ? (
										<ChevronRight
											className="mt-0.5 size-4 shrink-0 text-ink-3"
											aria-hidden="true"
										/>
									) : (
										<span className="w-4 shrink-0" />
									)}
								</>
							);
							const row = "flex items-start gap-3 px-4 py-2.5 sm:px-5";
							return (
								<li key={ev.id}>
									{ev.entity === "work_order" && ev.entity_id ? (
										<Link
											to="/taller/ordenes/$orderId"
											params={{ orderId: ev.entity_id }}
											className={`${row} hover:bg-secondary/60`}
										>
											{content}
										</Link>
									) : ev.entity === "vehicle" && ev.entity_id ? (
										<Link
											to="/taller/vehiculos/$vehicleId"
											params={{ vehicleId: ev.entity_id }}
											className={`${row} hover:bg-secondary/60`}
										>
											{content}
										</Link>
									) : ev.entity === "quote" && ev.entity_id ? (
										<Link
											to="/taller/cotizaciones/$quoteId"
											params={{ quoteId: ev.entity_id }}
											className={`${row} hover:bg-secondary/60`}
										>
											{content}
										</Link>
									) : ev.entity === "customer" && ev.entity_id ? (
										<Link
											to="/taller/clientes/$customerId"
											params={{ customerId: ev.entity_id }}
											className={`${row} hover:bg-secondary/60`}
										>
											{content}
										</Link>
									) : (
										<div className={row}>{content}</div>
									)}
								</li>
							);
						})}
					</ul>
				</section>
			))}
		</>
	);
}
