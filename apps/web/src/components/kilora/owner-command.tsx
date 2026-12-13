import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Building2, Car, Monitor, Moon, Sun, UserRound } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useEffectEvent, useMemo, useState } from "react";
import {
	CommandDialog,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
	CommandSeparator,
} from "@/components/ui/command";
import { km } from "@/lib/format";
import { ownerVehiclesQuery } from "@/lib/owner";

export function OwnerCommand({
	open,
	onOpenChange,
	hasWorkshops,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	hasWorkshops: boolean;
}) {
	const navigate = useNavigate();
	const { setTheme } = useTheme();
	const [search, setSearch] = useState("");
	const { data: vehicles = [] } = useQuery({
		...ownerVehiclesQuery(),
		enabled: open,
	});

	const handleOpenChange = (next: boolean) => {
		if (!next) setSearch("");
		onOpenChange(next);
	};

	const handleToggleShortcut = useEffectEvent(() => {
		handleOpenChange(!open);
	});

	useEffect(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
				event.preventDefault();
				handleToggleShortcut();
			}
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, []);

	const visibleVehicles = useMemo(() => {
		const term = search.trim().toLowerCase();
		const matching = term
			? vehicles.filter((vehicle) =>
					`${vehicle.make} ${vehicle.model} ${vehicle.year ?? ""} ${vehicle.plate ?? ""}`
						.toLowerCase()
						.includes(term),
				)
			: vehicles;
		return matching.slice(0, 50);
	}, [vehicles, search]);

	const go = (fn: () => unknown) => {
		handleOpenChange(false);
		void fn();
	};

	return (
		<CommandDialog
			open={open}
			onOpenChange={handleOpenChange}
			title="Búsqueda rápida"
			description="Saltá a uno de tus vehículos, cambiá de sección o ajustá la apariencia."
		>
			<CommandInput
				value={search}
				onValueChange={setSearch}
				placeholder="Buscar vehículo por marca, modelo o placa…"
			/>
			<CommandList>
				<CommandEmpty>No encontramos coincidencias.</CommandEmpty>
				{visibleVehicles.length > 0 && (
					<CommandGroup heading="Mis vehículos">
						{visibleVehicles.map((vehicle) => {
							const vehicleLabel = `${vehicle.make} ${vehicle.model}${vehicle.year ? ` ${vehicle.year}` : ""}`;
							return (
								<CommandItem
									key={vehicle.id}
									value={`${vehicle.make} ${vehicle.model} ${vehicle.year ?? ""} ${vehicle.plate ?? ""}`}
									onSelect={() =>
										go(() =>
											navigate({
												to: "/mis-vehiculos/$vehicleId",
												params: { vehicleId: vehicle.id },
											}),
										)
									}
								>
									<Car className="size-4 shrink-0 text-ink-3" />
									<span
										className="min-w-0 flex-1 truncate"
										title={vehicleLabel}
									>
										{vehicleLabel}
									</span>
									{vehicle.plate && (
										<span className="shrink-0 whitespace-nowrap rounded border bg-secondary px-1.5 py-0.5 font-mono text-[11px] uppercase">
											{vehicle.plate}
										</span>
									)}
									{vehicle.last_odometer_km != null && (
										<span className="hidden shrink-0 whitespace-nowrap font-mono text-xs text-ink-3 tabular-nums sm:inline">
											{km(vehicle.last_odometer_km)}
										</span>
									)}
								</CommandItem>
							);
						})}
					</CommandGroup>
				)}
				<CommandSeparator />
				<CommandGroup heading="Navegación">
					<CommandItem
						value="mis vehículos listado inicio"
						onSelect={() => go(() => navigate({ to: "/mis-vehiculos" }))}
					>
						<Car className="size-4 text-ink-3" />
						Mis vehículos
					</CommandItem>
					<CommandItem
						value="mi cuenta perfil contraseña correos notificaciones"
						onSelect={() => go(() => navigate({ to: "/mis-vehiculos/cuenta" }))}
					>
						<UserRound className="size-4 text-ink-3" />
						Mi cuenta
					</CommandItem>
					{hasWorkshops && (
						<CommandItem
							value="panel del taller administracion ordenes"
							onSelect={() => go(() => navigate({ to: "/taller" }))}
						>
							<Building2 className="size-4 text-ink-3" />
							Panel del taller
						</CommandItem>
					)}
				</CommandGroup>
				<CommandSeparator />
				<CommandGroup heading="Apariencia">
					<CommandItem
						value="tema claro light apariencia"
						onSelect={() => go(() => setTheme("light"))}
					>
						<Sun className="size-4 text-ink-3" />
						Tema claro
					</CommandItem>
					<CommandItem
						value="tema oscuro dark apariencia"
						onSelect={() => go(() => setTheme("dark"))}
					>
						<Moon className="size-4 text-ink-3" />
						Tema oscuro
					</CommandItem>
					<CommandItem
						value="tema automatico sistema apariencia"
						onSelect={() => go(() => setTheme("system"))}
					>
						<Monitor className="size-4 text-ink-3" />
						Tema según el sistema
					</CommandItem>
				</CommandGroup>
			</CommandList>
		</CommandDialog>
	);
}
