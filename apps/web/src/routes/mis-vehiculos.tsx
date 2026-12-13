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
	Search,
	Smartphone,
	Sparkles,
	Sun,
	UserRound,
} from "lucide-react";
import { useTheme } from "next-themes";
import { lazy, Suspense, useEffect, useState } from "react";
import { toast } from "sonner";
import {
	AssistantProvider,
	useAssistantRequest,
} from "@/components/kilora/assistant-context";
import { DemoBanner } from "@/components/kilora/demo";
import { InstallAppDialog } from "@/components/kilora/install-app-dialog";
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
import { canOfferInstall, useInstallSupport } from "@/lib/pwa";
import { cn } from "@/lib/utils";

const LazyAssistantChat = lazy(() =>
	import("@/components/kilora/assistant-chat").then((m) => ({
		default: m.AssistantChat,
	})),
);
const LazyOwnerCommand = lazy(() =>
	import("@/components/kilora/owner-command").then((m) => ({
		default: m.OwnerCommand,
	})),
);

function OwnerAssistantHost({
	userID,
	userName,
	open,
	onOpenChange,
}: {
	userID: string;
	userName: string;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const assistant = useAssistantRequest();
	if (!open && !assistant?.request) return null;
	return (
		<Suspense fallback={null}>
			<LazyAssistantChat
				key={userID}
				userID={userID}
				mode="propietario"
				userName={userName}
				open={open}
				onOpenChange={onOpenChange}
				hideFloatingTrigger
			/>
		</Suspense>
	);
}

export const OWNER_ADD_SERVICE_EVENT = "kilora:owner-add-service";
export const OWNER_ADD_VEHICLE_EVENT = "kilora:owner-add-vehicle";

export const Route = createFileRoute("/mis-vehiculos")({
	beforeLoad: async ({ context, location }) => {
		const me = await context.queryClient.ensureQueryData(meQuery());
		if (!me)
			throw redirect({ to: "/login", search: { redirect: location.href } });
		return { me };
	},
	component: Layout,
});

type OwnerVehicleItem = Awaited<
	ReturnType<NonNullable<ReturnType<typeof ownerVehiclesQuery>["queryFn"]>>
>[number];
type InstallSupport = ReturnType<typeof useInstallSupport>;

function extractActiveVehicleId(pathname: string) {
	const match = /^\/mis-vehiculos\/([^/]+)$/.exec(pathname);
	if (!match || match[1] === "cuenta" || match[1] === "escanear") return null;
	return match[1];
}

function useCommandShortcut(
	setOpen: React.Dispatch<React.SetStateAction<boolean>>,
) {
	useEffect(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
				event.preventDefault();
				setOpen((prev) => !prev);
			}
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [setOpen]);
}

function VehicleSwitcher({
	activeVehicle,
	vehicles,
	onSelect,
}: {
	activeVehicle: OwnerVehicleItem;
	vehicles: OwnerVehicleItem[];
	onSelect: (vehicleId: string) => void;
}) {
	const activeTitle = `${activeVehicle.make} ${activeVehicle.model}${activeVehicle.plate ? ` · ${activeVehicle.plate}` : ""}`;
	return (
		<div className="hidden items-center gap-1.5 lg:flex">
			<span aria-hidden className="text-ink-3/70">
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
						<span className="truncate" title={activeTitle}>
							{activeTitle}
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
								onSelect={() => onSelect(vehicle.id)}
								className="gap-2"
							>
								<Check
									className={cn(
										"size-3.5 shrink-0 text-seal",
										!current && "opacity-0",
									)}
								/>
								<span className="min-w-0 flex-1 truncate" title={vehicleLabel}>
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
	);
}

const THEME_OPTIONS = [
	["light", "Claro", Sun],
	["dark", "Oscuro", Moon],
	["system", "Auto", Monitor],
] as const;

function ThemePicker() {
	const { theme, setTheme } = useTheme();
	return (
		<div className="grid grid-cols-3 gap-1 px-2 pb-1.5">
			{THEME_OPTIONS.map(([value, label, Icon]) => {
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
	);
}

function OwnerUserMenu({
	fullName,
	email,
	hasWorkshops,
	installSupport,
	signingOut,
	onOpenInstall,
	onSignOut,
}: {
	fullName: string;
	email: string;
	hasWorkshops: boolean;
	installSupport: InstallSupport;
	signingOut: boolean;
	onOpenInstall: () => void;
	onSignOut: () => void;
}) {
	return (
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
						{initials(fullName)}
					</span>
					<span
						className="hidden max-w-40 truncate text-sm font-medium lg:inline"
						title={fullName}
					>
						{fullName}
					</span>
					<span className="sr-only lg:hidden">{fullName}</span>
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end" className="w-64">
				<DropdownMenuLabel className="font-normal">
					<span
						className="block truncate text-sm font-semibold text-foreground"
						title={fullName}
					>
						{fullName}
					</span>
					<span className="block truncate text-xs text-ink-3" title={email}>
						{email}
					</span>
				</DropdownMenuLabel>
				<DropdownMenuSeparator />
				<DropdownMenuLabel className="text-xs font-medium text-ink-3">
					Apariencia
				</DropdownMenuLabel>
				<ThemePicker />
				<DropdownMenuSeparator />
				{hasWorkshops && (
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
					<DropdownMenuItem onSelect={onOpenInstall}>
						<Smartphone className="size-4" />
						Instalar Kilora
					</DropdownMenuItem>
				)}
				<DropdownMenuSeparator />
				<DropdownMenuItem
					variant="destructive"
					disabled={signingOut}
					onSelect={onSignOut}
				>
					<LogOut className="size-4" />
					{signingOut ? "Cerrando sesión…" : "Cerrar sesión"}
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}

function OwnerDesktopNav({
	onVehicles,
	onAccount,
	hasWorkshops,
	activeVehicle,
	vehicles,
	onSelectVehicle,
}: {
	onVehicles: boolean;
	onAccount: boolean;
	hasWorkshops: boolean;
	activeVehicle: OwnerVehicleItem | undefined;
	vehicles: OwnerVehicleItem[];
	onSelectVehicle: (vehicleId: string) => void;
}) {
	return (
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
			{activeVehicle && vehicles.length > 1 && (
				<VehicleSwitcher
					activeVehicle={activeVehicle}
					vehicles={vehicles}
					onSelect={onSelectVehicle}
				/>
			)}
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
			{hasWorkshops && (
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
	);
}

function OwnerMobileNav({
	onVehicles,
	onAccount,
}: {
	onVehicles: boolean;
	onAccount: boolean;
}) {
	return (
		<nav
			aria-label="Navegación móvil del propietario"
			className="fixed inset-x-0 bottom-0 z-30 border-t bg-card/95 pb-[env(safe-area-inset-bottom,0px)] backdrop-blur md:hidden print:hidden select-none [-webkit-touch-callout:none]"
		>
			<ul className="grid h-16 grid-cols-2">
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
	);
}

function Layout() {
	const { me } = Route.useRouteContext();
	const logout = useLogout();
	const navigate = useNavigate();
	const [commandOpen, setCommandOpen] = useState(false);
	const [assistantOpen, setAssistantOpen] = useState(false);
	const [installOpen, setInstallOpen] = useState(false);
	useCommandShortcut(setCommandOpen);
	const installSupport = useInstallSupport();
	const pathname = useRouterState({
		select: (state) => state.location.pathname,
	});
	const onAccount =
		pathname === "/mis-vehiculos/cuenta" ||
		pathname.startsWith("/mis-vehiculos/cuenta/");
	const onVehicles = !onAccount;
	const activeVehicleId = extractActiveVehicleId(pathname);
	const { data: vehicles = [] } = useQuery({
		...ownerVehiclesQuery(),
		enabled: onVehicles,
	});
	const activeVehicle = activeVehicleId
		? vehicles.find((v) => v.id === activeVehicleId)
		: undefined;
	const hasWorkshops = me.memberships.length > 0;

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

	const selectVehicle = (vehicleId: string) =>
		void navigate({
			to: "/mis-vehiculos/$vehicleId",
			params: { vehicleId },
		});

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

						<OwnerDesktopNav
							onVehicles={onVehicles}
							onAccount={onAccount}
							hasWorkshops={hasWorkshops}
							activeVehicle={activeVehicle}
							vehicles={vehicles}
							onSelectVehicle={selectVehicle}
						/>

						<div className="ml-auto flex items-center gap-2">
							<button
								type="button"
								onClick={() => setCommandOpen(true)}
								aria-label="Ir a un vehículo"
								className="pressable hidden h-9 w-9 items-center justify-center gap-2 rounded-md border bg-background/60 text-left text-[13px] text-ink-3 hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none md:flex lg:w-52 lg:justify-start lg:px-2.5"
							>
								<Search className="size-3.5 shrink-0" aria-hidden />
								<span className="hidden flex-1 truncate lg:inline">
									Ir a un vehículo…
								</span>
								<kbd className="hidden h-5 items-center rounded border bg-card px-1.5 font-sans text-xs leading-none font-medium text-ink-3 lg:inline-flex">
									⌘K
								</kbd>
							</button>

							<Button
								type="button"
								variant="outline"
								size="sm"
								onClick={() => setAssistantOpen(true)}
								aria-label="Abrir asistente"
								className="hidden h-9 gap-1.5 bg-background/60 px-2.5 text-[13px] font-medium text-foreground hover:bg-secondary md:inline-flex"
							>
								<Sparkles className="size-3.5 text-seal" aria-hidden />
								<span className="hidden lg:inline">Asistente</span>
							</Button>

							<Button
								type="button"
								variant="outline"
								size="icon-sm"
								onClick={() => setAssistantOpen(true)}
								aria-label="Abrir asistente"
								className="size-9 bg-background/60 text-seal md:hidden"
							>
								<Sparkles className="size-4" aria-hidden />
							</Button>

							<OwnerUserMenu
								fullName={me.user.full_name}
								email={me.user.email}
								hasWorkshops={hasWorkshops}
								installSupport={installSupport}
								signingOut={logout.isPending}
								onOpenInstall={() => setInstallOpen(true)}
								onSignOut={() => void signOut()}
							/>
						</div>
					</div>
				</header>
				<Outlet />
				<InstallAppDialog
					open={installOpen}
					support={installSupport}
					onOpenChange={setInstallOpen}
				/>
				<OwnerMobileNav onVehicles={onVehicles} onAccount={onAccount} />
				{commandOpen && (
					<Suspense fallback={null}>
						<LazyOwnerCommand
							open={commandOpen}
							onOpenChange={setCommandOpen}
							hasWorkshops={hasWorkshops}
						/>
					</Suspense>
				)}
				<OwnerAssistantHost
					userID={me.user.id}
					userName={me.user.full_name}
					open={assistantOpen}
					onOpenChange={setAssistantOpen}
				/>
			</div>
		</AssistantProvider>
	);
}
