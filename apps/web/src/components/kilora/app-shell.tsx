import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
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
import { type ReactNode, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { AssistantChat } from "@/components/kilora/assistant-chat";
import { DemoBanner } from "@/components/kilora/demo";
import { FormDialog } from "@/components/kilora/form-dialog";
import {
	applyFormError,
	FormActions,
	NitField,
	RequiredLegend,
	RootError,
	SubmitButton,
	TextField,
} from "@/components/kilora/form-fields";
import {
	optionalNit,
	requiredText,
	workshopName,
} from "@/components/kilora/form-schemas";
import { TallerCommand } from "@/components/kilora/taller-command";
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
import { Form } from "@/components/ui/form";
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
import { useCreateWorkshop, useLogout } from "@/lib/auth";
import { initials } from "@/lib/format";
import { cn } from "@/lib/utils";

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
		try {
			setSelected(localStorage.getItem(`kilora-workshop-${me.user.id}`) ?? "");
			setCollapsed(localStorage.getItem("kilora-sidebar-collapsed") === "1");
		} catch {
			setSelected("");
		}
	}, [me.user.id]);

	const toggleCollapsed = () => {
		setCollapsed((prev) => {
			const next = !prev;
			try {
				localStorage.setItem("kilora-sidebar-collapsed", next ? "1" : "0");
			} catch {}
			return next;
		});
	};

	// biome-ignore lint/correctness/useExhaustiveDependencies: close the drawer on navigation.
	useEffect(() => setMobileOpen(false), [pathname]);

	const active =
		me.memberships.find((m) => m.workshop_id === selected) ?? me.memberships[0];
	const rank: Record<string, number> = { admin: 3, recepcion: 2, mecanico: 1 };
	const workshops = [
		...me.memberships
			.reduce((acc, m) => {
				const current = acc.get(m.workshop_id);
				acc.set(m.workshop_id, {
					id: m.workshop_id,
					name: m.workshop_name,
					branches: (current?.branches ?? 0) + 1,
					role:
						current && rank[current.role] >= rank[m.role]
							? current.role
							: m.role,
				});
				return acc;
			}, new Map<string, WorkshopOption>())
			.values(),
	];
	const activeOption = workshops.find((w) => w.id === active?.workshop_id);
	const activeWorkshopID = active?.workshop_id ?? "";
	const branches: BranchOption[] = me.memberships
		.filter((m) => m.workshop_id === activeWorkshopID)
		.map((m) => ({ id: m.branch_id, name: m.branch_name }));

	// Sucursal elegida, recordada por taller. Con una sola sucursal no hay nada
	// que elegir; "" significa todas.
	const branchKey = `kilora-branch-${me.user.id}-${activeWorkshopID}`;
	const [storedBranch, setStoredBranch] = useState("");
	useEffect(() => {
		try {
			setStoredBranch(localStorage.getItem(branchKey) ?? "");
		} catch {
			setStoredBranch("");
		}
	}, [branchKey]);
	const activeBranchID =
		branches.length > 1 && branches.some((b) => b.id === storedBranch)
			? storedBranch
			: "";
	const activeBranch = branches.find((b) => b.id === activeBranchID);
	const effectiveRole =
		(activeBranchID
			? me.memberships.find(
					(m) =>
						m.workshop_id === activeWorkshopID &&
						m.branch_id === activeBranchID,
				)?.role
			: activeOption?.role) ??
		active?.role ??
		"";
	const canWrite = me.memberships.some(
		(m) =>
			m.workshop_id === activeWorkshopID &&
			(!activeBranchID || m.branch_id === activeBranchID) &&
			(m.role === "admin" || m.role === "recepcion"),
	);

	const selectBranch = (id: string) => {
		if (id === activeBranchID) return;
		setStoredBranch(id);
		try {
			if (id) localStorage.setItem(branchKey, id);
			else localStorage.removeItem(branchKey);
		} catch {}
		const name = branches.find((b) => b.id === id)?.name;
		toast.success(
			name
				? `Ahora estás en la sucursal ${name}`
				: "Viendo todas las sucursales",
		);
	};

	const selectWorkshop = (id: string) => {
		if (id === active?.workshop_id) return;
		setSelected(id);
		try {
			localStorage.setItem(`kilora-workshop-${me.user.id}`, id);
		} catch {}
		const name = workshops.find((w) => w.id === id)?.name;
		if (name) toast.success(`Ahora estás en ${name}`);
		// Un detalle (una orden, un vehículo) es del taller anterior: volvé a la
		// lista de la misma sección.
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

	const isAdmin = me.memberships.some(
		(m) => m.workshop_id === active?.workshop_id && m.role === "admin",
	);
	const sidebarProps = {
		workshopName: active?.workshop_name ?? "",
		branchName:
			activeBranch?.name ??
			(activeOption && activeOption.branches > 1
				? `Todas las sucursales (${activeOption.branches})`
				: (active?.branch_name ?? "")),
		branches,
		activeBranch: activeBranchID,
		onSelectBranch: selectBranch,
		workshops,
		activeWorkshop: active?.workshop_id ?? "",
		onSelectWorkshop: selectWorkshop,
		userName: me.user.full_name,
		userEmail: me.user.email,
		role: roleLabel[effectiveRole] ?? effectiveRole,
		canWrite,
		isAdmin,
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

			<Drawer
				open={mobileOpen}
				onOpenChange={setMobileOpen}
				swipeDirection="left"
			>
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

			<div className="flex min-w-0 flex-1 flex-col">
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
						<p
							title={active?.workshop_name}
							className="truncate text-[11.5px] text-ink-3"
						>
							{active?.workshop_name}
						</p>
					</div>
					<Button
						type="button"
						variant="ghost"
						size="icon"
						className="size-11 shrink-0"
						aria-label="Búsqueda rápida"
						onClick={() => setCommandOpen(true)}
					>
						<Search className="size-4.5" />
					</Button>
					<Button
						type="button"
						variant="ghost"
						size="icon"
						className="size-11 shrink-0 text-seal"
						aria-label="Abrir asistente"
						onClick={() => setAssistantOpen(true)}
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
				<WorkshopProvider
					key={active?.workshop_id}
					value={active?.workshop_id ?? ""}
				>
					<BranchProvider value={{ id: activeBranchID, setId: selectBranch }}>
						<div className="print:hidden">
							<DemoBanner email={me.user.email} />
						</div>
						{children}
					</BranchProvider>
				</WorkshopProvider>
				<MobileBottomNav onOpenMenu={() => setMobileOpen(true)} />
				<TallerCommand
					open={commandOpen}
					onOpenChange={setCommandOpen}
					workshopID={activeWorkshopID}
					activeBranch={activeBranchID}
					branches={branches}
					onSelectBranch={selectBranch}
					canWrite={canWrite}
					isAdmin={isAdmin}
				/>
				<AssistantChat
					key={JSON.stringify([me.user.id, activeWorkshopID, activeBranchID])}
					userID={me.user.id}
					branchId={activeBranchID || undefined}
					mode="taller"
					userName={me.user.full_name}
					workshopId={active?.workshop_id}
					open={assistantOpen}
					onOpenChange={setAssistantOpen}
					hideFloatingTrigger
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
}: {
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
}) {
	const isActive = useIsActive();
	const { theme, setTheme } = useTheme();
	return (
		<div
			className={cn(
				"flex h-full flex-col gap-4 pt-5 pb-3",
				collapsed ? "px-2" : "px-3",
			)}
		>
			{/* En el menú móvil, deja lugar al botón de cerrar de la hoja. */}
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
									collapsed
										? "Expandir barra lateral"
										: "Colapsar barra lateral"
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

			<div className="shrink-0 space-y-2 border-t border-border pt-2">
				{collapsed ? (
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
				) : (
					<button
						type="button"
						onClick={onOpenAssistant}
						aria-label="Abrir asistente"
						className="pressable flex h-9 w-full items-center gap-2.5 rounded-md border bg-background/60 px-2.5 text-left text-[13px] font-medium text-foreground hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
					>
						<Sparkles
							className="size-4 shrink-0 text-seal"
							aria-hidden="true"
						/>
						<span className="flex-1 truncate">Asistente Kilora</span>
					</button>
				)}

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
			<FormDialog
				open={creating}
				onOpenChange={setCreating}
				title="Registrar otro taller"
				description="Quedás como administrador. Podés cambiar entre tus talleres desde este menú cuando quieras."
			>
				<NewWorkshopForm
					onCancel={() => setCreating(false)}
					onCreated={(id) => {
						setCreating(false);
						onSelect(id);
					}}
				/>
			</FormDialog>
		</>
	);
}

const newWorkshopSchema = z.object({
	name: workshopName,
	nit: optionalNit,
	branch_name: requiredText("Ingresá el nombre de la sucursal").max(
		100,
		"Usá como máximo 100 caracteres",
	),
});

function NewWorkshopForm({
	onCancel,
	onCreated,
}: {
	onCancel: () => void;
	onCreated: (id: string) => void;
}) {
	const create = useCreateWorkshop();
	const qc = useQueryClient();
	const form = useForm({
		mode: "onChange",
		resolver: zodResolver(newWorkshopSchema),
		defaultValues: { name: "", nit: "", branch_name: "Principal" },
	});
	const submit = form.handleSubmit(async (values) => {
		form.clearErrors("root");
		try {
			const created = await create.mutateAsync({
				name: values.name,
				branch_name: values.branch_name,
				nit: values.nit || null,
			});
			await qc.refetchQueries({ queryKey: ["me"] });
			toast.success(`${values.name} registrado. Ya estás trabajando en él.`);
			if (created?.id) onCreated(created.id);
		} catch (error) {
			applyFormError(form, error);
		}
	});
	return (
		<Form {...form}>
			<form onSubmit={submit} className="grid gap-5" noValidate>
				<RequiredLegend />
				<TextField
					name="name"
					label="Nombre del taller"
					maxLength={100}
					autoFocus
					required
				/>
				<div className="grid gap-5 sm:grid-cols-2">
					<TextField
						name="branch_name"
						label="Primera sucursal"
						maxLength={100}
						description="Después podés tener más."
						required
					/>
					<NitField optional />
				</div>
				<RootError />
				<FormActions>
					<Button
						type="button"
						variant="outline"
						className="w-full sm:w-auto"
						onClick={onCancel}
					>
						Cancelar
					</Button>
					<SubmitButton pending={create.isPending} pendingLabel="Registrando…">
						Registrar taller
					</SubmitButton>
				</FormActions>
			</form>
		</Form>
	);
}
