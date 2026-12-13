import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import {
	Building2,
	Car,
	Check,
	ClipboardList,
	FileText,
	LayoutDashboard,
	LayoutTemplate,
	MapPin,
	Plus,
	ShieldCheck,
	Users,
} from "lucide-react";
import { useEffect, useEffectEvent, useState } from "react";
import {
	CommandDialog,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
	CommandSeparator,
} from "@/components/ui/command";
import { customersPageQuery } from "@/features/taller/customers";
import { ordersPageQuery } from "@/features/taller/orders";
import { vehiclesPageQuery } from "@/features/taller/vehicles";
import { phone, statusLabel } from "@/lib/format";
import { useDebouncedValue } from "@/lib/use-debounced-value";

type BranchOption = { id: string; name: string };
type NavigateFn = ReturnType<typeof useNavigate>;
type CommandActionItem = {
	label: string;
	keywords: string;
	icon: typeof Plus;
	run: () => unknown;
};
type OrderRow = {
	id: string;
	number: number;
	plate?: string | null;
	reason: string;
	status: Parameters<typeof statusLabel>[0];
};
type VehicleRow = {
	id: string;
	plate?: string | null;
	make: string;
	model: string;
	year?: number | null;
	customer?: { full_name?: string | null } | null;
};
type CustomerRow = {
	id: string;
	full_name: string;
	phone?: string | null;
};

function matchesSearchTerm(term: string, ...parts: string[]) {
	return !term || parts.some((part) => part.toLowerCase().includes(term));
}

function buildQuickActions(
	canWrite: boolean,
	navigate: NavigateFn,
	term: string,
): CommandActionItem[] {
	if (!canWrite) return [];
	const items: CommandActionItem[] = [
		{
			label: "Nueva orden de trabajo",
			keywords: "crear recibir carro ingreso orden",
			icon: Plus,
			run: () =>
				navigate({
					to: "/taller/ordenes/nueva",
					search: { vehiculo: undefined },
				}),
		},
		{
			label: "Nueva cotización",
			keywords: "presupuesto mostrador cotizar",
			icon: FileText,
			run: () =>
				navigate({
					to: "/taller/cotizaciones/nueva",
					search: { cliente: undefined },
				}),
		},
	];
	return items.filter((item) =>
		matchesSearchTerm(term, item.label, item.keywords),
	);
}

function buildNavLinks(
	isAdmin: boolean,
	navigate: NavigateFn,
	term: string,
): CommandActionItem[] {
	const items: CommandActionItem[] = [
		{
			label: "Resumen",
			keywords: "inicio dashboard tablero",
			icon: LayoutDashboard,
			run: () => navigate({ to: "/taller" }),
		},
		{
			label: "Órdenes de trabajo",
			keywords: "reparaciones taller ordenes",
			icon: ClipboardList,
			run: () => navigate({ to: "/taller/ordenes" }),
		},
		{
			label: "Cotizaciones",
			keywords: "presupuestos precios",
			icon: FileText,
			run: () => navigate({ to: "/taller/cotizaciones" }),
		},
		{
			label: "Plantillas de cotización",
			keywords: "reutilizar servicios frecuentes plantillas",
			icon: LayoutTemplate,
			run: () => navigate({ to: "/taller/cotizaciones/plantillas" }),
		},
		{
			label: "Vehículos",
			keywords: "carros placas flotilla",
			icon: Car,
			run: () => navigate({ to: "/taller/vehiculos" }),
		},
		{
			label: "Clientes",
			keywords: "contactos telefonos propietarios",
			icon: Users,
			run: () => navigate({ to: "/taller/clientes" }),
		},
		{
			label: "Mi taller",
			keywords: "configuracion sucursales equipo miembros",
			icon: Building2,
			run: () => navigate({ to: "/taller/configuracion" }),
		},
	];
	if (isAdmin) {
		items.push({
			label: "Actividad",
			keywords: "bitacora auditoria historial cambios",
			icon: ShieldCheck,
			run: () => navigate({ to: "/taller/actividad" }),
		});
	}
	return items.filter((item) =>
		matchesSearchTerm(term, item.label, item.keywords),
	);
}

function buildMatchingBranches(branches: BranchOption[], term: string) {
	if (branches.length <= 1) return [];
	return [{ id: "", name: "Todas las sucursales" }, ...branches].filter(
		(branch) => matchesSearchTerm(term, branch.name, "sucursal"),
	);
}

function OrderCommandGroup({
	rows,
	onSelectOrder,
}: {
	rows: OrderRow[];
	onSelectOrder: (orderId: string) => void;
}) {
	if (rows.length === 0) return null;
	return (
		<CommandGroup heading="Órdenes">
			{rows.map((order) => {
				const orderLabel = `${order.plate ? `${order.plate} · ` : ""}${order.reason}`;
				return (
					<CommandItem
						key={`order-${order.id}`}
						value={`order-${order.id}-${order.number}-${order.plate ?? ""}-${order.reason}`}
						onSelect={() => onSelectOrder(order.id)}
					>
						<ClipboardList className="size-4 shrink-0" />
						<span className="shrink-0 font-mono text-xs font-semibold text-seal tabular-nums">
							#{order.number}
						</span>
						<span className="min-w-0 flex-1 truncate" title={orderLabel}>
							{orderLabel}
						</span>
						<span className="shrink-0 text-xs text-ink-3">
							{statusLabel(order.status)}
						</span>
					</CommandItem>
				);
			})}
		</CommandGroup>
	);
}

function VehicleCommandGroup({
	rows,
	onSelectVehicle,
}: {
	rows: VehicleRow[];
	onSelectVehicle: (vehicleId: string) => void;
}) {
	if (rows.length === 0) return null;
	return (
		<CommandGroup heading="Vehículos">
			{rows.map((vehicle) => {
				const vehicleLabel = [vehicle.make, vehicle.model, vehicle.year]
					.filter(Boolean)
					.join(" ");
				return (
					<CommandItem
						key={`vehicle-${vehicle.id}`}
						value={`vehicle-${vehicle.id}-${vehicle.plate ?? ""}-${vehicle.make}-${vehicle.model}`}
						onSelect={() => onSelectVehicle(vehicle.id)}
					>
						<Car className="size-4 shrink-0" />
						<span className="shrink-0 font-mono text-xs font-semibold">
							{vehicle.plate || "SIN PLACA"}
						</span>
						<span className="min-w-0 flex-1 truncate" title={vehicleLabel}>
							{vehicleLabel}
						</span>
						{vehicle.customer?.full_name && (
							<span
								className="max-w-32 shrink-0 truncate text-xs text-ink-3"
								title={vehicle.customer.full_name}
							>
								{vehicle.customer.full_name}
							</span>
						)}
					</CommandItem>
				);
			})}
		</CommandGroup>
	);
}

function CustomerCommandGroup({
	rows,
	onSelectCustomer,
}: {
	rows: CustomerRow[];
	onSelectCustomer: (customerId: string) => void;
}) {
	if (rows.length === 0) return null;
	return (
		<CommandGroup heading="Clientes">
			{rows.map((customer) => (
				<CommandItem
					key={`customer-${customer.id}`}
					value={`customer-${customer.id}-${customer.full_name}-${customer.phone ?? ""}`}
					onSelect={() => onSelectCustomer(customer.id)}
				>
					<Users className="size-4 shrink-0" />
					<span className="min-w-0 flex-1 truncate" title={customer.full_name}>
						{customer.full_name}
					</span>
					{customer.phone && (
						<span className="shrink-0 font-mono text-xs text-ink-3 tabular-nums">
							{phone(customer.phone)}
						</span>
					)}
				</CommandItem>
			))}
		</CommandGroup>
	);
}

function ActionCommandGroup({
	heading,
	items,
	iconClassName,
	onRun,
}: {
	heading: string;
	items: CommandActionItem[];
	iconClassName?: string;
	onRun: (fn: () => unknown) => void;
}) {
	if (items.length === 0) return null;
	return (
		<CommandGroup heading={heading}>
			{items.map((item) => (
				<CommandItem
					key={item.label}
					value={`${item.label} ${item.keywords}`}
					onSelect={() => onRun(item.run)}
				>
					<item.icon className={iconClassName ?? "size-4 shrink-0"} />
					<span>{item.label}</span>
				</CommandItem>
			))}
		</CommandGroup>
	);
}

function BranchCommandGroup({
	branches,
	activeBranch,
	onSelectBranch,
}: {
	branches: BranchOption[];
	activeBranch: string;
	onSelectBranch: (id: string) => void;
}) {
	if (branches.length === 0) return null;
	return (
		<>
			<CommandSeparator />
			<CommandGroup heading="Cambiar sucursal">
				{branches.map((branch) => (
					<CommandItem
						key={`branch-${branch.id || "all"}`}
						value={`sucursal ${branch.name}`}
						onSelect={() => onSelectBranch(branch.id)}
					>
						<MapPin className="size-4 shrink-0" />
						<span className="flex-1 truncate" title={branch.name}>
							{branch.name}
						</span>
						{branch.id === activeBranch && (
							<Check
								className="size-4 shrink-0 text-seal"
								aria-label="Actual"
							/>
						)}
					</CommandItem>
				))}
			</CommandGroup>
		</>
	);
}

function isCommandShortcut(event: KeyboardEvent) {
	return (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k";
}

function CommandSearchStatus({
	search,
	hasAny,
	hasSearchResults,
	loadingResults,
}: {
	search: string;
	hasAny: boolean;
	hasSearchResults: boolean;
	loadingResults: boolean;
}) {
	if (!hasAny && !loadingResults) {
		return (
			<CommandEmpty className="wrap-anywhere">
				No encontramos resultados para «{search}».
			</CommandEmpty>
		);
	}
	if (loadingResults && !hasSearchResults) {
		return (
			<p className="py-4 text-center text-xs text-ink-3">
				Buscando en el taller…
			</p>
		);
	}
	return null;
}

function useTallerCommandQueries({
	workshopID,
	activeBranch,
	debounced,
	enabled,
}: {
	workshopID: string;
	activeBranch: string;
	debounced: string;
	enabled: boolean;
}) {
	const compactQ = debounced.toLowerCase().replace(/[\s-]/g, "");
	const orders = useQuery({
		...ordersPageQuery(
			workshopID,
			debounced.toLowerCase(),
			[],
			0,
			activeBranch || undefined,
			{},
			5,
		),
		enabled,
	});
	const vehicles = useQuery({
		...vehiclesPageQuery(workshopID, compactQ, [], 0, {}, 5),
		enabled,
	});
	const customers = useQuery({
		...customersPageQuery(workshopID, compactQ, 0, 5),
		enabled,
	});

	return {
		orderRows: (orders.data?.items ?? []).slice(0, 5),
		vehicleRows: (vehicles.data?.items ?? []).slice(0, 5),
		customerRows: (customers.data?.items ?? []).slice(0, 5),
		loadingResults:
			enabled &&
			(orders.isFetching || vehicles.isFetching || customers.isFetching),
	};
}

export function TallerCommand({
	open,
	onOpenChange,
	workshopID,
	activeBranch,
	branches,
	onSelectBranch,
	canWrite,
	isAdmin,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	workshopID: string;
	activeBranch: string;
	branches: BranchOption[];
	onSelectBranch: (id: string) => void;
	canWrite: boolean;
	isAdmin: boolean;
}) {
	const navigate = useNavigate();
	const [search, setSearch] = useState("");
	const debounced = useDebouncedValue(search.trim(), 220);
	const searching = open && Boolean(workshopID) && debounced.length >= 2;

	const handleOpenChange = (next: boolean) => {
		if (!next) setSearch("");
		onOpenChange(next);
	};

	const handleToggleShortcut = useEffectEvent(() => {
		handleOpenChange(!open);
	});

	useEffect(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			if (!isCommandShortcut(event)) return;
			event.preventDefault();
			handleToggleShortcut();
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, []);

	const { orderRows, vehicleRows, customerRows, loadingResults } =
		useTallerCommandQueries({
			workshopID,
			activeBranch,
			debounced,
			enabled: searching,
		});

	const go = (fn: () => unknown) => {
		handleOpenChange(false);
		void fn();
	};

	const term = search.trim().toLowerCase();
	const quickActions = buildQuickActions(canWrite, navigate, term);
	const navLinks = buildNavLinks(isAdmin, navigate, term);
	const matchingBranches = buildMatchingBranches(branches, term);

	const hasSearchResults =
		orderRows.length + vehicleRows.length + customerRows.length > 0;
	const hasNavigation = quickActions.length + navLinks.length > 0;
	const hasAny =
		hasSearchResults || hasNavigation || matchingBranches.length > 0;

	return (
		<CommandDialog
			open={open}
			onOpenChange={handleOpenChange}
			shouldFilter={false}
			title="Búsqueda rápida del taller"
			description="Buscá por placa, cliente, orden o navegá a cualquier sección."
		>
			<CommandInput
				placeholder="Buscar placa, cliente, orden o ir a…"
				value={search}
				onValueChange={setSearch}
			/>
			<CommandList className="max-h-[380px]">
				<CommandSearchStatus
					search={search}
					hasAny={hasAny}
					hasSearchResults={hasSearchResults}
					loadingResults={loadingResults}
				/>

				<OrderCommandGroup
					rows={orderRows}
					onSelectOrder={(orderId) =>
						go(() =>
							navigate({
								to: "/taller/ordenes/$orderId",
								params: { orderId },
							}),
						)
					}
				/>
				<VehicleCommandGroup
					rows={vehicleRows}
					onSelectVehicle={(vehicleId) =>
						go(() =>
							navigate({
								to: "/taller/vehiculos/$vehicleId",
								params: { vehicleId },
							}),
						)
					}
				/>
				<CustomerCommandGroup
					rows={customerRows}
					onSelectCustomer={(customerId) =>
						go(() =>
							navigate({
								to: "/taller/clientes/$customerId",
								params: { customerId },
							}),
						)
					}
				/>

				{hasSearchResults && hasNavigation && <CommandSeparator />}

				<ActionCommandGroup
					heading="Acciones rápidas"
					items={quickActions}
					iconClassName="size-4 shrink-0 text-seal"
					onRun={go}
				/>
				<ActionCommandGroup heading="Ir a" items={navLinks} onRun={go} />
				<BranchCommandGroup
					branches={matchingBranches}
					activeBranch={activeBranch}
					onSelectBranch={(id) => go(() => onSelectBranch(id))}
				/>
			</CommandList>
		</CommandDialog>
	);
}
