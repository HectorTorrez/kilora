import { Link } from "@tanstack/react-router";
import {
	ArrowRight,
	BadgeCheck,
	Bell,
	Building2,
	Check,
	ClipboardList,
	Clock,
	EyeOff,
	FileText,
	History,
	LayoutTemplate,
	Lightbulb,
	Lock,
	Mail,
	MapPin,
	Menu,
	MessageCircle,
	Play,
	Plus,
	ScanLine,
	Share2,
	ShieldCheck,
	Smartphone,
	Sparkles,
	Wrench,
	X,
} from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import {
	Sheet,
	SheetClose,
	SheetContent,
	SheetDescription,
	SheetTitle,
} from "@/components/ui/sheet";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
	CONTACT_EMAIL,
	contactHref,
	HAS_CONTACT_WHATSAPP,
	LANDING_PAGES,
	type LandingAudience,
} from "@/lib/site";
import { cn } from "@/lib/utils";
import { usePreviewSwapMotion } from "./use-landing-motion";

type AudienceProps = { audience?: LandingAudience };

const WORKSHOP_NAV = [
	{ href: "#como-funciona", label: "Cómo funciona" },
	{ href: "#privacidad", label: "Privacidad" },
	{ href: "#precios", label: "Planes" },
	{ href: "#preguntas", label: "Preguntas" },
];

const OWNER_NAV = [
	{ href: "#como-funciona", label: "Cómo funciona" },
	{ href: "#compartir", label: "Compartir" },
	{ href: "#precios", label: "Precio" },
	{ href: "#preguntas", label: "Preguntas" },
];

function useHeaderOverDarkBand() {
	const [overDark, setOverDark] = useState(false);
	useEffect(() => {
		const bands = document.querySelectorAll("[data-header-tone='dark']");
		if (bands.length === 0) return;
		const headerMidline = 28;
		let observer: IntersectionObserver | undefined;
		const observe = () => {
			observer?.disconnect();
			const touching = new Set<Element>();
			observer = new IntersectionObserver(
				(entries) => {
					for (const entry of entries) {
						if (entry.isIntersecting) touching.add(entry.target);
						else touching.delete(entry.target);
					}
					setOverDark(touching.size > 0);
				},
				{
					rootMargin: `-${headerMidline}px 0px -${Math.max(window.innerHeight - headerMidline - 1, 0)}px 0px`,
				},
			);
			for (const band of bands) observer.observe(band);
		};
		observe();
		window.addEventListener("resize", observe);
		return () => {
			window.removeEventListener("resize", observe);
			observer?.disconnect();
		};
	}, []);
	return overDark;
}

export function LandingHeader({
	audience = "owner",
	demoEnabled,
}: AudienceProps & { demoEnabled: boolean }) {
	const [menuOpen, setMenuOpen] = useState(false);
	const menuButtonRef = useRef<HTMLButtonElement>(null);
	const workshop = audience === "workshop";
	const nav = workshop ? WORKSHOP_NAV : OWNER_NAV;
	const overDark = useHeaderOverDarkBand();
	return (
		<header
			data-tone={overDark ? "dark" : "light"}
			className="group/header sticky top-0 z-40 border-b bg-background/85 backdrop-blur-md transition-[background-color,border-color,color] duration-200 ease-out supports-[backdrop-filter]:bg-background/75 data-[tone=dark]:border-white/10 data-[tone=dark]:bg-[#0f141a]/80 data-[tone=dark]:text-[#eef1f4] supports-[backdrop-filter]:data-[tone=dark]:bg-[#0f141a]/70"
		>
			<div className="frame flex h-14 items-center gap-2 px-5 max-[361px]:px-4 md:gap-6 md:px-8">
				<Button
					type="button"
					variant="ghost"
					size="icon"
					ref={menuButtonRef}
					className="-ml-2.5 size-11 group-data-[tone=dark]/header:hover:bg-white/10 group-data-[tone=dark]/header:hover:text-white xl:hidden"
					aria-label="Abrir navegación"
					onClick={() => setMenuOpen(true)}
				>
					<Menu className="size-5" />
				</Button>
				<a
					href="#inicio"
					className="flex min-h-11 items-center gap-2.5 font-display text-[15px] font-bold tracking-[0.18em]"
					aria-label="Kilora, inicio"
				>
					<Logo />
					<span className="max-[361px]:hidden">KILORA</span>
				</a>
				<AudienceSwitch audience={audience} className="hidden md:inline-flex" />
				<nav aria-label="Secciones" className="ml-auto hidden xl:block">
					<ul className="flex items-center gap-1">
						{nav.map((item) => (
							<li key={item.href}>
								<a
									href={item.href}
									className="inline-flex min-h-11 items-center rounded-md px-3 text-sm text-ink-2 transition-colors hover:bg-surface hover:text-foreground group-data-[tone=dark]/header:text-white/70 group-data-[tone=dark]/header:hover:bg-white/10 group-data-[tone=dark]/header:hover:text-white"
								>
									{item.label}
								</a>
							</li>
						))}
					</ul>
				</nav>
				<div className="ml-auto flex items-center gap-1.5 md:gap-2 xl:ml-0">
					<Link
						to="/login"
						search={{
							redirect: workshop ? "/taller" : undefined,
						}}
						className={cn(
							buttonVariants({ variant: "ghost" }),
							"hidden h-11 px-4 group-data-[tone=dark]/header:hover:bg-white/10 group-data-[tone=dark]/header:hover:text-white md:inline-flex",
						)}
					>
						Ingresar
					</Link>
					<Link
						to="/registro"
						search={{
							redirect: workshop ? "/onboarding" : undefined,
						}}
						className={cn(buttonVariants(), "h-11 px-3 md:px-4")}
					>
						Crear cuenta
					</Link>
				</div>
			</div>
			<Sheet open={menuOpen} onOpenChange={setMenuOpen}>
				<SheetContent
					side="left"
					showCloseButton={false}
					onCloseAutoFocus={(event) => {
						event.preventDefault();
						menuButtonRef.current?.focus();
					}}
					className="w-[280px] max-w-[calc(100vw-2rem)] gap-0 p-5"
				>
					<div className="flex items-center justify-between gap-3">
						<p
							aria-hidden="true"
							className="flex items-center gap-2.5 font-display text-base font-bold tracking-[0.22em]"
						>
							<Logo />
							KILORA
						</p>
						<SheetClose
							aria-label="Cerrar menú"
							className="-mr-2.5 inline-flex size-11 items-center justify-center rounded-md text-ink-3 hover:bg-secondary hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
						>
							<X className="size-5" aria-hidden="true" />
						</SheetClose>
					</div>
					<SheetTitle className="sr-only">Menú</SheetTitle>
					<SheetDescription className="sr-only">
						Navegación principal de Kilora
					</SheetDescription>
					<div className="mt-6 space-y-6">
						<AudienceSwitch
							audience={audience}
							className="flex w-full"
							itemClassName="min-h-11"
							onNavigate={() => setMenuOpen(false)}
						/>
						<nav aria-label="Secciones de la página">
							<ul className="space-y-1">
								{nav.map((item) => (
									<li key={item.href}>
										<a
											href={item.href}
											onClick={() => setMenuOpen(false)}
											className="block rounded-md px-3 py-3 text-sm font-medium text-ink-2 hover:bg-secondary hover:text-foreground"
										>
											{item.label}
										</a>
									</li>
								))}
							</ul>
						</nav>
						<div className="space-y-2 border-t pt-5">
							<Link
								to="/registro"
								search={{ redirect: workshop ? "/onboarding" : undefined }}
								onClick={() => setMenuOpen(false)}
								className={`${buttonVariants({ size: "lg" })} w-full`}
							>
								{workshop
									? "Empezar con mi taller"
									: "Crear mi historial gratis"}
							</Link>
							<Link
								to="/login"
								search={{ redirect: workshop ? "/taller" : undefined }}
								onClick={() => setMenuOpen(false)}
								className={`${buttonVariants({ variant: "outline", size: "lg" })} w-full`}
							>
								Ingresar
							</Link>
							{demoEnabled && (
								<Link
									to="/login"
									search={{ redirect: workshop ? "/taller" : undefined }}
									onClick={() => setMenuOpen(false)}
									className={`${buttonVariants({ variant: "ghost", size: "lg" })} w-full`}
								>
									<Play className="size-4" aria-hidden="true" />
									Ver la demo
								</Link>
							)}
						</div>
					</div>
				</SheetContent>
			</Sheet>
		</header>
	);
}

function AudienceSwitch({
	audience = "owner",
	className,
	itemClassName = "min-h-[38px]",
	onNavigate,
}: AudienceProps & {
	className: string;
	itemClassName?: string;
	onNavigate?: () => void;
}) {
	const item = `${itemClassName} inline-flex flex-1 items-center justify-center rounded-md px-3 text-[13px] font-medium transition-colors`;
	const active = "bg-card text-foreground shadow-xs";
	const idle =
		"text-ink-3 hover:text-foreground group-data-[tone=dark]/header:text-white/60 group-data-[tone=dark]/header:hover:text-white";
	return (
		<nav
			aria-label="Elegir experiencia"
			className={`${className} rounded-lg border bg-surface p-[3px] group-data-[tone=dark]/header:border-white/15 group-data-[tone=dark]/header:bg-white/5`}
		>
			<Link
				to="/"
				aria-current={audience === "owner" ? "page" : undefined}
				onClick={onNavigate}
				className={`${item} ${audience === "owner" ? active : idle}`}
			>
				Propietarios
			</Link>
			<Link
				to="/talleres"
				aria-current={audience === "workshop" ? "page" : undefined}
				onClick={onNavigate}
				className={`${item} ${audience === "workshop" ? active : idle}`}
			>
				Talleres
			</Link>
		</nav>
	);
}

function Logo() {
	return (
		<svg
			viewBox="0 0 24 24"
			className="size-6 text-seal transition-colors duration-200 group-data-[tone=dark]/header:text-[#9cc3f0]"
			aria-hidden="true"
			focusable="false"
		>
			<rect
				x="1.5"
				y="1.5"
				width="21"
				height="21"
				rx="3"
				fill="none"
				stroke="currentColor"
				strokeWidth="1.5"
			/>
			<path
				d="M8 6v12M8 12l7-6M10.5 10l5 8"
				fill="none"
				stroke="currentColor"
				strokeWidth="1.8"
				strokeLinecap="square"
			/>
		</svg>
	);
}

export function Hero({ audience = "owner" }: AudienceProps) {
	const workshop = audience === "workshop";
	return (
		<section
			id="inicio"
			aria-labelledby="hero-title"
			className="relative overflow-hidden border-b"
		>
			<div
				data-motion="grid-parallax"
				className="grid-bg pointer-events-none absolute inset-0"
			/>
			<div className="frame relative grid grid-cols-1 gap-12 px-5 pt-14 pb-18 md:px-8 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)] lg:items-center lg:gap-10 lg:pt-20 lg:pb-24">
				<div className="min-w-0">
					<p data-motion="hero-item" className="eyebrow">
						<span className="inline-block size-1.5 rounded-full bg-seal" />
						{workshop
							? "Servicio para talleres · El Salvador"
							: "Servicio para propietarios · El Salvador"}
					</p>
					<h1
						id="hero-title"
						data-motion="hero-item"
						className="mt-6 font-display text-[2.5rem] leading-[1.03] font-bold tracking-[-0.03em] text-balance sm:text-6xl lg:text-[4.25rem]"
					>
						{workshop
							? "Tu taller en orden."
							: "Todo lo que le hicieron a tu carro,"}{" "}
						<span className="text-seal">
							{workshop ? "Tus clientes, informados." : "siempre contigo."}
						</span>
					</h1>
					<p
						data-motion="hero-item"
						className="mt-6 max-w-xl text-lg leading-relaxed text-pretty text-ink-2"
					>
						{workshop
							? "Administra órdenes, plantillas de cotización y seguimiento en vivo por WhatsApp desde un solo lugar. Reduce llamadas repetidas, trae clientes de vuelta con recomendaciones y entrega un historial profesional."
							: "Guarda servicios, repuestos, gastos y comprobantes en foto o PDF, recibe recordatorios de mantenimiento y comparte el historial con tu mecánico o al vender tu carro, aunque tu taller no use Kilora."}
					</p>
					<div
						data-motion="hero-item"
						className="mt-8 grid gap-3 sm:flex sm:flex-wrap sm:items-center"
					>
						<Link
							to="/registro"
							search={{ redirect: workshop ? "/onboarding" : undefined }}
							className={buttonVariants({ size: "lg" })}
						>
							{workshop ? "Empezar con mi taller" : "Crear mi historial gratis"}
							<ArrowRight />
						</Link>
						<Link
							to="/login"
							search={{ redirect: workshop ? "/taller" : undefined }}
							className={buttonVariants({ size: "lg", variant: "outline" })}
						>
							<Play className="size-4" aria-hidden="true" />
							Explorar demo interactiva
						</Link>
					</div>
					<p
						data-motion="hero-item"
						className="mt-5 font-mono text-xs text-ink-3"
					>
						{workshop
							? "Piloto gratis ($0 USD) · Sin tarjeta · Soporte directo en El Salvador"
							: "Gratis para propietarios · Sin tarjeta · Prueba la demo en 1 clic"}
					</p>
				</div>
				<div data-motion="hero-card" data-nosnippet className="min-w-0">
					{workshop ? <WorkshopOrderPreview /> : <HistoryCard />}
				</div>
			</div>
			<SpecStrip audience={audience} />
		</section>
	);
}

type WorkshopPreviewTab = "orden" | "seguimiento" | "cotizacion";

function WorkshopOrderPreview() {
	const [tab, setTab] = useState<WorkshopPreviewTab>("orden");
	const previewRef = useRef<HTMLElement>(null);
	usePreviewSwapMotion(previewRef, tab);

	return (
		<figure
			ref={previewRef}
			className="relative"
			aria-label="Vista previa interactiva de Kilora para talleres"
		>
			<Corners />
			<div className="relative rounded-lg border bg-card shadow-[0_1px_0_rgba(17,24,39,0.04),0_24px_48px_-24px_rgba(17,24,39,0.18)] dark:shadow-[0_1px_0_rgba(255,255,255,0.04),0_24px_48px_-24px_rgba(0,0,0,0.6)]">
				<div className="flex items-center justify-between gap-4 border-b px-5 py-4">
					<div>
						<p className="font-mono text-[11px] uppercase tracking-widest text-ink-3">
							{tab === "orden"
								? "Orden #148 · Sucursal Santa Tecla"
								: tab === "seguimiento"
									? "Enlace del cliente · Sin registro"
									: "Cotización COT-042 · Plantilla 5,000 km"}
						</p>
						<p className="mt-1 font-display text-lg font-bold">
							Toyota Corolla 2018{" "}
							<span className="ml-1 rounded border px-1.5 py-0.5 font-mono text-xs font-medium whitespace-nowrap text-ink-2">
								P 841 290
							</span>
						</p>
					</div>
					<span
						data-motion="swap-badge"
						className="shrink-0 rounded-full bg-warn-soft px-2.5 py-1 text-xs font-semibold text-warn"
					>
						{tab === "cotizacion" ? "Enviada" : "En reparación"}
					</span>
				</div>

				<fieldset className="border-b px-5 py-3">
					<legend className="sr-only">Elegir vista previa del taller</legend>
					<div className="flex flex-wrap items-center gap-2.5">
						<span className="font-mono text-[11px] uppercase tracking-widest text-ink-3">
							Vista
						</span>
						<ToggleGroup
							type="single"
							value={tab}
							onValueChange={(value) => {
								if (
									value === "orden" ||
									value === "seguimiento" ||
									value === "cotizacion"
								) {
									setTab(value);
								}
							}}
							spacing={1}
							className="flex-wrap rounded-md border bg-surface p-1"
						>
							{(
								[
									["orden", "Orden"],
									["seguimiento", "Seguimiento cliente"],
									["cotizacion", "Cotización"],
								] as const
							).map(([value, label]) => (
								<ToggleGroupItem
									key={value}
									value={value}
									className="min-h-10 min-w-0 rounded px-3 py-2 text-xs font-medium text-ink-3 hover:bg-transparent hover:text-foreground data-[state=on]:bg-card data-[state=on]:text-foreground data-[state=on]:shadow-sm"
								>
									{label}
								</ToggleGroupItem>
							))}
						</ToggleGroup>
					</div>
				</fieldset>

				<div className="space-y-4 p-5" aria-live="polite">
					{tab === "orden" && (
						<div className="space-y-4">
							<ol
								data-motion="swap-item"
								className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4"
								aria-label="Estados de la orden"
							>
								{["Recibido", "Diagnóstico", "En reparación", "Listo"].map(
									(status) => (
										<li
											key={status}
											className={`rounded-md border px-2 py-2.5 text-center ${status === "En reparación" ? "border-seal bg-seal-soft font-semibold text-seal" : "text-ink-3"}`}
										>
											{status}
										</li>
									),
								)}
							</ol>
							<ul
								data-motion="swap-item"
								className="divide-y rounded-md border px-4 text-sm"
							>
								{[
									["Cambio de aceite sintético 5W-30 + filtro", "$48.00"],
									["Juego de pastillas delanteras · Brembo", "$65.00"],
									["Mano de obra frenos y revisión", "$25.00"],
								].map(([job, price]) => (
									<li
										key={job}
										className="flex items-center justify-between gap-3 py-3"
									>
										<span className="flex min-w-0 items-center gap-2.5">
											<Check
												className="size-4 shrink-0 text-seal"
												aria-hidden="true"
											/>
											<span className="truncate">{job}</span>
										</span>
										<span className="shrink-0 font-mono text-xs text-ink-2 tabular-nums">
											{price}
										</span>
									</li>
								))}
							</ul>
							<div
								data-motion="swap-item"
								className="flex items-start gap-2.5 rounded-md bg-muted p-3.5 text-xs"
							>
								<Lock
									className="mt-0.5 size-3.5 shrink-0 text-ink-3"
									aria-hidden="true"
								/>
								<p className="leading-relaxed text-ink-2">
									<strong className="font-semibold text-foreground">
										Privado para tu equipo:
									</strong>{" "}
									costos internos y notas del mecánico nunca salen hacia el
									propietario ni a otros talleres.
								</p>
							</div>
						</div>
					)}

					{tab === "seguimiento" && (
						<div className="space-y-4">
							<div
								data-motion="swap-item"
								className="rounded-md border bg-background/60 p-4"
							>
								<div className="flex items-center justify-between gap-2 text-xs text-ink-3">
									<span className="font-mono uppercase tracking-wider">
										Mensaje del taller
									</span>
									<span className="inline-flex items-center gap-1 text-seal">
										<Clock className="size-3.5" aria-hidden="true" />
										Hoy, 4:30 p. m.
									</span>
								</div>
								<p className="mt-2 text-sm leading-relaxed">
									«Ya instalamos las pastillas delanteras y terminamos el cambio
									de aceite. Estamos haciendo la prueba final para entregar hoy
									por la tarde.»
								</p>
							</div>
							<div
								data-motion="swap-item"
								className="grid grid-cols-2 gap-2.5 text-xs"
							>
								<div className="rounded-md border p-3">
									<p className="text-ink-3">Qué ve el cliente</p>
									<p className="mt-1 font-medium">
										Estado, mensaje y hora estimada de entrega
									</p>
								</div>
								<div className="rounded-md border p-3">
									<p className="text-ink-3">Qué queda oculto</p>
									<p className="mt-1 font-medium">
										Costos internos, notas del equipo y detalles privados
									</p>
								</div>
							</div>
							<p
								data-motion="swap-item"
								className="flex items-center gap-2 text-xs text-ink-3"
							>
								<MessageCircle
									className="size-3.5 shrink-0 text-seal"
									aria-hidden="true"
								/>
								Se comparte por WhatsApp y evita llamadas repetidas de «¿ya está
								mi carro?».
							</p>
						</div>
					)}

					{tab === "cotizacion" && (
						<div className="space-y-4">
							<div
								data-motion="swap-item"
								className="flex flex-wrap items-center justify-between gap-2 rounded-md border bg-seal-soft/60 px-3.5 py-2.5 text-xs text-seal"
							>
								<span className="inline-flex items-center gap-1.5 font-medium">
									<LayoutTemplate className="size-3.5" aria-hidden="true" />
									Armada desde plantilla «Servicio 5,000 km»
								</span>
								<span className="font-mono">Válida 15 días</span>
							</div>
							<ul
								data-motion="swap-item"
								className="divide-y rounded-md border px-4 text-sm"
							>
								{[
									["Aceite 5W-30 sintético (4 qt)", "$36.00"],
									["Filtro de aceite original", "$12.00"],
									["Mano de obra + revisión de 20 puntos", "$20.00"],
								].map(([item, price]) => (
									<li
										key={item}
										className="flex items-center justify-between gap-3 py-2.5"
									>
										<span className="truncate">{item}</span>
										<span className="shrink-0 font-mono text-xs tabular-nums">
											{price}
										</span>
									</li>
								))}
							</ul>
							<div
								data-motion="swap-item"
								className="flex items-center justify-between rounded-md bg-secondary/60 px-4 py-2.5"
							>
								<span className="text-xs font-medium text-ink-2">
									Total estimado · lista para WhatsApp o impresión
								</span>
								<span className="font-display text-lg font-bold tabular-nums">
									$68.00
								</span>
							</div>
						</div>
					)}
				</div>
			</div>
			<figcaption
				data-motion="swap-badge"
				className="mt-4 flex items-start gap-2 font-mono text-xs leading-relaxed text-ink-3"
			>
				<BadgeCheck
					className="mt-0.5 size-3.5 shrink-0 text-seal"
					aria-hidden="true"
				/>
				{tab === "orden"
					? "Al marcar la orden como lista, el servicio se publica en el historial del vehículo."
					: tab === "seguimiento"
						? "El cliente consulta el avance sin crear cuenta; puedes desactivar el enlace cuando quieras."
						: "Si el cliente acepta la cotización, la conviertes en orden de trabajo con un clic."}
			</figcaption>
		</figure>
	);
}

type Viewer = "propietario" | "taller";

const RECORDS = [
	{
		date: "14 oct 2026",
		km: "84 210",
		job: "Cambio de aceite y filtro",
		parts: "Aceite 5W-30 · Filtro de aceite",
		brand: "Toyota",
		shop: "Taller Mecánico Ruiz",
		cost: "$48.00",
		note: "Revisar balatas en el próximo servicio",
	},
	{
		date: "02 jun 2026",
		km: "79 040",
		job: "Pastillas de freno delanteras",
		parts: "Juego de pastillas cerámicas",
		brand: "Brembo",
		shop: "AutoServicio La Cima",
		cost: "$65.00",
		note: "Discos dentro de tolerancia",
	},
	{
		date: "18 ene 2026",
		km: "72 655",
		job: "Alineación y balanceo",
		parts: "4 llantas",
		brand: null,
		shop: "Taller Mecánico Ruiz",
		cost: "$30.00",
		note: "Llanta trasera izq. con desgaste irregular",
	},
];

function HistoryCard() {
	const [viewer, setViewer] = useState<Viewer>("propietario");
	const cardRef = useRef<HTMLElement>(null);
	usePreviewSwapMotion(cardRef, viewer);
	const blind = viewer === "taller";
	return (
		<figure ref={cardRef} className="relative">
			<Corners />
			<div className="relative rounded-lg border bg-card shadow-[0_1px_0_rgba(17,24,39,0.04),0_24px_48px_-24px_rgba(17,24,39,0.18)] dark:shadow-[0_1px_0_rgba(255,255,255,0.04),0_24px_48px_-24px_rgba(0,0,0,0.6)]">
				<div className="flex items-center justify-between gap-4 border-b px-5 py-4">
					<div>
						<p className="font-mono text-[11px] uppercase tracking-widest text-ink-3">
							Vehículo
						</p>
						<p className="mt-1 font-display font-bold">
							Toyota Corolla 2016{" "}
							<span className="ml-1 rounded border px-1.5 py-0.5 font-mono text-xs font-medium whitespace-nowrap text-ink-2">
								P 512 834
							</span>
						</p>
					</div>
					<div className="text-right">
						<p className="font-mono text-[11px] uppercase tracking-widest text-ink-3">
							Kilometraje
						</p>
						<p className="mt-1 font-mono text-lg font-semibold whitespace-nowrap tabular-nums">
							<span
								data-motion="odometer"
								data-start="78400"
								data-target="84210"
							>
								84 210
							</span>
							<span className="ml-1 text-xs text-ink-3">km</span>
						</p>
					</div>
				</div>

				<fieldset className="border-b px-5 py-3">
					<legend className="sr-only">Ver el historial como</legend>
					<div className="flex items-center gap-3">
						<span className="font-mono text-[11px] uppercase tracking-widest text-ink-3">
							Ver como
						</span>
						<ToggleGroup
							type="single"
							value={viewer}
							onValueChange={(value) => {
								if (value === "propietario" || value === "taller")
									setViewer(value);
							}}
							spacing={1}
							className="flex-wrap rounded-md border bg-surface p-1"
						>
							{(
								[
									["propietario", "Propietario"],
									["taller", "Otro taller"],
								] as const
							).map(([value, label]) => (
								<ToggleGroupItem
									key={value}
									value={value}
									className="min-h-10 min-w-0 rounded px-3.5 py-2 text-xs font-medium text-ink-3 hover:bg-transparent hover:text-foreground data-[state=on]:bg-card data-[state=on]:text-foreground data-[state=on]:shadow-sm"
								>
									{label}
								</ToggleGroupItem>
							))}
						</ToggleGroup>
					</div>
				</fieldset>

				<ol className="relative px-5 py-2" aria-live="polite">
					{RECORDS.map((r, i) => (
						<li
							key={r.date}
							className="relative grid grid-cols-[auto_1fr] gap-x-4 py-3.5"
						>
							<div className="relative flex flex-col items-center">
								<span
									className={`mt-1.5 size-2.5 rounded-full border-2 ${i === 0 ? "border-seal bg-seal" : "border-ink-3 bg-card"}`}
								/>
								{i < RECORDS.length - 1 && (
									<span className="mt-1 w-px flex-1 bg-line" />
								)}
							</div>
							<div className="min-w-0">
								<div className="flex flex-wrap items-baseline justify-between gap-x-3">
									<p className="font-medium">{r.job}</p>
									<p className="font-mono text-xs text-ink-3 tabular-nums">
										{r.date} · {r.km} km
									</p>
								</div>
								<dl className="mt-1.5 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
									<dt className="text-ink-3">Taller</dt>
									<dd>
										<Field hidden={blind}>
											<span className="inline-flex items-center gap-1">
												{r.shop}
												<ShieldCheck
													className="size-3.5 text-seal"
													aria-label="Taller verificado"
												/>
											</span>
										</Field>
									</dd>
									<dt className="text-ink-3">Repuestos</dt>
									<dd>{r.parts}</dd>
									{r.brand && (
										<>
											<dt className="text-ink-3">Marca</dt>
											<dd>
												<Field hidden={blind}>{r.brand}</Field>
											</dd>
										</>
									)}
									<dt className="text-ink-3">Costo</dt>
									<dd className="font-mono tabular-nums">
										<Field hidden={blind}>{r.cost}</Field>
									</dd>
									<dt className="text-ink-3">Nota</dt>
									<dd className="line-clamp-2">
										<Field hidden={blind}>{r.note}</Field>
									</dd>
								</dl>
							</div>
						</li>
					))}
				</ol>
			</div>
			<figcaption
				data-motion="swap-badge"
				className="mt-4 flex items-start gap-2 font-mono text-xs leading-relaxed text-ink-3"
			>
				<EyeOff className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
				{blind
					? "Otro taller ve qué se hizo, cuándo y con qué kilometraje. Nada más."
					: "Consulta qué le hicieron a tu carro, dónde y cuánto pagaste."}
			</figcaption>
		</figure>
	);
}

function Field({ hidden, children }: { hidden: boolean; children: ReactNode }) {
	if (!hidden) return <span data-motion="swap-item">{children}</span>;
	return (
		<span
			data-motion="swap-item"
			className="inline-flex items-center gap-1.5 text-ink-3"
		>
			<span
				aria-hidden="true"
				className="redacted inline-block h-2.5 w-20 rounded-sm"
			/>
			<span className="sr-only">Oculto para otros talleres</span>
		</span>
	);
}

function Corners() {
	return (
		<div
			aria-hidden="true"
			className="pointer-events-none absolute -inset-3 hidden sm:block"
		>
			<span
				data-motion="hero-corner"
				className="absolute top-0 left-0 size-3 border-t border-l border-ink-3/60"
			/>
			<span
				data-motion="hero-corner"
				className="absolute top-0 right-0 size-3 border-t border-r border-ink-3/60"
			/>
			<span
				data-motion="hero-corner"
				className="absolute bottom-0 left-0 size-3 border-b border-l border-ink-3/60"
			/>
			<span
				data-motion="hero-corner"
				className="absolute right-0 bottom-0 size-3 border-r border-b border-ink-3/60"
			/>
		</div>
	);
}

const OWNER_SPECS = [
	{ value: "$0 / mes", label: "cuenta gratis para propietarios" },
	{ value: "Foto o PDF", label: "escanea y guarda comprobantes" },
	{ value: "7 y 30 días", label: "enlaces para mecánico y venta" },
	{ value: "Siempre tuyo", label: "aunque cambies de taller" },
];

const WORKSHOP_SPECS = [
	{ value: "En vivo", label: "seguimiento de orden por WhatsApp" },
	{ value: "Plantillas + IA", label: "cotiza en menos de 2 minutos" },
	{ value: "Multi-sucursal", label: "roles y bitácora para tu equipo" },
	{ value: "Privacidad real", label: "costos y notas nunca salen del taller" },
];

function SpecStrip({ audience = "owner" }: AudienceProps) {
	const specs = audience === "workshop" ? WORKSHOP_SPECS : OWNER_SPECS;
	return (
		<div className="relative border-t bg-background/60">
			<dl className="frame grid grid-cols-2 md:grid-cols-4">
				{specs.map((s, i) => (
					<div
						key={s.label}
						data-motion="hero-spec"
						className={`px-5 py-6 md:px-8 ${i % 2 === 1 ? "border-l" : ""} ${i > 1 ? "border-t md:border-t-0" : ""} ${i === 2 ? "md:border-l" : ""}`}
					>
						<dt className="sr-only">{s.label}</dt>
						<dd>
							<span className="block font-display text-2xl font-bold tracking-tight tabular-nums md:text-3xl">
								{s.value}
							</span>
							<span className="mt-1 block font-mono text-[11px] uppercase tracking-widest text-ink-3">
								{s.label}
							</span>
						</dd>
					</div>
				))}
			</dl>
		</div>
	);
}

function SectionHead({
	index,
	label,
	id,
	title,
	children,
	invert,
}: {
	index: string;
	label: string;
	id: string;
	title: ReactNode;
	children?: ReactNode;
	invert?: boolean;
}) {
	return (
		<div
			data-motion="section-head"
			className="grid gap-6 lg:grid-cols-[14rem_1fr] lg:gap-10"
		>
			<p
				data-motion="section-head-item"
				className={`font-mono text-[11px] uppercase tracking-widest ${invert ? "text-background/60" : "text-ink-3"}`}
			>
				<span className={invert ? "text-background" : "text-seal"}>
					[{index}]
				</span>{" "}
				{label}
			</p>
			<div>
				<h2
					id={id}
					data-motion="section-head-item"
					className="max-w-3xl font-display text-3xl leading-[1.08] font-bold tracking-[-0.02em] text-balance md:text-5xl"
				>
					{title}
				</h2>
				{children && (
					<p
						data-motion="section-head-item"
						className={`mt-5 max-w-2xl text-lg leading-relaxed text-pretty ${invert ? "text-background/70" : "text-ink-2"}`}
					>
						{children}
					</p>
				)}
			</div>
		</div>
	);
}

export function Problem({ audience = "owner" }: AudienceProps) {
	const workshop = audience === "workshop";
	const items = workshop
		? [
				{
					k: "Trabajo disperso",
					t: "Los datos del cliente están en una libreta, las fotos en un teléfono y el detalle de la reparación en otro chat.",
				},
				{
					k: "Llamadas repetidas",
					t: "Recepción pierde horas contestando «¿ya está listo mi carro?» y reenviando presupuestos hechos desde cero.",
				},
				{
					k: "Clientes que no vuelven",
					t: "Al entregar el carro se olvidan los mantenimientos recomendados y se pierde la oportunidad de la próxima visita.",
				},
			]
		: [
				{
					k: "Recibos perdidos",
					t: "El recibo quedó en la guantera y el detalle del trabajo, perdido entre mensajes viejos de WhatsApp.",
				},
				{
					k: "Memoria",
					t: "¿Cuándo cambiaste los frenos? ¿Qué aceite le pusieron? No tendrías que adivinar ni depender de tu memoria.",
				},
				{
					k: "Al vender o cambiar",
					t: "Cuidaste tu carro, pero al cambiar de mecánico o venderlo te cuesta demostrar los servicios que le hiciste.",
				},
			];
	return (
		<section aria-labelledby="problema-title" className="border-b">
			<div className="frame px-5 py-16 md:px-8 md:py-28">
				<SectionHead
					index="01"
					label="El problema"
					id="problema-title"
					title={
						workshop
							? "Cada orden debería tener su información a mano."
							: "Cuando cambias de taller, el historial se queda atrás."
					}
				>
					{workshop
						? "Reúne clientes, vehículos, cotizaciones, seguimiento y trabajos para que todo tu equipo trabaje sobre el mismo registro, con permisos claros por sucursal."
						: "Entre recibos de papel, chats y lo que recuerdas, es difícil llevar el control de tu carro. Kilora reúne tus servicios, comprobantes y próximos mantenimientos en un solo lugar."}
				</SectionHead>
				<ul
					data-motion="stagger-group"
					className="mt-14 grid border-t md:grid-cols-3 lg:ml-[15rem]"
				>
					{items.map((it, i) => (
						<li
							key={it.k}
							data-motion="stagger-item"
							className={`border-b py-6 md:border-b-0 md:py-8 ${i > 0 ? "md:border-l md:pl-6" : ""} ${i < 2 ? "md:pr-6" : ""}`}
						>
							<p className="font-mono text-[11px] uppercase tracking-widest text-ink-3">
								<X
									className="mr-1.5 inline size-3 -translate-y-px text-destructive"
									aria-hidden="true"
								/>
								{it.k}
							</p>
							<p className="mt-3 leading-relaxed">{it.t}</p>
						</li>
					))}
				</ul>
			</div>
		</section>
	);
}

export function HowItWorks({ audience = "owner" }: AudienceProps) {
	const workshop = audience === "workshop";
	const steps = workshop
		? [
				{
					icon: ClipboardList,
					title: "Recibe al cliente y abre la orden",
					body: "Registra el vehículo, el motivo y el kilometraje en segundos. Puedes empezar aunque el propietario todavía no tenga cuenta en Kilora.",
					meta: "Hoja lista para el mecánico",
				},
				{
					icon: MessageCircle,
					title: "Cotiza y mantén al cliente al tanto",
					body: "Usa plantillas o borradores con IA, envía la cotización o el enlace de seguimiento en vivo por WhatsApp y registra trabajos y repuestos.",
					meta: "Menos llamadas, más claridad",
				},
				{
					icon: History,
					title: "Entrega un historial y programa el regreso",
					body: "Marca la orden como lista para publicar el servicio, deja recomendaciones para el próximo mantenimiento e invita al propietario.",
					meta: "Costos internos siempre privados",
				},
			]
		: [
				{
					icon: Plus,
					title: "Crea tu cuenta y registra tu carro",
					body: "Ingresa marca, modelo y kilometraje en menos de un minuto. Empieza por tu cuenta, sin invitación del taller ni tarjeta.",
					meta: "Gratis desde tu teléfono",
				},
				{
					icon: ScanLine,
					title: "Escanea un comprobante o anota el servicio",
					body: "Toma una foto o sube un JPG, PNG, WebP o PDF. Revisa los datos extraídos, evita duplicados y conserva el archivo privado junto al servicio.",
					meta: "De cualquier taller",
				},
				{
					icon: Bell,
					title: "Controla tus mantenimientos y comparte fácil",
					body: "Mira cuándo fue tu último cambio de aceite o frenos, activa recordatorios por correo y comparte un enlace al mecánico (7 días) o al vender (30 días).",
					meta: "Siempre contigo",
				},
			];
	return (
		<section
			id="como-funciona"
			aria-labelledby="como-title"
			className="scroll-mt-20 border-b"
		>
			<div className="frame px-5 py-16 md:px-8 md:py-28">
				<SectionHead
					index="02"
					label="Cómo funciona"
					id="como-title"
					title={
						workshop
							? "De la recepción a la entrega, en tres pasos."
							: "El historial de tu carro empieza contigo."
					}
				/>
				<ol
					data-motion="stagger-group"
					className="mt-14 grid gap-px overflow-hidden rounded-lg border bg-line md:grid-cols-3"
				>
					{steps.map((s, i) => (
						<li
							key={s.title}
							data-motion="stagger-item"
							className="flex flex-col bg-card p-6 md:p-8"
						>
							<div className="flex items-center justify-between">
								<span className="flex size-10 items-center justify-center rounded-md border bg-seal-soft text-seal">
									<s.icon className="size-5" aria-hidden="true" />
								</span>
								<span className="font-mono text-xs text-ink-3">
									0{i + 1} / 03
								</span>
							</div>
							<h3 className="mt-8 font-display text-xl font-bold">{s.title}</h3>
							<p className="mt-3 flex-1 leading-relaxed text-ink-2">{s.body}</p>
							<p className="mt-8 border-t pt-4 font-mono text-[11px] uppercase tracking-widest text-ink-3">
								{s.meta}
							</p>
						</li>
					))}
				</ol>
			</div>
		</section>
	);
}

const OWNER_FEATURES = [
	{
		icon: ScanLine,
		label: "Escaneo y archivo",
		title: "Foto o PDF convertido en servicio",
		body: "Sube un comprobante JPG, PNG, WebP o PDF (hasta 4 MB), revisa los datos extraídos y guarda el archivo privado para descargarlo cuando quieras. Te avisamos si parece duplicado.",
	},
	{
		icon: Bell,
		label: "Próximo servicio",
		title: "Plan de mantenimiento y recordatorios",
		body: "Visualiza próximas fechas y kilometrajes según tu historial real, ajusta intervalos por vehículo y activa recordatorios opcionales por correo.",
	},
	{
		icon: Wrench,
		label: "Anatomía y último cambio",
		title: "Mira rápido qué se cambió y cuándo",
		body: "Consulta de un vistazo aceite, frenos y batería, explora las piezas trabajadas en el mapa visual de tu carro y lee explicaciones en palabras claras.",
	},
	{
		icon: Share2,
		label: "Para tu mecánico",
		title: "Comparte servicios por WhatsApp (7 días)",
		body: "Elige qué servicios mostrar antes de llevar tu carro a un nuevo taller. El mecánico ve el contexto técnico sin cuenta, sin tus precios ni tus comprobantes.",
	},
	{
		icon: FileText,
		label: "Al vender tu carro",
		title: "Reporte para venta listo para imprimir",
		body: "Genera un enlace de 30 días o PDF con fechas, talleres y kilometraje verificables. Tus montos, notas personales y recibos quedan fuera del reporte.",
	},
	{
		icon: ShieldCheck,
		label: "Historial trazable",
		title: "Siempre tuyo, de cualquier taller",
		body: "Registra servicios manuales o conecta talleres que usan Kilora. Las correcciones quedan fechadas conservando el historial original.",
	},
];

const WORKSHOP_FEATURES = [
	{
		icon: LayoutTemplate,
		label: "Cotizaciones rápidas",
		title: "Plantillas reutilizables y borrador con IA",
		body: "Guarda trabajos frecuentes como «Servicio 5,000 km», ajusta precios y marcas de repuestos en segundos, imprime o envía el enlace por WhatsApp y conviértelo en orden.",
	},
	{
		icon: Clock,
		label: "Seguimiento en vivo",
		title: "Menos llamadas de «¿ya está mi carro?»",
		body: "Comparte un enlace por WhatsApp con el estado actual, un mensaje para el cliente y la hora estimada de entrega. Sin mostrar trabajos, precios ni notas internas.",
	},
	{
		icon: Wrench,
		label: "Control de órdenes",
		title: "Hoja del mecánico y cotizado vs. cobrado",
		body: "Sigue cada vehículo desde recibido hasta listo, imprime la hoja de trabajo para piso, registra marcas de repuestos y compara lo cotizado contra el cobro final.",
	},
	{
		icon: Lightbulb,
		label: "Retención de clientes",
		title: "Recomendaciones que traen visitas de vuelta",
		body: "Anota trabajos sugeridos por fecha o kilometraje para ver en tu tablero qué clientes tienen mantenimientos próximos o vencidos y contactarlos a tiempo.",
	},
	{
		icon: Building2,
		label: "Equipo y sucursales",
		title: "Roles, sucursales y bitácora permanente",
		body: "Asigna administración, recepción o mecánica por sucursal. Cada cambio sensible queda registrado en la bitácora de actividad con autor y hora.",
	},
	{
		icon: BadgeCheck,
		label: "Confianza y privacidad",
		title: "Sello verificado y costos protegidos",
		body: "Verifica tu taller para destacar en el historial de tus clientes. Tus costos internos, precios y notas privadas nunca se comparten con otros talleres.",
	},
];

export function Features({ audience = "owner" }: AudienceProps) {
	const workshop = audience === "workshop";
	const features = workshop ? WORKSHOP_FEATURES : OWNER_FEATURES;
	return (
		<section
			id="funciones"
			aria-labelledby="funciones-title"
			className="scroll-mt-20 border-b bg-surface"
		>
			<div className="frame px-5 py-16 md:px-8 md:py-28">
				<SectionHead
					index="03"
					label="Qué incluye"
					id="funciones-title"
					title={
						workshop
							? "Todo lo que necesita tu taller para operar con orden."
							: "Guarda el servicio. Entiende tu carro."
					}
				>
					{workshop
						? "Herramientas diseñadas para talleres independientes en El Salvador: desde la cotización inicial hasta el seguimiento y el regreso del cliente."
						: "Más que una carpeta de recibos: recordatorios, mapa visual de piezas y enlaces seguros para tu mecánico o comprador."}
				</SectionHead>
				<ul
					data-motion="stagger-group"
					className="mt-14 grid gap-px overflow-hidden rounded-lg border bg-line md:grid-cols-2 lg:grid-cols-3"
				>
					{features.map((feature) => (
						<li
							key={feature.title}
							data-motion="stagger-item"
							className="bg-card p-6 md:p-8"
						>
							<div className="flex items-center justify-between gap-4">
								<feature.icon
									className="size-5 shrink-0 text-seal"
									aria-hidden="true"
								/>
								<p className="font-mono text-[11px] uppercase tracking-widest text-ink-3">
									{feature.label}
								</p>
							</div>
							<h3 className="mt-6 font-display text-xl font-bold">
								{feature.title}
							</h3>
							<p className="mt-3 leading-relaxed text-ink-2">{feature.body}</p>
						</li>
					))}
				</ul>
				<div
					data-motion="rise"
					className="mt-6 flex flex-col gap-4 rounded-lg border bg-seal-soft p-6 dark:bg-accent sm:flex-row sm:items-start md:p-8"
				>
					<Sparkles
						className="size-5 shrink-0 text-seal dark:text-primary"
						aria-hidden="true"
					/>
					<div>
						<h3 className="font-display text-xl font-bold">
							{workshop
								? "Asistente IA integrado en tu operación diaria"
								: "¿Cuánto gasté este año? ¿Cuándo cambié las pastillas?"}
						</h3>
						<p className="mt-2 max-w-3xl leading-relaxed text-ink-2">
							{workshop
								? "Pregúntale por órdenes abiertas, recomendaciones pendientes o redacta mensajes claros de cotización para WhatsApp respetando los permisos de tu cuenta."
								: "Pregúntale al asistente sobre los servicios y gastos de tus vehículos. Responde con los datos que ya guardaste y te explica los trabajos técnicos en palabras simples."}
						</p>
					</div>
				</div>
			</div>
		</section>
	);
}

const LAYERS: { field: string; owner: boolean; shop: boolean }[] = [
	{ field: "Trabajo o pieza", owner: true, shop: true },
	{ field: "Marca del repuesto", owner: true, shop: false },
	{ field: "Fecha del servicio", owner: true, shop: true },
	{ field: "Kilometraje", owner: true, shop: true },
	{ field: "Taller que lo hizo", owner: true, shop: false },
	{ field: "Costo y cotización", owner: true, shop: false },
	{ field: "Fotos", owner: true, shop: false },
	{ field: "Comprobantes del propietario", owner: true, shop: false },
	{ field: "Notas del servicio", owner: true, shop: false },
	{ field: "Costos internos y notas privadas", owner: false, shop: false },
];

export function TwoLayers({ audience = "owner" }: AudienceProps) {
	return (
		<section
			id="dos-capas"
			data-header-tone="dark"
			aria-labelledby="capas-title"
			className="dark-band scroll-mt-20 border-b bg-foreground text-background"
		>
			<div className="frame px-5 py-16 md:px-8 md:py-28">
				<SectionHead
					index="04"
					label="Privacidad por diseño"
					id="capas-title"
					title="Comparte el mantenimiento con tranquilidad."
					invert
				>
					{audience === "workshop"
						? "Comparte con el propietario los trabajos realizados y lo cobrado. Tus costos internos y notas del mecánico quedan privados. Otro taller vinculado solo recibe el contexto de mantenimiento, sin tus precios ni la identidad de tu taller."
						: "Consulta tus servicios y lo que pagaste. Otro taller vinculado puede conocer los trabajos anteriores sin ver tus pagos ni notas. Los comprobantes que agregas tú son privados y no se incluyen en el reporte para venta."}
				</SectionHead>
				<div
					data-motion="table-rows"
					className="mt-14 overflow-x-auto lg:ml-[15rem]"
				>
					<table className="w-full border-collapse text-left">
						<caption className="sr-only">
							Qué ve cada persona en un registro del historial
						</caption>
						<thead>
							<tr className="border-b border-background/15 font-mono text-[11px] uppercase tracking-widest text-background/60">
								<th scope="col" className="py-4 pr-4 font-normal">
									Dato del registro
								</th>
								<th
									scope="col"
									className="w-24 px-2 py-4 font-normal sm:w-36 sm:px-4"
								>
									Propietario
								</th>
								<th
									scope="col"
									className="w-24 px-2 py-4 font-normal sm:w-36 sm:px-4"
								>
									Otro taller
								</th>
							</tr>
						</thead>
						<tbody>
							{LAYERS.map((row) => (
								<tr key={row.field} className="border-b border-background/10">
									<th scope="row" className="py-4 pr-4 font-medium">
										{row.field}
									</th>
									<td className="px-2 py-4 sm:px-4">
										<Mark on={row.owner} />
									</td>
									<td className="px-2 py-4 sm:px-4">
										<Mark on={row.shop} />
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			</div>
		</section>
	);
}

function Mark({ on }: { on: boolean }) {
	return on ? (
		<span className="inline-flex items-center gap-2 font-mono text-xs text-[#9cc3f0]">
			<Check className="size-4" aria-hidden="true" />
			<span className="max-sm:sr-only">Visible</span>
		</span>
	) : (
		<span className="inline-flex items-center gap-2 font-mono text-xs text-background/45">
			<EyeOff className="size-4" aria-hidden="true" />
			<span className="max-sm:sr-only">Oculto</span>
		</span>
	);
}

export function LocalTrust({ audience = "owner" }: AudienceProps) {
	const workshop = audience === "workshop";
	const items = workshop
		? [
				{
					icon: MapPin,
					title: "Hecho para El Salvador",
					body: "Montos en dólares (USD), placas locales y horarios en hora de El Salvador sin configurar nada.",
				},
				{
					icon: MessageCircle,
					title: "Pensado para WhatsApp",
					body: "Cotizaciones y enlaces de seguimiento en vivo listos para enviar por WhatsApp sin obligar al cliente a registrarse.",
				},
				{
					icon: Smartphone,
					title: "Ligero en datos móviles",
					body: "Funciona desde el navegador en cualquier teléfono o computadora de recepción, sin instalar programas pesados.",
				},
				{
					icon: ShieldCheck,
					title: "Soporte directo local",
					body: "Te ayudamos a cargar tus primeras plantillas y configurar sucursales hablando directo con el equipo en español.",
				},
			]
		: [
				{
					icon: MapPin,
					title: "Hecho para El Salvador",
					body: "Montos en dólares (USD), formato de placas locales y todo en español claro para tu día a día.",
				},
				{
					icon: MessageCircle,
					title: "Comparte por WhatsApp",
					body: "Envía antecedentes a tu mecánico (7 días) o un reporte al vender tu carro (30 días) sin exponer tus montos.",
				},
				{
					icon: Smartphone,
					title: "Sin apps pesadas",
					body: "Abre tu historial desde el navegador de tu teléfono incluso en 4G y guarda recibos con una foto al instante.",
				},
				{
					icon: ShieldCheck,
					title: "Tu historial es tuyo",
					body: "Funciona con cualquier taller de El Salvador, use Kilora o no. Tus comprobantes y precios siempre son privados.",
				},
			];
	return (
		<section
			aria-labelledby="confianza-sv-title"
			className="border-b bg-surface"
		>
			<div className="frame px-5 py-20 md:px-8 md:py-24">
				<SectionHead
					index="05"
					label="Pensado para El Salvador"
					id="confianza-sv-title"
					title={
						workshop
							? "Diseñado para cómo trabajan los talleres acá."
							: "Diseñado para cuidar tu carro sin complicaciones."
					}
				/>
				<ul
					data-motion="stagger-group"
					className="mt-12 grid gap-px overflow-hidden rounded-lg border bg-line sm:grid-cols-2 lg:ml-[15rem]"
				>
					{items.map((item) => (
						<li
							key={item.title}
							data-motion="stagger-item"
							className="flex gap-4 bg-card p-6"
						>
							<span className="flex size-9 shrink-0 items-center justify-center rounded-md border bg-seal-soft text-seal">
								<item.icon className="size-4" aria-hidden="true" />
							</span>
							<div>
								<h3 className="font-display text-base font-bold">
									{item.title}
								</h3>
								<p className="mt-1.5 text-sm leading-relaxed text-pretty text-ink-2">
									{item.body}
								</p>
							</div>
						</li>
					))}
				</ul>
			</div>
		</section>
	);
}

export function ServicePlans({ audience = "owner" }: AudienceProps) {
	const workshop = audience === "workshop";
	const salesHref = contactHref(
		"Consulta comercial · Kilora para talleres",
		"Hola, quiero consultar sobre Kilora para mi taller (sucursales, acompañamiento y planes).",
	);

	return (
		<section
			id="precios"
			aria-labelledby="precios-title"
			className="scroll-mt-20 border-b"
		>
			<div className="frame px-5 py-16 md:px-8 md:py-28">
				<SectionHead
					index="06"
					label="Planes del servicio"
					id="precios-title"
					title={
						workshop
							? "Empieza gratis en el piloto. Crece a tu ritmo."
							: "Un servicio gratis para cuidar tu carro."
					}
				>
					{workshop
						? "Sin contratos forzosos ni tarjeta de crédito. El acceso piloto para talleres independientes es de $0 USD al mes; si necesitas puesta en marcha guiada o varias sucursales, cotizamos según tu equipo."
						: "Crea tu cuenta sin tarjeta y guarda todos los servicios de tus carros. Los talleres financian sus herramientas profesionales."}
				</SectionHead>

				{workshop ? (
					<div
						data-motion="stagger-group"
						className="mt-14 grid gap-6 lg:ml-[15rem] lg:grid-cols-2"
					>
						<div
							data-motion="stagger-item"
							className="flex flex-col rounded-lg border-2 border-seal bg-card p-6 md:p-8"
						>
							<div className="flex items-center justify-between gap-3">
								<p className="font-mono text-[11px] uppercase tracking-widest text-seal">
									Taller independiente · Piloto
								</p>
								<span className="rounded-full bg-ok-soft px-2.5 py-0.5 text-xs font-semibold text-ok">
									Gratis en piloto
								</span>
							</div>
							<p className="mt-4 font-display text-4xl font-bold tracking-tight tabular-nums">
								$0{" "}
								<span className="font-sans text-base font-normal text-ink-3">
									USD / mes · durante el piloto
								</span>
							</p>
							<p className="mt-2 text-sm leading-relaxed text-ink-2">
								Acceso completo para talleres en el programa piloto inicial, sin
								tarjeta ni permanencia. Digitaliza recepción, cotizaciones y
								seguimiento desde hoy.
							</p>
							<ul className="mt-6 flex-1 space-y-2.5 border-t pt-6 text-sm text-ink-2">
								{[
									"Clientes, vehículos y órdenes de trabajo ilimitadas",
									"Cotizaciones por WhatsApp, plantillas y hoja imprimible",
									"Enlace de seguimiento en vivo para clientes",
									"Recomendaciones de mantenimiento y asistente IA",
									"Sello de taller verificado y soporte en El Salvador",
								].map((item) => (
									<li key={item} className="flex items-start gap-2.5">
										<Check
											className="mt-0.5 size-4 shrink-0 text-seal"
											aria-hidden="true"
										/>
										<span>{item}</span>
									</li>
								))}
							</ul>
							<Link
								to="/registro"
								search={{ redirect: "/onboarding" }}
								className={`${buttonVariants({ size: "lg" })} mt-8 w-full`}
							>
								Empezar gratis con mi taller
								<ArrowRight />
							</Link>
						</div>

						<div
							data-motion="stagger-item"
							className="flex flex-col rounded-lg border bg-card p-6 md:p-8"
						>
							<div className="flex items-center justify-between gap-3">
								<p className="font-mono text-[11px] uppercase tracking-widest text-ink-3">
									Multi-sucursal y acompañamiento
								</p>
								<span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-ink-2">
									Por sucursal
								</span>
							</div>
							<p className="mt-4 font-display text-3xl font-bold tracking-tight">
								Implementación guiada
							</p>
							<p className="mt-1 font-mono text-xs text-ink-3">
								Cotización según sucursales y tamaño del equipo
							</p>
							<p className="mt-3 text-sm leading-relaxed text-ink-2">
								Para talleres con varias sucursales o equipos que quieren
								arrancar con carga de plantillas, configuración de roles y
								acompañamiento directo en El Salvador.
							</p>
							<ul className="mt-6 flex-1 space-y-2.5 border-t pt-6 text-sm text-ink-2">
								{[
									"Todo lo incluido en Taller independiente",
									"Múltiples sucursales y permisos por rol (admin, recepción, mecánico)",
									"Bitácora de auditoría completa por miembro",
									"Sesión guiada de configuración y carga inicial de plantillas",
									"Canal directo de soporte y capacitación en El Salvador",
								].map((item) => (
									<li key={item} className="flex items-start gap-2.5">
										<Check
											className="mt-0.5 size-4 shrink-0 text-seal"
											aria-hidden="true"
										/>
										<span>{item}</span>
									</li>
								))}
							</ul>
							<a
								href={salesHref}
								target={HAS_CONTACT_WHATSAPP ? "_blank" : undefined}
								rel={HAS_CONTACT_WHATSAPP ? "noopener noreferrer" : undefined}
								className={`${buttonVariants({ size: "lg", variant: "outline" })} mt-8 w-full`}
							>
								{HAS_CONTACT_WHATSAPP ? (
									<MessageCircle className="size-4" aria-hidden="true" />
								) : (
									<Mail className="size-4" aria-hidden="true" />
								)}
								{HAS_CONTACT_WHATSAPP
									? "Escribir por WhatsApp"
									: "Escribir por correo"}
							</a>
						</div>
					</div>
				) : (
					<div
						data-motion="stagger-group"
						className="mt-14 grid gap-6 lg:ml-[15rem] lg:grid-cols-[1.2fr_1fr]"
					>
						<div
							data-motion="stagger-item"
							className="flex flex-col rounded-lg border-2 border-seal bg-card p-6 md:p-8"
						>
							<div className="flex items-center justify-between gap-3">
								<p className="font-mono text-[11px] uppercase tracking-widest text-seal">
									Plan Propietario
								</p>
								<span className="rounded-full bg-ok-soft px-2.5 py-0.5 text-xs font-semibold text-ok">
									Siempre gratis
								</span>
							</div>
							<p className="mt-4 font-display text-4xl font-bold tracking-tight tabular-nums">
								$0{" "}
								<span className="font-sans text-base font-normal text-ink-3">
									USD / mes
								</span>
							</p>
							<p className="mt-2 text-sm leading-relaxed text-ink-2">
								Sin tarjeta, sin período de prueba que vence y sin depender de
								que tu taller use Kilora.
							</p>
							<ul className="mt-6 flex-1 space-y-2.5 border-t pt-6 text-sm text-ink-2">
								{[
									"Todos tus carros e historial de cualquier taller",
									"Escaneo IA de comprobantes en foto o PDF y archivo privado",
									"Plan de próximos mantenimientos y recordatorios por correo",
									"Enlace de 7 días para compartir con tu mecánico sin precios",
									"Reporte para venta de 30 días listo para imprimir o PDF",
								].map((item) => (
									<li key={item} className="flex items-start gap-2.5">
										<Check
											className="mt-0.5 size-4 shrink-0 text-seal"
											aria-hidden="true"
										/>
										<span>{item}</span>
									</li>
								))}
							</ul>
							<Link
								to="/registro"
								search={{ redirect: undefined }}
								className={`${buttonVariants({ size: "lg" })} mt-8 w-full`}
							>
								Crear mi cuenta gratis
								<ArrowRight />
							</Link>
						</div>

						<div
							data-motion="stagger-item"
							className="flex flex-col justify-between rounded-lg border bg-surface/70 p-6 md:p-8"
						>
							<div>
								<p className="font-mono text-[11px] uppercase tracking-widest text-ink-3">
									¿Por qué es gratis?
								</p>
								<h3 className="mt-4 font-display text-xl font-bold">
									Tu historial pertenece a tu carro.
								</h3>
								<p className="mt-3 text-sm leading-relaxed text-ink-2">
									Kilora ofrece herramientas profesionales de gestión para
									talleres automotrices. Mantener el historial gratuito para
									propietarios permite que el registro te acompañe siempre, sin
									vender tus datos ni mostrar anuncios.
								</p>
							</div>
							<div className="mt-8 space-y-3 border-t pt-6 text-xs text-ink-2">
								<p className="flex items-center gap-2">
									<ShieldCheck
										className="size-4 shrink-0 text-seal"
										aria-hidden="true"
									/>
									Tus comprobantes y precios son privados.
								</p>
								<p className="flex items-center gap-2">
									<Lock
										className="size-4 shrink-0 text-seal"
										aria-hidden="true"
									/>
									Respaldado en la nube aunque cambies de teléfono.
								</p>
							</div>
						</div>
					</div>
				)}
			</div>
		</section>
	);
}

export function OtherAudience({ audience = "owner" }: AudienceProps) {
	const workshop = audience === "workshop";
	return (
		<section
			aria-labelledby="otra-experiencia-title"
			className="border-b bg-surface"
		>
			<div
				data-motion="rise"
				className="frame flex flex-col gap-5 px-5 py-10 sm:flex-row sm:items-center sm:justify-between md:px-8"
			>
				<div>
					<h2
						id="otra-experiencia-title"
						className="font-display text-xl font-bold"
					>
						{workshop
							? "¿Buscas guardar el historial de tu propio carro?"
							: "¿Tienes un taller automotriz?"}
					</h2>
					<p className="mt-2 max-w-xl text-sm text-ink-3">
						{workshop
							? "Puedes empezar gratis como propietario aunque tu mecánico no use Kilora."
							: "Conoce el servicio para organizar clientes, órdenes, plantillas y seguimiento por WhatsApp en tu taller."}
					</p>
				</div>
				<Link
					to={workshop ? "/" : "/talleres"}
					className={`${buttonVariants({ variant: "outline" })} shrink-0`}
				>
					{workshop ? "Kilora para propietarios" : "Kilora para talleres"}
					<ArrowRight />
				</Link>
			</div>
		</section>
	);
}

export function FaqSection({ audience = "owner" }: AudienceProps) {
	const faqs = LANDING_PAGES[audience].faqs;
	return (
		<section
			id="preguntas"
			aria-labelledby="faq-title"
			className="scroll-mt-20 border-b"
		>
			<div className="frame px-5 py-16 md:px-8 md:py-28">
				<SectionHead
					index="07"
					label="Preguntas frecuentes"
					id="faq-title"
					title={
						audience === "workshop"
							? "Preguntas sobre Kilora para talleres."
							: "Preguntas sobre el historial de tu carro."
					}
				/>
				<div
					data-motion="stagger-group"
					className="mt-14 border-t lg:ml-[15rem]"
				>
					{faqs.map((f) => (
						<details
							key={f.q}
							data-motion="stagger-item"
							className="faq group border-b"
						>
							<summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 font-display text-lg font-semibold [&::-webkit-details-marker]:hidden">
								<h3>{f.q}</h3>
								<Plus
									className="size-4 shrink-0 text-ink-3 transition-transform duration-200 group-open:rotate-45"
									aria-hidden="true"
								/>
							</summary>
							<p className="max-w-2xl pb-6 leading-relaxed text-ink-2">{f.a}</p>
						</details>
					))}
				</div>
			</div>
		</section>
	);
}

export function FinalCta({ audience = "owner" }: AudienceProps) {
	const workshop = audience === "workshop";
	const demoHref = contactHref(
		"Consulta sobre Kilora para talleres",
		"Hola, quiero conocer cómo implementar Kilora en mi taller.",
	);
	return (
		<section
			aria-labelledby="cta-title"
			className="relative overflow-hidden border-b"
		>
			<div
				data-motion="grid-parallax"
				className="grid-bg pointer-events-none absolute inset-0"
			/>
			<div
				data-motion="rise"
				className="frame relative px-5 py-20 text-center md:px-8 md:py-28"
			>
				<p className="eyebrow justify-center">Empieza hoy</p>
				<h2
					id="cta-title"
					className="mx-auto mt-6 max-w-3xl font-display text-4xl leading-[1.05] font-bold tracking-[-0.03em] text-balance md:text-6xl"
				>
					{workshop ? "Organiza tu taller." : "Cuidas tu carro."}{" "}
					<span className="text-seal">
						{workshop
							? "Dale continuidad a cada servicio."
							: "Conserva su historia."}
					</span>
				</h2>
				<div className="mx-auto mt-10 grid max-w-sm gap-3 sm:flex sm:max-w-none sm:flex-wrap sm:justify-center">
					<Link
						to="/registro"
						search={{ redirect: workshop ? "/onboarding" : undefined }}
						className={buttonVariants({ size: "lg" })}
					>
						{workshop ? "Empezar con mi taller" : "Crear mi historial gratis"}
						<ArrowRight />
					</Link>
					<Link
						to="/login"
						search={{ redirect: workshop ? "/taller" : undefined }}
						className={buttonVariants({ size: "lg", variant: "outline" })}
					>
						<Play className="size-4" aria-hidden="true" />
						Explorar demo interactiva
					</Link>
					{workshop && (
						<a
							href={demoHref}
							target={HAS_CONTACT_WHATSAPP ? "_blank" : undefined}
							rel={HAS_CONTACT_WHATSAPP ? "noopener noreferrer" : undefined}
							className={buttonVariants({ size: "lg", variant: "ghost" })}
						>
							{HAS_CONTACT_WHATSAPP ? (
								<MessageCircle className="size-4" aria-hidden="true" />
							) : (
								<Mail className="size-4" aria-hidden="true" />
							)}
							{HAS_CONTACT_WHATSAPP
								? "Escribir por WhatsApp"
								: "Escribir por correo"}
						</a>
					)}
				</div>
				<p className="mt-6 font-mono text-xs text-ink-3">
					{workshop
						? "Piloto gratis ($0 USD) · Sin tarjeta · Soporte directo en El Salvador"
						: "Gratis para propietarios · Sin tarjeta · Prueba la demo en 1 clic"}
				</p>
			</div>
		</section>
	);
}

export function LandingFooter({ audience = "owner" }: AudienceProps) {
	const workshop = audience === "workshop";
	const whatsappSupportHref = HAS_CONTACT_WHATSAPP
		? contactHref(
				"Soporte · Kilora",
				"Hola equipo de Kilora, tengo una consulta sobre el servicio.",
			)
		: null;
	return (
		<footer>
			<div className="frame px-5 py-12 md:px-8">
				<div className="grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-[1.4fr_1fr_1fr_1fr] md:gap-10">
					<div className="col-span-2 space-y-3 md:col-span-1">
						<div className="flex items-center gap-2.5 font-display text-sm font-bold tracking-[0.22em]">
							<Logo />
							KILORA
						</div>
						<p className="max-w-xs text-sm leading-relaxed text-ink-3">
							{workshop
								? "Servicio web para talleres automotrices independientes en El Salvador."
								: "Historial digital de mantenimiento vehicular para propietarios en El Salvador."}
						</p>
					</div>

					<div>
						<p className="font-mono text-xs uppercase tracking-widest text-ink-3">
							Servicio
						</p>
						<ul className="mt-2 text-sm text-ink-2 md:mt-3 md:space-y-2">
							<li>
								<Link
									to="/"
									className="inline-flex min-h-11 items-center hover:text-foreground md:min-h-0"
								>
									Para propietarios
								</Link>
							</li>
							<li>
								<Link
									to="/talleres"
									className="inline-flex min-h-11 items-center hover:text-foreground md:min-h-0"
								>
									Para talleres
								</Link>
							</li>
							<li>
								<Link
									to={workshop ? "/talleres" : "/"}
									hash="precios"
									className="inline-flex min-h-11 items-center hover:text-foreground md:min-h-0"
								>
									{workshop ? "Planes" : "Precio"}
								</Link>
							</li>
							<li>
								<Link
									to={workshop ? "/talleres" : "/"}
									hash="preguntas"
									className="inline-flex min-h-11 items-center hover:text-foreground md:min-h-0"
								>
									Preguntas frecuentes
								</Link>
							</li>
						</ul>
					</div>

					<div>
						<p className="font-mono text-xs uppercase tracking-widest text-ink-3">
							Cuenta
						</p>
						<ul className="mt-2 text-sm text-ink-2 md:mt-3 md:space-y-2">
							<li>
								<Link
									to="/login"
									search={{ redirect: workshop ? "/taller" : undefined }}
									className="inline-flex min-h-11 items-center hover:text-foreground md:min-h-0"
								>
									Ingresar
								</Link>
							</li>
							<li>
								<Link
									to="/registro"
									search={{ redirect: workshop ? "/onboarding" : undefined }}
									className="inline-flex min-h-11 items-center hover:text-foreground md:min-h-0"
								>
									Crear cuenta
								</Link>
							</li>
						</ul>
					</div>

					<div className="col-span-2 md:col-span-1">
						<p className="font-mono text-xs uppercase tracking-widest text-ink-3">
							Soporte y legal
						</p>
						<ul className="mt-2 grid grid-cols-2 gap-x-6 text-sm text-ink-2 md:mt-3 md:block md:space-y-2">
							{whatsappSupportHref && (
								<li>
									<a
										href={whatsappSupportHref}
										target="_blank"
										rel="noopener noreferrer"
										className="inline-flex min-h-11 items-center gap-1.5 break-all hover:text-foreground md:min-h-0"
									>
										<MessageCircle
											className="size-3.5 text-ink-3"
											aria-hidden="true"
										/>
										Escribir por WhatsApp
									</a>
								</li>
							)}
							<li>
								<a
									href={`mailto:${CONTACT_EMAIL}`}
									className="inline-flex min-h-11 items-center gap-1.5 break-all hover:text-foreground md:min-h-0"
								>
									<Mail className="size-3.5 text-ink-3" aria-hidden="true" />
									{CONTACT_EMAIL}
								</a>
							</li>
							<li>
								<Link
									to="/privacidad"
									className="inline-flex min-h-11 items-center hover:text-foreground md:min-h-0"
								>
									Política de privacidad
								</Link>
							</li>
							<li>
								<Link
									to="/terminos"
									className="inline-flex min-h-11 items-center hover:text-foreground md:min-h-0"
								>
									Términos del servicio
								</Link>
							</li>
						</ul>
					</div>
				</div>

				<div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t pt-6 font-mono text-xs text-ink-3">
					<p>Hecho en El Salvador · {new Date().getFullYear()} Kilora</p>
					<p>Precios en USD · Español</p>
				</div>
			</div>
		</footer>
	);
}
