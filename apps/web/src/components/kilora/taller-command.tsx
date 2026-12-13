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
import { useEffect, useState } from "react";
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
	const searching = open && !!workshopID && debounced.length >= 2;
	const compactQ = debounced.toLowerCase().replace(/[\s-]/g, "");

	useEffect(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
				event.preventDefault();
				onOpenChange(!open);
			}
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [open, onOpenChange]);

	useEffect(() => {
		if (!open) setSearch("");
	}, [open]);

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
		enabled: searching,
	});
	const vehicles = useQuery({
		...vehiclesPageQuery(workshopID, compactQ, [], 0, {}, 5),
		enabled: searching,
	});
	const customers = useQuery({
		...customersPageQuery(workshopID, compactQ, 0, 5),
		enabled: searching,
	});

	const go = (fn: () => unknown) => {
		onOpenChange(false);
		void fn();
	};

	const term = search.trim().toLowerCase();
	const matchesTerm = (...parts: string[]) =>
		!term || parts.some((p) => p.toLowerCase().includes(term));

	const quickActions = [
		...(canWrite
			? [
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
				]
			: []),
	].filter((item) => matchesTerm(item.label, item.keywords));

	const navLinks = [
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
		...(isAdmin
			? [
					{
						label: "Actividad",
						keywords: "bitacora auditoria historial cambios",
						icon: ShieldCheck,
						run: () => navigate({ to: "/taller/actividad" }),
					},
				]
			: []),
	].filter((item) => matchesTerm(item.label, item.keywords));

	const matchingBranches =
		branches.length > 1
			? [{ id: "", name: "Todas las sucursales" }, ...branches].filter((b) =>
					matchesTerm(b.name, "sucursal"),
				)
			: [];

	const orderRows = (orders.data?.items ?? []).slice(0, 5);
	const vehicleRows = (vehicles.data?.items ?? []).slice(0, 5);
	const customerRows = (customers.data?.items ?? []).slice(0, 5);
	const loadingResults =
		searching &&
		(orders.isFetching || vehicles.isFetching || customers.isFetching);
	const hasAny =
		orderRows.length > 0 ||
		vehicleRows.length > 0 ||
		customerRows.length > 0 ||
		quickActions.length > 0 ||
		navLinks.length > 0 ||
		matchingBranches.length > 0;

	return (
		<CommandDialog
			open={open}
			onOpenChange={onOpenChange}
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
				{!hasAny && !loadingResults && (
					<CommandEmpty className="wrap-anywhere">
						No encontramos resultados para «{search}».
					</CommandEmpty>
				)}
				{loadingResults &&
					!orderRows.length &&
					!vehicleRows.length &&
					!customerRows.length && (
						<p className="py-4 text-center text-xs text-ink-3">
							Buscando en el taller…
						</p>
					)}

				{orderRows.length > 0 && (
					<CommandGroup heading="Órdenes">
						{orderRows.map((o) => {
							const orderLabel = `${o.plate ? `${o.plate} · ` : ""}${o.reason}`;
							return (
								<CommandItem
									key={`order-${o.id}`}
									value={`order-${o.id}-${o.number}-${o.plate ?? ""}-${o.reason}`}
									onSelect={() =>
										go(() =>
											navigate({
												to: "/taller/ordenes/$orderId",
												params: { orderId: o.id },
											}),
										)
									}
								>
									<ClipboardList className="size-4 shrink-0" />
									<span className="shrink-0 font-mono text-xs font-semibold text-seal tabular-nums">
										#{o.number}
									</span>
									<span className="min-w-0 flex-1 truncate" title={orderLabel}>
										{orderLabel}
									</span>
									<span className="shrink-0 text-xs text-ink-3">
										{statusLabel(o.status)}
									</span>
								</CommandItem>
							);
						})}
					</CommandGroup>
				)}

				{vehicleRows.length > 0 && (
					<CommandGroup heading="Vehículos">
						{vehicleRows.map((v) => {
							const vehicleLabel = [v.make, v.model, v.year]
								.filter(Boolean)
								.join(" ");
							return (
								<CommandItem
									key={`vehicle-${v.id}`}
									value={`vehicle-${v.id}-${v.plate ?? ""}-${v.make}-${v.model}`}
									onSelect={() =>
										go(() =>
											navigate({
												to: "/taller/vehiculos/$vehicleId",
												params: { vehicleId: v.id },
											}),
										)
									}
								>
									<Car className="size-4 shrink-0" />
									<span className="shrink-0 font-mono text-xs font-semibold">
										{v.plate || "SIN PLACA"}
									</span>
									<span
										className="min-w-0 flex-1 truncate"
										title={vehicleLabel}
									>
										{vehicleLabel}
									</span>
									{v.customer?.full_name && (
										<span
											className="max-w-32 shrink-0 truncate text-xs text-ink-3"
											title={v.customer.full_name}
										>
											{v.customer.full_name}
										</span>
									)}
								</CommandItem>
							);
						})}
					</CommandGroup>
				)}

				{customerRows.length > 0 && (
					<CommandGroup heading="Clientes">
						{customerRows.map((c) => (
							<CommandItem
								key={`customer-${c.id}`}
								value={`customer-${c.id}-${c.full_name}-${c.phone ?? ""}`}
								onSelect={() =>
									go(() =>
										navigate({
											to: "/taller/clientes/$customerId",
											params: { customerId: c.id },
										}),
									)
								}
							>
								<Users className="size-4 shrink-0" />
								<span className="min-w-0 flex-1 truncate" title={c.full_name}>
									{c.full_name}
								</span>
								{c.phone && (
									<span className="shrink-0 font-mono text-xs text-ink-3 tabular-nums">
										{phone(c.phone)}
									</span>
								)}
							</CommandItem>
						))}
					</CommandGroup>
				)}

				{(orderRows.length > 0 ||
					vehicleRows.length > 0 ||
					customerRows.length > 0) &&
					(quickActions.length > 0 || navLinks.length > 0) && (
						<CommandSeparator />
					)}

				{quickActions.length > 0 && (
					<CommandGroup heading="Acciones rápidas">
						{quickActions.map((item) => (
							<CommandItem
								key={item.label}
								value={`${item.label} ${item.keywords}`}
								onSelect={() => go(item.run)}
							>
								<item.icon className="size-4 shrink-0 text-seal" />
								<span>{item.label}</span>
							</CommandItem>
						))}
					</CommandGroup>
				)}

				{navLinks.length > 0 && (
					<CommandGroup heading="Ir a">
						{navLinks.map((item) => (
							<CommandItem
								key={item.label}
								value={`${item.label} ${item.keywords}`}
								onSelect={() => go(item.run)}
							>
								<item.icon className="size-4 shrink-0" />
								<span>{item.label}</span>
							</CommandItem>
						))}
					</CommandGroup>
				)}

				{matchingBranches.length > 0 && (
					<>
						<CommandSeparator />
						<CommandGroup heading="Cambiar sucursal">
							{matchingBranches.map((b) => (
								<CommandItem
									key={`branch-${b.id || "all"}`}
									value={`sucursal ${b.name}`}
									onSelect={() => go(() => onSelectBranch(b.id))}
								>
									<MapPin className="size-4 shrink-0" />
									<span className="flex-1 truncate" title={b.name}>
										{b.name}
									</span>
									{b.id === activeBranch && (
										<Check
											className="size-4 shrink-0 text-seal"
											aria-label="Actual"
										/>
									)}
								</CommandItem>
							))}
						</CommandGroup>
					</>
				)}
			</CommandList>
		</CommandDialog>
	);
}
