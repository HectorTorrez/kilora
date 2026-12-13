import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
	Building2,
	Car,
	Check,
	ChevronsUpDown,
	ClipboardList,
	FileText,
	LayoutDashboard,
	LayoutTemplate,
	LogOut,
	MapPin,
	Menu,
	Monitor,
	Moon,
	PanelLeftClose,
	PanelLeftOpen,
	Plus,
	Search,
	ShieldCheck,
	Sparkles,
	Sun,
	UserRound,
	Users,
	X,
} from "lucide-react";
import { useTheme } from "next-themes";
import {
	lazy,
	type ReactNode,
	Suspense,
	useCallback,
	useEffect,
	useMemo,
	useState,
} from "react";
import { toast } from "sonner";
import { DemoBanner } from "@/components/kilora/demo";
import { Button } from "@/components/ui/button";
import {
	Drawer,
	DrawerClose,
	DrawerContent,
	DrawerDescription,
	DrawerTitle,
} from "@/components/ui/drawer";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import {
	BranchProvider,
	useTallerContext,
	WorkshopProvider,
} from "@/features/taller/session";
import { useLogout } from "@/lib/auth";
import { initials } from "@/lib/format";
import { cn } from "@/lib/utils";

const LazyAssistantChat = lazy(() =>
	import("@/components/kilora/assistant-chat").then((m) => ({
		default: m.AssistantChat,
	})),
);
const LazyTallerCommand = lazy(() =>
	import("@/components/kilora/taller-command").then((m) => ({
		default: m.TallerCommand,
	})),
);
const LazyNewWorkshopDialog = lazy(
	() => import("@/components/kilora/new-workshop-dialog"),
);

type NavItem = {
	to:
		| "/taller"
		| "/taller/ordenes"
		| "/taller/cotizaciones"
		| "/taller/cotizaciones/plantillas"
		| "/taller/vehiculos"
		| "/taller/clientes"
		| "/taller/configuracion"
		| "/taller/actividad";
	label: string;
	icon: typeof Car;
	exact?: boolean;
	excludePrefix?: string;
	adminOnly?: boolean;
};

const sections: { label: string; items: NavItem[] }[] = [
	{
		label: "Operación",
		items: [
			{ to: "/taller", label: "Resumen", icon: LayoutDashboard, exact: true },
			{ to: "/taller/ordenes", label: "Órdenes", icon: ClipboardList },
			{
				to: "/taller/cotizaciones",
				label: "Cotizaciones",
				icon: FileText,
				excludePrefix: "/taller/cotizaciones/plantillas",
			},
			{
				to: "/taller/cotizaciones/plantillas",
				label: "Plantillas",
				icon: LayoutTemplate,
			},
			{ to: "/taller/vehiculos", label: "Vehículos", icon: Car },
			{ to: "/taller/clientes", label: "Clientes", icon: Users },
		],
	},
	{
		label: "Administración",
		items: [
			{ to: "/taller/configuracion", label: "Mi taller", icon: Building2 },
			{
				to: "/taller/actividad",
				label: "Actividad",
				icon: ShieldCheck,
				adminOnly: true,
			},
		],
	},
];

const roleLabel: Record<string, string> = {
	admin: "Administrador",
	recepcion: "Recepción",
	mecanico: "Mecánico",
};

function useIsActive() {
	const pathname = useRouterState({
		select: (state) => state.location.pathname,
	});
	return (to: string, exact?: boolean, excludePrefix?: string) => {
		if (
			excludePrefix &&
			(pathname === excludePrefix || pathname.startsWith(`${excludePrefix}/`))
		) {
			return false;
		}
		return exact
			? pathname === to || pathname === `${to}/`
			: pathname === to || pathname.startsWith(`${to}/`);
	};
}

type Membership = ReturnType<
	typeof useTallerContext
>["me"]["memberships"][number];

const roleRank: Record<string, number> = {
	admin: 3,
	recepcion: 2,
	mecanico: 1,
};

function summarizeWorkshops(memberships: Membership[]): WorkshopOption[] {
	const map = new Map<string, WorkshopOption>();
	for (const m of memberships) {
		const current = map.get(m.workshop_id);
		const role =
			current && roleRank[current.role] >= roleRank[m.role]
				? current.role
				: m.role;
		map.set(m.workshop_id, {
			id: m.workshop_id,
			name: m.workshop_name,
			branches: (current?.branches ?? 0) + 1,
			role,
		});
	}
	return [...map.values()];
}

function resolveWorkspaceState(
	memberships: Membership[],
	selected: string,
	storedBranch: string,
) {
	const active =
		memberships.find((m) => m.workshop_id === selected) ?? memberships[0];
	const workshops = summarizeWorkshops(memberships);
	const activeOption = workshops.find((w) => w.id === active?.workshop_id);
	const activeWorkshopID = active?.workshop_id ?? "";
	const branches: BranchOption[] = memberships
		.filter((m) => m.workshop_id === activeWorkshopID)
		.map((m) => ({ id: m.branch_id, name: m.branch_name }));
	const activeBranchID =
		branches.length > 1 && branches.some((b) => b.id === storedBranch)
			? storedBranch
			: "";
	const activeBranch = branches.find((b) => b.id === activeBranchID);
	const branchRole = activeBranchID
		? memberships.find(
				(m) =>
					m.workshop_id === activeWorkshopID && m.branch_id === activeBranchID,
			)?.role
		: activeOption?.role;
	const effectiveRole = branchRole ?? active?.role ?? "";
	const canWrite = memberships.some(
		(m) =>
			m.workshop_id === activeWorkshopID &&
			(!activeBranchID || m.branch_id === activeBranchID) &&
			(m.role === "admin" || m.role === "recepcion"),
	);
	const isAdmin = memberships.some(
		(m) => m.workshop_id === activeWorkshopID && m.role === "admin",
	);
	const branchName =
		activeBranch?.name ??
		(activeOption && activeOption.branches > 1
			? `Todas las sucursales (${activeOption.branches})`
			: (active?.branch_name ?? ""));
	return {
		active,
		workshops,
		activeWorkshopID,
		branches,
		activeBranchID,
		activeBranch,
		effectiveRole,
		canWrite,
		isAdmin,
		branchName,
	};
}

function readLocalStorage(key: string): string {
	try {
		return localStorage.getItem(key) ?? "";
	} catch {
		return "";
	}
}

function writeLocalStorage(key: string, value: string | null) {
	try {
		if (value === null) localStorage.removeItem(key);
		else localStorage.setItem(key, value);
	} catch {}
}

function useCommandShortcut(onToggle: () => void) {
	useEffect(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
				event.preventDefault();
				onToggle();
			}
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [onToggle]);
}

function MobileHeader({
	workshopName,
	activeBranch,
	canWrite,
	onOpenSearch,
	onOpenAssistant,
}: {
	workshopName?: string;
	activeBranch?: BranchOption;
	canWrite: boolean;
	onOpenSearch: () => void;
	onOpenAssistant: () => void;
}) {
	return (
		<header className="sticky top-0 z-30 flex h-14 items-center gap-1.5 border-b bg-card/90 px-3 backdrop-blur sm:px-4 lg:hidden print:hidden">
			<div className="min-w-0 flex-1 leading-tight">
				<div className="flex items-center gap-2">
					<Link
						to="/taller"
						className="shrink-0 font-display text-[15px] font-bold tracking-[0.2em]"
					>
						KILORA
					</Link>
					{activeBranch && (
						<span
							title={activeBranch.name}
							className="truncate rounded bg-seal-soft px-1.5 py-0.5 text-[10.5px] font-semibold text-seal"
						>
							{activeBranch.name}
						</span>
					)}
				</div>
				<p title={workshopName} className="truncate text-[11.5px] text-ink-3">
					{workshopName}
				</p>
			</div>
			<Button
				type="button"
				variant="ghost"
				size="icon"
				className="size-11 shrink-0"
				aria-label="Búsqueda rápida"
				onClick={onOpenSearch}
			>
				<Search className="size-4.5" />
			</Button>
			<Button
				type="button"
				variant="ghost"
				size="icon"
				className="size-11 shrink-0 text-seal"
				aria-label="Abrir asistente"
				onClick={onOpenAssistant}
			>
				<Sparkles className="size-4.5" />
			</Button>
			{canWrite && (
				<Button
					asChild
					size="sm"
					className="min-h-11 min-w-11 shrink-0 px-3 sm:min-h-9 sm:min-w-0"
				>
					<Link to="/taller/ordenes/nueva" search={{ vehiculo: undefined }}>
						<Plus className="size-4" />
						<span className="sr-only sm:not-sr-only">Nueva orden</span>
					</Link>
				</Button>
			)}
		</header>
	);
}

function MobileNavDrawer({
	open,
	onOpenChange,
	sidebarProps,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	sidebarProps: SidebarProps;
}) {
	return (
		<Drawer open={open} onOpenChange={onOpenChange} swipeDirection="left">
			<DrawerContent side="left">
				<DrawerTitle className="sr-only">Navegación</DrawerTitle>
				<DrawerDescription className="sr-only">
					Secciones del panel del taller
				</DrawerDescription>
				<DrawerClose
					render={
						<Button
							type="button"
							variant="ghost"
							size="icon"
							className="absolute top-3 right-2 z-10 size-11 text-ink-3"
							aria-label="Cerrar menú"
						/>
					}
				>
					<X className="size-5" />
				</DrawerClose>
				<div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
					<SidebarContent {...sidebarProps} />
				</div>
			</DrawerContent>
		</Drawer>
	);
}

function AppShellOverlays({
	commandOpen,
	onCommandOpenChange,
	assistantOpen,
	onAssistantOpenChange,
	userID,
	userName,
	activeWorkshopID,
	activeBranchID,
	branches,
	onSelectBranch,
	canWrite,
	isAdmin,
}: {
	commandOpen: boolean;
	onCommandOpenChange: (open: boolean) => void;
	assistantOpen: boolean;
	onAssistantOpenChange: (open: boolean) => void;
	userID: string;
	userName: string;
	activeWorkshopID: string;
	activeBranchID: string;
	branches: BranchOption[];
	onSelectBranch: (id: string) => void;
	canWrite: boolean;
	isAdmin: boolean;
}) {
	return (
		<>
			{commandOpen && (
				<Suspense fallback={null}>
					<LazyTallerCommand
						open={commandOpen}
						onOpenChange={onCommandOpenChange}
						workshopID={activeWorkshopID}
						activeBranch={activeBranchID}
						branches={branches}
						onSelectBranch={onSelectBranch}
						canWrite={canWrite}
						isAdmin={isAdmin}
					/>
				</Suspense>
			)}
			{assistantOpen && (
				<Suspense fallback={null}>
					<LazyAssistantChat
						key={JSON.stringify([userID, activeWorkshopID, activeBranchID])}
						userID={userID}
						branchId={activeBranchID || undefined}
						mode="taller"
						userName={userName}
						workshopId={activeWorkshopID || undefined}
						open={assistantOpen}
						onOpenChange={onAssistantOpenChange}
						hideFloatingTrigger
					/>
				</Suspense>
			)}
		</>
	);
}

export function AppShell({ children }: { children: ReactNode }) {
	const { me } = useTallerContext();
	const logout = useLogout();
	const navigate = useNavigate();
	const pathname = useRouterState({ select: (s) => s.location.pathname });
	const [selected, setSelected] = useState("");
	const [mobileOpen, setMobileOpen] = useState(false);
	const [commandOpen, setCommandOpen] = useState(false);
	const [assistantOpen, setAssistantOpen] = useState(false);
	const [collapsed, setCollapsed] = useState(false);

	useEffect(() => {
		setSelected(readLocalStorage(`kilora-workshop-${me.user.id}`));
		setCollapsed(readLocalStorage("kilora-sidebar-collapsed") === "1");
	}, [me.user.id]);

	const toggleCollapsed = () => {
		const next = !collapsed;
		setCollapsed(next);
		writeLocalStorage("kilora-sidebar-collapsed", next ? "1" : "0");
	};

	const [lastPathname, setLastPathname] = useState(pathname);
	if (pathname !== lastPathname) {
		setLastPathname(pathname);
		setMobileOpen(false);
	}

	const initialWorkshopID =
		me.memberships.find((m) => m.workshop_id === selected)?.workshop_id ??
		me.memberships[0]?.workshop_id ??
		"";
	const branchKey = `kilora-branch-${me.user.id}-${initialWorkshopID}`;
	const [storedBranch, setStoredBranch] = useState("");
	useEffect(() => {
		setStoredBranch(readLocalStorage(branchKey));
	}, [branchKey]);

	const ws = resolveWorkspaceState(me.memberships, selected, storedBranch);

	const selectBranch = useCallback(
		(id: string) => {
			if (id === ws.activeBranchID) return;
			setStoredBranch(id);
			writeLocalStorage(branchKey, id || null);
			const name = ws.branches.find((b) => b.id === id)?.name;
			toast.success(
				name
					? `Ahora estás en la sucursal ${name}`
					: "Viendo todas las sucursales",
			);
		},
		[ws.activeBranchID, branchKey, ws.branches],
	);

	const branchValue = useMemo(
		() => ({ id: ws.activeBranchID, setId: selectBranch }),
		[ws.activeBranchID, selectBranch],
	);

	const toggleCommand = useCallback(() => setCommandOpen((prev) => !prev), []);
	useCommandShortcut(toggleCommand);

	const selectWorkshop = (id: string) => {
		if (id === ws.active?.workshop_id) return;
		setSelected(id);
		writeLocalStorage(`kilora-workshop-${me.user.id}`, id);
		const name = ws.workshops.find((w) => w.id === id)?.name;
		if (name) toast.success(`Ahora estás en ${name}`);
		const section = pathname.split("/").slice(0, 3).join("/");
		if (section !== pathname) void navigate({ to: section });
	};

	const signOut = async () => {
		try {
			await logout.mutateAsync();
			await navigate({ to: "/login", search: { redirect: undefined } });
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "No se pudo cerrar sesión.",
			);
		}
	};

	const sidebarProps: SidebarProps = {
		workshopName: ws.active?.workshop_name ?? "",
		branchName: ws.branchName,
		branches: ws.branches,
		activeBranch: ws.activeBranchID,
		onSelectBranch: selectBranch,
		workshops: ws.workshops,
		activeWorkshop: ws.activeWorkshopID,
		onSelectWorkshop: selectWorkshop,
		userName: me.user.full_name,
		userEmail: me.user.email,
		role: roleLabel[ws.effectiveRole] ?? ws.effectiveRole,
		canWrite: ws.canWrite,
		isAdmin: ws.isAdmin,
		onSignOut: signOut,
		signingOut: logout.isPending,
		onOpenSearch: () => setCommandOpen(true),
		onOpenAssistant: () => setAssistantOpen(true),
	};

	return (
		<div className="kilora-app flex min-h-dvh bg-background">
			<aside
				className={cn(
					"sticky top-0 hidden h-dvh shrink-0 border-r bg-card lg:block print:hidden",
					collapsed ? "w-[68px]" : "w-[248px]",
				)}
			>
				<SidebarContent
					{...sidebarProps}
					collapsed={collapsed}
					onToggleCollapse={toggleCollapsed}
				/>
			</aside>

			<MobileNavDrawer
				open={mobileOpen}
				onOpenChange={setMobileOpen}
				sidebarProps={sidebarProps}
			/>

			<div className="flex min-w-0 flex-1 flex-col">
				<MobileHeader
					workshopName={ws.active?.workshop_name}
					activeBranch={ws.activeBranch}
					canWrite={ws.canWrite}
					onOpenSearch={() => setCommandOpen(true)}
					onOpenAssistant={() => setAssistantOpen(true)}
				/>
				<WorkshopProvider
					key={ws.active?.workshop_id}
					value={ws.activeWorkshopID}
				>
					<BranchProvider value={branchValue}>
						<div className="print:hidden">
							<DemoBanner email={me.user.email} />
						</div>
						{children}
					</BranchProvider>
				</WorkshopProvider>
				<MobileBottomNav onOpenMenu={() => setMobileOpen(true)} />
				<AppShellOverlays
					commandOpen={commandOpen}
					onCommandOpenChange={setCommandOpen}
					assistantOpen={assistantOpen}
					onAssistantOpenChange={setAssistantOpen}
					userID={me.user.id}
					userName={me.user.full_name}
					activeWorkshopID={ws.activeWorkshopID}
					activeBranchID={ws.activeBranchID}
					branches={ws.branches}
					onSelectBranch={selectBranch}
					canWrite={ws.canWrite}
					isAdmin={ws.isAdmin}
				/>
			</div>
		</div>
	);
}

const mobileNavItems: NavItem[] = [
	{ to: "/taller", label: "Resumen", icon: LayoutDashboard, exact: true },
	{ to: "/taller/ordenes", label: "Órdenes", icon: ClipboardList },
	{ to: "/taller/cotizaciones", label: "Cotizaciones", icon: FileText },
	{ to: "/taller/vehiculos", label: "Vehículos", icon: Car },
];

function MobileBottomNav({ onOpenMenu }: { onOpenMenu: () => void }) {
	const isActive = useIsActive();
	return (
		<nav
			aria-label="Navegación rápida del taller"
			className="fixed inset-x-0 bottom-0 z-30 border-t bg-card/95 pb-[env(safe-area-inset-bottom,0px)] backdrop-blur lg:hidden print:hidden select-none [-webkit-touch-callout:none]"
		>
			<ul className="grid h-16 grid-cols-5">
				{mobileNavItems.map((item) => {
					const on = isActive(item.to, item.exact);
					const Icon = item.icon;
					return (
						<li key={item.to}>
							<Link
								to={item.to}
								aria-current={on ? "page" : undefined}
								className={cn(
									"relative flex h-full flex-col items-center justify-center gap-1 px-1 text-[10.5px] font-medium text-ink-3 transition-colors [&_svg]:transition-[scale] [&_svg]:duration-150 [&_svg]:ease-out active:[&_svg]:scale-90",
									on && "font-semibold text-seal",
								)}
							>
								{on && (
									<span className="absolute top-0 right-3 left-3 h-0.5 rounded-b bg-seal" />
								)}
								<Icon className="size-5" aria-hidden="true" />
								<span className="max-w-full truncate">{item.label}</span>
							</Link>
						</li>
					);
				})}
				<li>
					<button
						type="button"
						onClick={onOpenMenu}
						className="flex h-full w-full flex-col items-center justify-center gap-1 px-1 text-[10.5px] font-medium text-ink-3 transition-colors hover:text-foreground [&_svg]:transition-[scale] [&_svg]:duration-150 [&_svg]:ease-out active:[&_svg]:scale-90"
					>
						<Menu className="size-5" aria-hidden="true" />
						<span>Más</span>
					</button>
				</li>
			</ul>
		</nav>
	);
}

type SidebarProps = {
	workshopName: string;
	branchName: string;
	branches: BranchOption[];
	activeBranch: string;
	onSelectBranch: (id: string) => void;
	workshops: WorkshopOption[];
	activeWorkshop: string;
	onSelectWorkshop: (id: string) => void;
	userName: string;
	userEmail: string;
	role: string;
	canWrite: boolean;
	isAdmin: boolean;
	onSignOut: () => void;
	signingOut: boolean;
	onOpenSearch: () => void;
	onOpenAssistant: () => void;
	collapsed?: boolean;
	onToggleCollapse?: () => void;
};

function SidebarBrandHeader({
	collapsed,
	onToggleCollapse,
}: {
	collapsed: boolean;
	onToggleCollapse?: () => void;
}) {
	return (
		<div
			className={cn(
				"flex items-center gap-2 in-data-[slot=drawer-content]:pr-10",
				collapsed ? "justify-center px-0" : "justify-between px-2",
			)}
		>
			{!collapsed && (
				<div className="flex items-center gap-2">
					<Link
						to="/taller"
						className="font-display text-[18px] font-bold tracking-[0.22em]"
					>
						KILORA
					</Link>
					<span className="rounded bg-seal-soft px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-seal uppercase">
						Taller
					</span>
				</div>
			)}
			{onToggleCollapse && (
				<Tooltip>
					<TooltipTrigger asChild>
						<Button
							type="button"
							variant="ghost"
							size="icon"
							className="size-8 shrink-0 text-ink-3 hover:text-foreground"
							aria-label={
								collapsed ? "Expandir barra lateral" : "Colapsar barra lateral"
							}
							onClick={onToggleCollapse}
						>
							{collapsed ? (
								<PanelLeftOpen className="size-4" />
							) : (
								<PanelLeftClose className="size-4" />
							)}
						</Button>
					</TooltipTrigger>
					<TooltipContent side="right">
						{collapsed ? "Expandir menú" : "Colapsar menú"}
					</TooltipContent>
				</Tooltip>
			)}
		</div>
	);
}

function SidebarQuickActions({
	collapsed,
	canWrite,
	onOpenSearch,
}: {
	collapsed: boolean;
	canWrite: boolean;
	onOpenSearch: () => void;
}) {
	return (
		<div className="flex flex-col gap-2">
			{collapsed ? (
				<Tooltip>
					<TooltipTrigger asChild>
						<Button
							type="button"
							variant="outline"
							size="icon"
							className="mx-auto size-9 text-ink-3"
							aria-label="Búsqueda rápida (⌘K)"
							onClick={onOpenSearch}
						>
							<Search className="size-4" />
						</Button>
					</TooltipTrigger>
					<TooltipContent side="right">Buscar… (⌘K)</TooltipContent>
				</Tooltip>
			) : (
				<button
					type="button"
					onClick={onOpenSearch}
					className="pressable flex h-9 w-full items-center gap-2 rounded-md border bg-background/60 px-2.5 text-left text-[13px] text-ink-3 hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
				>
					<Search className="size-3.5 shrink-0" aria-hidden="true" />
					<span className="flex-1 truncate">Buscar…</span>
					<kbd className="inline-flex h-5 items-center rounded border bg-card px-1.5 font-sans text-xs leading-none font-medium text-ink-3">
						⌘K
					</kbd>
				</button>
			)}

			{canWrite &&
				(collapsed ? (
					<Tooltip>
						<TooltipTrigger asChild>
							<Button asChild size="icon" className="mx-auto size-9">
								<Link
									to="/taller/ordenes/nueva"
									search={{ vehiculo: undefined }}
									aria-label="Nueva orden"
								>
									<Plus className="size-4" />
								</Link>
							</Button>
						</TooltipTrigger>
						<TooltipContent side="right">Nueva orden</TooltipContent>
					</Tooltip>
				) : (
					<Button asChild className="w-full justify-start">
						<Link to="/taller/ordenes/nueva" search={{ vehiculo: undefined }}>
							<Plus className="size-4" />
							Nueva orden
						</Link>
					</Button>
				))}
		</div>
	);
}

function SidebarNav({
	collapsed,
	isAdmin,
}: {
	collapsed: boolean;
	isAdmin: boolean;
}) {
	const isActive = useIsActive();
	return (
		<nav
			className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain"
			aria-label="Panel del taller"
		>
			{sections.map((section) => (
				<div key={section.label}>
					{!collapsed && (
						<p className="px-2.5 pb-1.5 font-mono text-[10.5px] tracking-widest text-ink-3 uppercase">
							{section.label}
						</p>
					)}
					<ul className="flex flex-col gap-0.5">
						{section.items
							.filter((item) => !item.adminOnly || isAdmin)
							.map((item) => {
								const on = isActive(item.to, item.exact, item.excludePrefix);
								const Icon = item.icon;
								const link = (
									<Link
										to={item.to}
										aria-current={on ? "page" : undefined}
										aria-label={collapsed ? item.label : undefined}
										className={cn(
											"pressable relative flex h-9 items-center rounded-md text-[13.5px] font-medium text-ink-2",
											collapsed ? "justify-center px-0" : "gap-2.5 px-2.5",
											"hover:bg-secondary hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
											on &&
												"bg-seal-soft font-semibold text-seal hover:bg-seal-soft hover:text-seal",
										)}
									>
										{on && (
											<span
												className={cn(
													"absolute top-2 bottom-2 w-[3px] rounded-r bg-seal",
													collapsed ? "-left-2" : "-left-3",
												)}
											/>
										)}
										<Icon className="size-4 shrink-0" aria-hidden="true" />
										{!collapsed && item.label}
									</Link>
								);
								return (
									<li key={item.to}>
										{collapsed ? (
											<Tooltip>
												<TooltipTrigger asChild>{link}</TooltipTrigger>
												<TooltipContent side="right">
													{item.label}
												</TooltipContent>
											</Tooltip>
										) : (
											link
										)}
									</li>
								);
							})}
					</ul>
				</div>
			))}
		</nav>
	);
}

function SidebarAssistantButton({
	collapsed,
	onOpenAssistant,
}: {
	collapsed: boolean;
	onOpenAssistant: () => void;
}) {
	if (collapsed) {
		return (
			<Tooltip>
				<TooltipTrigger asChild>
					<Button
						type="button"
						variant="ghost"
						size="icon"
						className="mx-auto flex size-9 text-seal hover:bg-secondary"
						aria-label="Abrir asistente"
						onClick={onOpenAssistant}
					>
						<Sparkles className="size-4" />
					</Button>
				</TooltipTrigger>
				<TooltipContent side="right">Asistente Kilora</TooltipContent>
			</Tooltip>
		);
	}
	return (
		<button
			type="button"
			onClick={onOpenAssistant}
			aria-label="Abrir asistente"
			className="pressable flex h-9 w-full items-center gap-2.5 rounded-md border bg-background/60 px-2.5 text-left text-[13px] font-medium text-foreground hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
		>
			<Sparkles className="size-4 shrink-0 text-seal" aria-hidden="true" />
			<span className="flex-1 truncate">Asistente Kilora</span>
		</button>
	);
}

const themeOptions = [
	["light", "Claro", Sun],
	["dark", "Oscuro", Moon],
	["system", "Auto", Monitor],
] as const;

function SidebarUserMenu({
	collapsed,
	userName,
	userEmail,
	role,
	signingOut,
	onSignOut,
}: {
	collapsed: boolean;
	userName: string;
	userEmail: string;
	role: string;
	signingOut: boolean;
	onSignOut: () => void;
}) {
	const { theme, setTheme } = useTheme();
	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				<button
					type="button"
					aria-label={collapsed ? `${userName} (${role})` : undefined}
					className={cn(
						"pressable flex w-full shrink-0 items-center rounded-md p-2 text-left outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-secondary",
						collapsed ? "justify-center" : "gap-2.5",
					)}
				>
					<span className="grid size-8 shrink-0 place-items-center rounded-full bg-foreground text-[11px] font-semibold text-background">
						{initials(userName)}
					</span>
					{!collapsed && (
						<>
							<span className="min-w-0 flex-1 leading-tight">
								<span
									title={userName}
									className="block truncate text-[13px] font-semibold"
								>
									{userName}
								</span>
								<span className="block truncate text-[11.5px] text-ink-3">
									{role}
								</span>
							</span>
							<ChevronsUpDown className="size-4 shrink-0 text-ink-3" />
						</>
					)}
				</button>
			</DropdownMenuTrigger>
			<DropdownMenuContent side="top" align="start" className="w-56">
				<DropdownMenuLabel className="font-normal">
					<p title={userName} className="truncate text-sm font-semibold">
						{userName}
					</p>
					<p title={userEmail} className="truncate text-xs text-ink-3">
						{userEmail}
					</p>
				</DropdownMenuLabel>
				<DropdownMenuSeparator />
				<DropdownMenuLabel className="text-xs font-medium text-ink-3">
					Apariencia
				</DropdownMenuLabel>
				<div className="grid grid-cols-3 gap-1 px-2 pb-1.5">
					{themeOptions.map(([value, label, Icon]) => {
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
										? "border-seal bg-seal-soft text-seal"
										: "border-transparent bg-secondary/60 text-ink-2 hover:bg-secondary",
								)}
							>
								<Icon className="size-3.5" aria-hidden="true" />
								{label}
							</button>
						);
					})}
				</div>
				<DropdownMenuSeparator />
				<DropdownMenuItem asChild>
					<Link to="/mis-vehiculos/cuenta">
						<UserRound className="size-4" />
						Mi cuenta
					</Link>
				</DropdownMenuItem>
				<DropdownMenuItem asChild>
					<Link to="/mis-vehiculos">
						<UserRound className="size-4" />
						Mis vehículos
					</Link>
				</DropdownMenuItem>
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

function SidebarContent({
	workshopName,
	branchName,
	branches,
	activeBranch,
	onSelectBranch,
	workshops,
	activeWorkshop,
	onSelectWorkshop,
	userName,
	userEmail,
	role,
	canWrite,
	isAdmin,
	onSignOut,
	signingOut,
	onOpenSearch,
	onOpenAssistant,
	collapsed = false,
	onToggleCollapse,
}: SidebarProps) {
	return (
		<div
			className={cn(
				"flex h-full flex-col gap-4 pt-5 pb-3",
				collapsed ? "px-2" : "px-3",
			)}
		>
			<SidebarBrandHeader
				collapsed={collapsed}
				onToggleCollapse={onToggleCollapse}
			/>

			<WorkshopSwitcher
				name={workshopName}
				branch={branchName}
				branches={branches}
				activeBranch={activeBranch}
				onSelectBranch={onSelectBranch}
				workshops={workshops}
				active={activeWorkshop}
				onSelect={onSelectWorkshop}
				collapsed={collapsed}
			/>

			<SidebarQuickActions
				collapsed={collapsed}
				canWrite={canWrite}
				onOpenSearch={onOpenSearch}
			/>

			<SidebarNav collapsed={collapsed} isAdmin={isAdmin} />

			<div className="shrink-0 space-y-2 border-t border-border pt-2">
				<SidebarAssistantButton
					collapsed={collapsed}
					onOpenAssistant={onOpenAssistant}
				/>
				<SidebarUserMenu
					collapsed={collapsed}
					userName={userName}
					userEmail={userEmail}
					role={role}
					signingOut={signingOut}
					onSignOut={onSignOut}
				/>
			</div>
		</div>
	);
}

type WorkshopOption = {
	id: string;
	name: string;
	role: string;
	branches: number;
};

type BranchOption = { id: string; name: string };

function WorkshopSwitcher({
	name,
	branch,
	branches,
	activeBranch,
	onSelectBranch,
	workshops,
	active,
	onSelect,
	collapsed = false,
}: {
	name: string;
	branch: string;
	branches: BranchOption[];
	activeBranch: string;
	onSelectBranch: (id: string) => void;
	workshops: WorkshopOption[];
	active: string;
	onSelect: (id: string) => void;
	collapsed?: boolean;
}) {
	const [creating, setCreating] = useState(false);
	return (
		<>
			<DropdownMenu>
				<DropdownMenuTrigger asChild>
					<button
						type="button"
						aria-label={`Taller actual: ${name}, ${branch}. Cambiar de taller o sucursal`}
						title={collapsed ? `${name} · ${branch}` : undefined}
						className={cn(
							"pressable flex w-full items-center rounded-lg border bg-background/60 p-2 text-left outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:border-ring data-[state=open]:bg-secondary",
							collapsed ? "justify-center p-1.5" : "gap-2.5",
						)}
					>
						<span className="grid size-8 shrink-0 place-items-center rounded-md bg-seal text-[11px] font-bold text-primary-foreground">
							{initials(name)}
						</span>
						{!collapsed && (
							<>
								<span className="min-w-0 flex-1 leading-tight">
									<span
										title={name}
										className="block truncate text-[13px] font-semibold"
									>
										{name}
									</span>
									<span
										title={branch}
										className="block truncate text-[11.5px] text-ink-3"
									>
										{branch}
									</span>
								</span>
								<ChevronsUpDown className="size-4 shrink-0 text-ink-3" />
							</>
						)}
					</button>
				</DropdownMenuTrigger>
				<DropdownMenuContent align="start" className="w-64">
					{branches.length > 1 && (
						<>
							<DropdownMenuLabel className="text-xs font-medium text-ink-3">
								Sucursal
							</DropdownMenuLabel>
							<DropdownMenuItem
								onSelect={() => onSelectBranch("")}
								className="gap-2.5"
							>
								<MapPin className="size-4 shrink-0 text-ink-3" />
								<span className="flex-1 truncate">Todas las sucursales</span>
								{activeBranch === "" && (
									<Check
										className="size-4 shrink-0 text-seal"
										aria-label="Actual"
									/>
								)}
							</DropdownMenuItem>
							{branches.map((b) => (
								<DropdownMenuItem
									key={b.id}
									onSelect={() => onSelectBranch(b.id)}
									className="gap-2.5"
								>
									<MapPin className="size-4 shrink-0 text-ink-3" />
									<span title={b.name} className="flex-1 truncate">
										{b.name}
									</span>
									{b.id === activeBranch && (
										<Check
											className="size-4 shrink-0 text-seal"
											aria-label="Actual"
										/>
									)}
								</DropdownMenuItem>
							))}
							<DropdownMenuSeparator />
						</>
					)}
					<DropdownMenuLabel className="text-xs font-medium text-ink-3">
						{workshops.length > 1 ? "Tus talleres" : "Tu taller"}
					</DropdownMenuLabel>
					{workshops.map((w) => (
						<DropdownMenuItem
							key={w.id}
							onSelect={() => onSelect(w.id)}
							className="gap-2.5 py-2"
						>
							<span className="grid size-7 shrink-0 place-items-center rounded-md bg-secondary text-[10px] font-bold text-ink-2">
								{initials(w.name)}
							</span>
							<span className="min-w-0 flex-1 leading-tight">
								<span
									title={w.name}
									className="block truncate text-[13px] font-medium"
								>
									{w.name}
								</span>
								<span className="block truncate text-[11.5px] text-ink-3">
									{roleLabel[w.role] ?? w.role}
									{w.branches > 1 ? ` · ${w.branches} sucursales` : ""}
								</span>
							</span>
							{w.id === active && (
								<Check
									className="size-4 shrink-0 text-seal"
									aria-label="Actual"
								/>
							)}
						</DropdownMenuItem>
					))}
					<DropdownMenuSeparator />
					<DropdownMenuItem onSelect={() => setCreating(true)}>
						<Plus />
						Registrar otro taller
					</DropdownMenuItem>
				</DropdownMenuContent>
			</DropdownMenu>
			{creating && (
				<Suspense fallback={null}>
					<LazyNewWorkshopDialog
						open={creating}
						onOpenChange={setCreating}
						onCreated={(id) => {
							setCreating(false);
							onSelect(id);
						}}
					/>
				</Suspense>
			)}
		</>
	);
}
