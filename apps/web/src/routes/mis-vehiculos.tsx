import { useQuery } from "@tanstack/react-query";
import {
	createFileRoute,
	Link,
	Outlet,
	redirect,
	useNavigate,
	useRouterState,
} from "@tanstack/react-router";
import {
	Building2,
	Car,
	Check,
	ChevronsUpDown,
	LogOut,
	Monitor,
	Moon,
	Plus,
	Search,
	Smartphone,
	Sun,
	UserRound,
} from "lucide-react";
import { useTheme } from "next-themes";
import { useState } from "react";
import { toast } from "sonner";
import { AssistantChat } from "@/components/kilora/assistant-chat";
import { AssistantProvider } from "@/components/kilora/assistant-context";
import { DemoBanner } from "@/components/kilora/demo";
import {
	canOfferInstall,
	InstallAppDialog,
} from "@/components/kilora/install-app-dialog";
import { OwnerCommand } from "@/components/kilora/owner-command";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { meQuery, useLogout } from "@/lib/auth";
import { initials } from "@/lib/format";
import { ownerVehiclesQuery } from "@/lib/owner";
import { useInstallSupport } from "@/lib/pwa";
import { cn } from "@/lib/utils";

export const OWNER_ADD_SERVICE_EVENT = "kilora:owner-add-service";
export const OWNER_ADD_VEHICLE_EVENT = "kilora:owner-add-vehicle";

let pendingAddServiceVehicleId: string | null = null;

export function consumePendingAddService(vehicleId: string): boolean {
	if (pendingAddServiceVehicleId === vehicleId) {
		pendingAddServiceVehicleId = null;
		return true;
	}
	return false;
}

export const Route = createFileRoute("/mis-vehiculos")({
	beforeLoad: async ({ context, location }) => {
		const me = await context.queryClient.ensureQueryData(meQuery());
		if (!me)
			throw redirect({ to: "/login", search: { redirect: location.href } });
		return { me };
	},
	component: Layout,
});

function Layout() {
	const { me } = Route.useRouteContext();
	const logout = useLogout();
	const navigate = useNavigate();
	const { theme, setTheme } = useTheme();
	const [commandOpen, setCommandOpen] = useState(false);
	const [installOpen, setInstallOpen] = useState(false);
	const installSupport = useInstallSupport();
	const pathname = useRouterState({
		select: (state) => state.location.pathname,
	});
	const onAccount =
		pathname === "/mis-vehiculos/cuenta" ||
		pathname.startsWith("/mis-vehiculos/cuenta/");
	const onVehicles = !onAccount;
	const activeVehicleId = (() => {
		const match = /^\/mis-vehiculos\/([^/]+)$/.exec(pathname);
		if (!match || match[1] === "cuenta" || match[1] === "escanear") return null;
		return match[1];
	})();
	const { data: vehicles = [] } = useQuery({
		...ownerVehiclesQuery(),
		enabled: onVehicles,
	});
	const activeVehicle = activeVehicleId
		? vehicles.find((v) => v.id === activeVehicleId)
		: undefined;

	const triggerQuickAdd = () => {
		if (activeVehicleId) {
			window.dispatchEvent(new CustomEvent(OWNER_ADD_SERVICE_EVENT));
			return;
		}
		if (vehicles.length === 1 && vehicles[0]?.id) {
			const targetId = vehicles[0].id;
			pendingAddServiceVehicleId = targetId;
			void navigate({
				to: "/mis-vehiculos/$vehicleId",
				params: { vehicleId: targetId },
			});
			return;
		}
		if (vehicles.length > 1) {
			setCommandOpen(true);
			return;
		}
		window.dispatchEvent(new CustomEvent(OWNER_ADD_VEHICLE_EVENT));
	};

	const signOut = async () => {
		try {
			await logout.mutateAsync();
			await navigate({
				to: "/login",
				search: { redirect: undefined },
			});
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "No se pudo cerrar sesión.",
			);
		}
	};

	return (
		<AssistantProvider>
			<div className="min-h-dvh bg-background">
				<DemoBanner email={me.user.email} />
				<header className="sticky top-0 z-40 border-b bg-card/85 backdrop-blur-md supports-[backdrop-filter]:bg-card/75 print:hidden">
					<div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-4 sm:h-16 sm:px-6 lg:px-8">
						<Link
							to="/mis-vehiculos"
							className="font-display text-lg font-bold tracking-[0.22em] sm:text-xl"
						>
							KILORA
						</Link>

						<nav
							aria-label="Navegación principal"
							className="ml-3 hidden items-center gap-1 md:flex"
						>
							<Link
								to="/mis-vehiculos"
								aria-current={onVehicles ? "page" : undefined}
								className={cn(
									"pressable rounded-md px-3 py-1.5 text-sm font-medium",
									onVehicles
										? "bg-seal-soft text-seal dark:bg-accent dark:text-accent-foreground"
										: "text-ink-2 hover:bg-secondary hover:text-foreground",
								)}
							>
								Mis vehículos
							</Link>
							<Link
								to="/mis-vehiculos/cuenta"
								aria-current={onAccount ? "page" : undefined}
								className={cn(
									"pressable rounded-md px-3 py-1.5 text-sm font-medium",
									onAccount
										? "bg-seal-soft text-seal dark:bg-accent dark:text-accent-foreground"
										: "text-ink-2 hover:bg-secondary hover:text-foreground",
								)}
							>
								Mi cuenta
							</Link>
							{me.memberships.length > 0 && (
								<>
									<span aria-hidden className="mx-1 h-4 w-px bg-border" />
									<Link
										to="/taller"
										className="pressable inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium text-ink-2 hover:bg-secondary hover:text-foreground"
									>
										<Building2 className="size-3.5" aria-hidden />
										Panel del taller
									</Link>
								</>
							)}
						</nav>

						{activeVehicle && vehicles.length > 1 && (
							<div className="hidden items-center gap-2 lg:flex">
								<span aria-hidden className="text-ink-3">
									/
								</span>
								<DropdownMenu>
									<DropdownMenuTrigger asChild>
										<Button
											type="button"
											variant="outline"
											size="sm"
											className="h-8 max-w-60 gap-1.5 bg-background/60 px-2.5 text-xs font-medium"
										>
											<Car className="size-3.5 shrink-0 text-ink-3" />
											<span
												className="truncate"
												title={`${activeVehicle.make} ${activeVehicle.model}${activeVehicle.plate ? ` · ${activeVehicle.plate}` : ""}`}
											>
												{activeVehicle.make} {activeVehicle.model}
												{activeVehicle.plate ? ` · ${activeVehicle.plate}` : ""}
											</span>
											<ChevronsUpDown className="size-3 shrink-0 text-ink-3" />
										</Button>
									</DropdownMenuTrigger>
									<DropdownMenuContent align="start" className="w-64">
										<DropdownMenuLabel className="text-xs font-medium text-ink-3">
											Cambiar de vehículo
										</DropdownMenuLabel>
										{vehicles.map((vehicle) => {
											const current = vehicle.id === activeVehicle.id;
											const vehicleLabel = `${vehicle.make} ${vehicle.model}${vehicle.year ? ` ${vehicle.year}` : ""}`;
											return (
												<DropdownMenuItem
													key={vehicle.id}
													onSelect={() =>
														void navigate({
															to: "/mis-vehiculos/$vehicleId",
															params: { vehicleId: vehicle.id },
														})
													}
													className="gap-2"
												>
													<Check
														className={cn(
															"size-3.5 shrink-0 text-seal",
															!current && "opacity-0",
														)}
													/>
													<span
														className="min-w-0 flex-1 truncate"
														title={vehicleLabel}
													>
														{vehicleLabel}
													</span>
													{vehicle.plate && (
														<span className="shrink-0 whitespace-nowrap font-mono text-[11px] text-ink-3 uppercase">
															{vehicle.plate}
														</span>
													)}
												</DropdownMenuItem>
											);
										})}
									</DropdownMenuContent>
								</DropdownMenu>
							</div>
						)}

						<div className="ml-auto flex items-center gap-2">
							<button
								type="button"
								onClick={() => setCommandOpen(true)}
								className="pressable hidden h-9 w-48 items-center gap-2 rounded-md border bg-background/60 px-2.5 text-left text-[13px] text-ink-3 hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none md:flex lg:w-56"
							>
								<Search className="size-3.5 shrink-0" aria-hidden />
								<span className="flex-1 truncate">Ir a un vehículo…</span>
								<kbd className="inline-flex h-5 items-center rounded border bg-card px-1.5 font-sans text-xs leading-none font-medium text-ink-3">
									⌘K
								</kbd>
							</button>

							<DropdownMenu>
								<DropdownMenuTrigger asChild>
									<Button
										type="button"
										variant="ghost"
										className="h-10 gap-2 px-1.5 sm:pr-2"
									>
										<span
											aria-hidden
											className="grid size-8 shrink-0 place-items-center rounded-full bg-seal text-[11px] font-semibold tracking-wide text-primary-foreground"
										>
											{initials(me.user.full_name)}
										</span>
										<span
											className="hidden max-w-40 truncate text-sm font-medium sm:inline"
											title={me.user.full_name}
										>
											{me.user.full_name}
										</span>
										<span className="sr-only sm:hidden">
											{me.user.full_name}
										</span>
									</Button>
								</DropdownMenuTrigger>
								<DropdownMenuContent align="end" className="w-64">
									<DropdownMenuLabel className="font-normal">
										<span
											className="block truncate text-sm font-semibold text-foreground"
											title={me.user.full_name}
										>
											{me.user.full_name}
										</span>
										<span
											className="block truncate text-xs text-ink-3"
											title={me.user.email}
										>
											{me.user.email}
										</span>
									</DropdownMenuLabel>
									<DropdownMenuSeparator />
									<DropdownMenuLabel className="text-xs font-medium text-ink-3">
										Apariencia
									</DropdownMenuLabel>
									<div className="grid grid-cols-3 gap-1 px-2 pb-1.5">
										{(
											[
												["light", "Claro", Sun],
												["dark", "Oscuro", Moon],
												["system", "Auto", Monitor],
											] as const
										).map(([value, label, Icon]) => {
											const activeTheme = (theme ?? "light") === value;
											return (
												<button
													key={value}
													type="button"
													aria-pressed={activeTheme}
													onClick={() => setTheme(value)}
													className={cn(
														"flex flex-col items-center gap-1 rounded-md border px-2 py-1.5 text-[11px] font-medium transition-colors",
														activeTheme
															? "border-seal bg-seal-soft text-seal dark:border-primary dark:bg-accent dark:text-accent-foreground"
															: "border-transparent bg-secondary/60 text-ink-2 hover:bg-secondary",
													)}
												>
													<Icon className="size-3.5" aria-hidden />
													{label}
												</button>
											);
										})}
									</div>
									<DropdownMenuSeparator />
									{me.memberships.length > 0 && (
										<DropdownMenuItem asChild>
											<Link to="/taller">
												<Building2 className="size-4" />
												Panel del taller
											</Link>
										</DropdownMenuItem>
									)}
									<DropdownMenuItem asChild>
										<Link to="/mis-vehiculos/cuenta">
											<UserRound className="size-4" />
											Mi cuenta
										</Link>
									</DropdownMenuItem>
									{canOfferInstall(installSupport) && (
										<DropdownMenuItem onSelect={() => setInstallOpen(true)}>
											<Smartphone className="size-4" />
											Instalar Kilora
										</DropdownMenuItem>
									)}
									<DropdownMenuSeparator />
									<DropdownMenuItem
										variant="destructive"
										disabled={logout.isPending}
										onSelect={() => void signOut()}
									>
										<LogOut className="size-4" />
										{logout.isPending ? "Cerrando sesión…" : "Cerrar sesión"}
									</DropdownMenuItem>
								</DropdownMenuContent>
							</DropdownMenu>
						</div>
					</div>
				</header>
				<Outlet />
				<InstallAppDialog
					open={installOpen}
					support={installSupport}
					onOpenChange={setInstallOpen}
				/>
				<nav
					aria-label="Navegación móvil del propietario"
					className="fixed inset-x-0 bottom-0 z-30 border-t bg-card/95 pb-[env(safe-area-inset-bottom,0px)] backdrop-blur md:hidden print:hidden select-none [-webkit-touch-callout:none]"
				>
					<ul
						className={cn(
							"grid h-16",
							onVehicles ? "grid-cols-3" : "grid-cols-2",
						)}
					>
						<li>
							<Link
								to="/mis-vehiculos"
								aria-current={onVehicles ? "page" : undefined}
								className={cn(
									"relative flex h-full touch-manipulation flex-col items-center justify-center gap-1 px-2 text-[11px] font-medium text-ink-3 transition-colors [&_svg]:transition-[scale] [&_svg]:duration-150 [&_svg]:ease-out active:[&_svg]:scale-90",
									onVehicles && "font-semibold text-seal",
								)}
							>
								{onVehicles && (
									<span className="absolute top-0 right-4 left-4 h-0.5 rounded-b bg-seal" />
								)}
								<Car className="size-5" aria-hidden="true" />
								<span className="max-w-full truncate">Mis vehículos</span>
							</Link>
						</li>
						{onVehicles && (
							<li>
								<button
									type="button"
									onClick={triggerQuickAdd}
									aria-label={
										activeVehicleId || vehicles.length > 0
											? "Agregar servicio"
											: "Registrar vehículo"
									}
									className="flex h-full w-full touch-manipulation flex-col items-center justify-center gap-1 px-2 text-[11px] font-semibold text-seal transition-colors hover:text-seal/80 [&_svg]:transition-[scale] [&_svg]:duration-150 [&_svg]:ease-out active:[&_svg]:scale-90"
								>
									<span
										aria-hidden
										className="grid size-7 place-items-center rounded-full bg-seal text-primary-foreground shadow-xs"
									>
										<Plus className="size-4" />
									</span>
									<span className="max-w-full truncate">
										{activeVehicleId || vehicles.length > 0
											? "Agregar servicio"
											: "Nuevo vehículo"}
									</span>
								</button>
							</li>
						)}
						<li>
							<Link
								to="/mis-vehiculos/cuenta"
								aria-current={onAccount ? "page" : undefined}
								className={cn(
									"relative flex h-full touch-manipulation flex-col items-center justify-center gap-1 px-2 text-[11px] font-medium text-ink-3 transition-colors [&_svg]:transition-[scale] [&_svg]:duration-150 [&_svg]:ease-out active:[&_svg]:scale-90",
									onAccount && "font-semibold text-seal",
								)}
							>
								{onAccount && (
									<span className="absolute top-0 right-4 left-4 h-0.5 rounded-b bg-seal" />
								)}
								<UserRound className="size-5" aria-hidden="true" />
								<span className="max-w-full truncate">Mi cuenta</span>
							</Link>
						</li>
					</ul>
				</nav>
				<OwnerCommand
					open={commandOpen}
					onOpenChange={setCommandOpen}
					hasWorkshops={me.memberships.length > 0}
				/>
				<AssistantChat
					key={me.user.id}
					userID={me.user.id}
					mode="propietario"
					userName={me.user.full_name}
				/>
			</div>
		</AssistantProvider>
	);
}
