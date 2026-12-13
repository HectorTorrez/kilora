import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Plus, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { CustomerForm } from "@/components/kilora/customer-form";
import { ClearFilters } from "@/components/kilora/facet-filter";
import { FormDialog } from "@/components/kilora/form-dialog";
import { ListPagination } from "@/components/kilora/list-pagination";
import { QueryContent } from "@/components/kilora/query-content";
import { SortableHead, useTableSort } from "@/components/kilora/sortable-table";
import {
	EmptyState,
	ListToolbar,
	Missing,
	PageBody,
	PageHeader,
} from "@/components/kilora/workshop-ui";
import { Badge } from "@/components/ui/badge";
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
import { customersPageQuery } from "@/features/taller/customers";
import { useCanWriteWorkshop, useWorkshopId } from "@/features/taller/session";
import { number, phone, plural, shortDate } from "@/lib/format";
import { LIST_PAGE_SIZE } from "@/lib/pagination";
import { useDebouncedValue } from "@/lib/use-debounced-value";

export const Route = createFileRoute("/taller/clientes/")({
	validateSearch: (
		search: Record<string, unknown>,
	): { q?: string; pagina?: number } => {
		const q =
			typeof search.q === "string" && search.q.trim() ? search.q : undefined;
		const rawPage = Number(search.pagina);
		const pagina =
			Number.isInteger(rawPage) && rawPage > 1 ? rawPage : undefined;
		return { q, pagina };
	},
	loaderDeps: ({ search: { q, pagina } }) => ({ q, pagina }),
	loader: async ({ context, deps }) => {
		const workshopID = context.me.memberships[0].workshop_id;
		const normalizedQ = (deps.q ?? "")
			.trim()
			.toLowerCase()
			.replace(/[\s-]/g, "");
		const offset = ((deps.pagina ?? 1) - 1) * LIST_PAGE_SIZE;
		return context.queryClient.ensureQueryData(
			customersPageQuery(workshopID, normalizedQ, offset),
		);
	},
	component: CustomersPage,
});

function CustomersPage() {
	const workshopID = useWorkshopId();
	const canWrite = useCanWriteWorkshop();
	const navigate = useNavigate({ from: "/taller/clientes/" });
	const { q: urlQ, pagina } = Route.useSearch();
	const [query, setQuery] = useState(urlQ ?? "");
	const debouncedQuery = useDebouncedValue(query, 250);
	const [open, setOpen] = useState(false);
	const q = debouncedQuery.trim().toLowerCase().replace(/[\s-]/g, "");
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

	const { data, isLoading, error, isFetching } = useQuery({
		...customersPageQuery(workshopID, q, offset),
		placeholderData: keepPreviousData,
		enabled: !!workshopID,
	});
	const { rows, sort, toggle } = useTableSort(data?.items ?? [], {
		name: (c) => c.full_name.toLowerCase(),
		phone: (c) => c.phone,
		vehicles: (c) => c.vehicle_count ?? 0,
		created: (c) => c.created_at,
	});
	const openCustomer = (customerId: string) =>
		navigate({ to: "/taller/clientes/$customerId", params: { customerId } });
	const clearSearch = () => {
		setQuery("");
		void navigate({ search: {}, replace: true });
	};

	return (
		<PageBody>
			<PageHeader
				eyebrow="Operación"
				title="Clientes"
				description="Las personas que traen vehículos al taller. Cada vehículo queda a nombre de un cliente."
				actions={
					canWrite ? (
						<Button onClick={() => setOpen(true)}>
							<Plus className="size-4" />
							Registrar cliente
						</Button>
					) : undefined
				}
			/>

			<Card className="gap-0 overflow-hidden py-0 shadow-none">
				<ListToolbar>
					<SearchInput
						containerClassName="min-w-[220px] flex-1 basis-full sm:basis-0 sm:max-w-sm"
						aria-label="Buscar clientes"
						placeholder="Buscar por nombre, teléfono o correo"
						value={query}
						onChange={(e) => setQuery(e.target.value)}
					/>
					<ClearFilters show={!!q} onClear={clearSearch} />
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
							icon={Users}
							title={q ? "Ningún cliente coincide" : "Todavía no hay clientes"}
							description={
								q
									? "Probá con otro nombre o teléfono."
									: "Se registran al dar de alta un vehículo, o desde aquí."
							}
							action={
								q ? (
									<Button variant="outline" onClick={clearSearch}>
										Quitar búsqueda
									</Button>
								) : canWrite ? (
									<Button onClick={() => setOpen(true)}>
										Registrar cliente
									</Button>
								) : undefined
							}
						/>
					}
				>
					<ul className="divide-y md:hidden" aria-label="Clientes">
						{rows.map((c) => (
							<li key={c.id}>
								<Link
									to="/taller/clientes/$customerId"
									params={{ customerId: c.id }}
									className="pressable block space-y-1.5 px-4 py-3.5 hover:bg-secondary/40 active:bg-secondary/60"
								>
									<div className="flex items-center justify-between gap-2">
										<p
											className="min-w-0 truncate text-[14px] font-semibold"
											title={c.full_name}
										>
											{c.full_name}
										</p>
										<span className="shrink-0 rounded-full bg-secondary px-2 py-0.5 font-mono text-[11px] font-medium text-ink-2 tabular-nums">
											{plural(c.vehicle_count ?? 0, "vehículo", "vehículos")}
										</span>
									</div>
									<div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-3">
										<span className="font-mono tabular-nums">
											{c.phone ? phone(c.phone) : "Sin teléfono"}
										</span>
										{c.email && (
											<>
												<span aria-hidden="true">·</span>
												<span
													className="min-w-0 max-w-full truncate"
													title={c.email}
												>
													{c.email}
												</span>
											</>
										)}
										{c.has_account && (
											<Badge
												variant="secondary"
												className="h-4 shrink-0 px-1.5 text-[10px]"
											>
												Con cuenta
											</Badge>
										)}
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
										sortKey="name"
										sort={sort}
										onSort={toggle}
										className="pl-4"
									>
										Cliente
									</SortableHead>
									<SortableHead sortKey="phone" sort={sort} onSort={toggle}>
										Teléfono
									</SortableHead>
									<SortableHead
										sortKey="vehicles"
										sort={sort}
										onSort={toggle}
										className="text-right"
										align="right"
									>
										Vehículos
									</SortableHead>
									<SortableHead
										sortKey="created"
										sort={sort}
										onSort={toggle}
										className="hidden pr-4 text-right lg:table-cell"
										align="right"
									>
										Cliente desde
									</SortableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{rows.map((c) => (
									<TableRow
										key={c.id}
										className="cursor-pointer"
										onClick={() => openCustomer(c.id)}
									>
										<TableCell className="pl-4">
											<Link
												to="/taller/clientes/$customerId"
												params={{ customerId: c.id }}
												onClick={(e) => e.stopPropagation()}
												title={c.full_name}
												className="block max-w-[220px] truncate rounded text-[13px] font-medium hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
											>
												{c.full_name}
											</Link>
											<p className="flex items-center gap-1.5 text-xs text-ink-3">
												<span
													className="max-w-[220px] truncate"
													title={c.email ?? undefined}
												>
													{c.email}
												</span>
												{c.has_account && (
													<Badge
														variant="secondary"
														className="h-4 shrink-0 px-1.5 text-[10px]"
													>
														Con cuenta
													</Badge>
												)}
											</p>
										</TableCell>
										<TableCell className="font-mono text-[12.5px] tabular-nums">
											{c.phone ? (
												phone(c.phone)
											) : (
												<Missing>Sin teléfono</Missing>
											)}
										</TableCell>
										<TableCell className="text-right font-mono text-[12.5px] tabular-nums">
											{number(c.vehicle_count ?? 0)}
										</TableCell>
										<TableCell className="hidden pr-4 text-right text-[12.5px] text-ink-3 tabular-nums lg:table-cell">
											{shortDate(c.created_at)}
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

			<FormDialog
				open={open}
				onOpenChange={setOpen}
				title="Registrar cliente"
				description="Nombre y teléfono son obligatorios. Después podés registrar sus vehículos."
			>
				<CustomerForm
					workshopID={workshopID}
					onSaved={(created) => {
						setOpen(false);
						void openCustomer(created.id);
					}}
				/>
			</FormDialog>
		</PageBody>
	);
}
