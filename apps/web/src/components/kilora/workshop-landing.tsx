import { Link } from "@tanstack/react-router";
import {
	ArrowRight,
	Building2,
	Check,
	ClipboardList,
	Clock,
	Eye,
	Info,
	LayoutTemplate,
	Lightbulb,
	Lock,
	Mail,
	MessageCircle,
	Play,
	Plus,
	ShieldCheck,
	Sparkles,
} from "lucide-react";
import { RadioGroup } from "radix-ui";
import { type ReactNode, useRef, useState } from "react";
import { buttonVariants } from "@/components/ui/button-variants";

import { contactHref, HAS_CONTACT_WHATSAPP, WORKSHOP_FAQS } from "@/lib/site";
import { cn } from "@/lib/utils";
import { usePreviewSwapMotion } from "./use-landing-motion";

type WorkshopTab = "orden" | "seguimiento" | "cotizacion";

const TAB_ORDER: WorkshopTab[] = ["orden", "seguimiento", "cotizacion"];

const TABS: Record<
	WorkshopTab,
	{
		label: string;
		tag: string;
		tagShort: string;
		status: string;
		statusTone: "warn" | "seal";
		caption: string;
	}
> = {
	orden: {
		label: "Orden",
		tag: "Orden #148 · Sucursal Santa Tecla",
		tagShort: "Orden #148",
		status: "En reparación",
		statusTone: "warn",
		caption:
			"Al marcar la orden como lista, el servicio se publica en el historial del vehículo.",
	},
	seguimiento: {
		label: "Seguimiento",
		tag: "Enlace del cliente · Sin cuenta",
		tagShort: "Enlace · Sin cuenta",
		status: "En reparación",
		statusTone: "warn",
		caption:
			"Tu cliente consulta el avance por WhatsApp sin crear cuenta; desactivas el enlace cuando quieras.",
	},
	cotizacion: {
		label: "Cotización",
		tag: "Cotización COT-042 · Plantilla 5,000 km",
		tagShort: "COT-042 · Plantilla",
		status: "Enviada",
		statusTone: "seal",
		caption:
			"Si el cliente acepta la cotización, la conviertes en orden de trabajo con un clic.",
	},
};

const SECTION_LABEL =
	"font-mono text-xs uppercase tracking-[0.12em] text-ink-3";
const SECTION_FRAME = "frame px-5 py-16 max-[361px]:px-4 md:px-8 md:py-24";

export function WorkshopHero({ demoEnabled }: { demoEnabled: boolean }) {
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
			<div className="frame relative grid grid-cols-1 gap-4 px-5 pt-4 pb-10 max-[361px]:px-4 max-[361px]:pt-3 md:gap-10 md:px-8 md:pt-10 md:pb-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,560px)] lg:items-start lg:gap-16 short-desktop:pt-4">
				<div className="min-w-0 lg:pt-6 short-desktop:pt-3">
					<h1
						id="hero-title"
						data-motion="hero-item"
						className="font-display text-[2.25rem] leading-[1.02] font-bold tracking-[-0.035em] text-balance max-[361px]:text-[2rem] md:text-[clamp(2.5rem,4.6vw,4rem)]"
					>
						Tu taller en orden.{" "}
						<span className="text-seal">Tus clientes, informados.</span>
					</h1>
					<p
						data-motion="hero-item"
						className="mt-3 max-w-[30em] text-base leading-[1.45] text-pretty text-ink-2 md:mt-6 md:text-[19px] md:leading-relaxed short-desktop:mt-5 short-desktop:text-lg"
					>
						Administra órdenes, cotizaciones y seguimiento por WhatsApp en un
						solo lugar, con costos internos privados.
					</p>
					<div
						data-motion="hero-item"
						className="mt-4 grid gap-1 md:mt-8 md:flex md:flex-wrap md:items-center md:gap-3 short-desktop:mt-6"
					>
						<Link
							to="/registro"
							search={{ redirect: "/onboarding" }}
							className={cn(buttonVariants({ size: "lg" }), "h-12 text-base")}
						>
							Empezar con mi taller
							<ArrowRight aria-hidden="true" />
						</Link>
						{demoEnabled && (
							<Link
								to="/login"
								search={{ redirect: "/taller" }}
								className={cn(
									buttonVariants({ size: "lg", variant: "outline" }),
									"h-11 border-0 bg-transparent text-base text-seal underline decoration-seal/35 underline-offset-4 shadow-none hover:bg-transparent dark:bg-transparent dark:hover:bg-transparent md:h-12 md:border md:bg-card md:text-foreground md:no-underline md:shadow-xs md:hover:bg-surface md:dark:bg-card md:dark:hover:bg-surface",
								)}
							>
								<Play className="size-4" aria-hidden="true" />
								Ver la demo
							</Link>
						)}
					</div>
					<ul
						data-motion="hero-item"
						className="mt-2 flex flex-wrap gap-x-3.5 gap-y-1 text-[13px] text-ink-3 md:mt-4 md:text-sm"
					>
						<li className="hidden items-center gap-1.5 md:inline-flex">
							<Check className="size-3.5 text-ok" aria-hidden="true" />
							Piloto gratis ($0 USD)
						</li>
						<li className="inline-flex items-center gap-1.5">
							<Check className="size-3.5 text-ok" aria-hidden="true" />
							Sin tarjeta
						</li>
						<li className="inline-flex items-center gap-1.5">
							<Check className="size-3.5 text-ok" aria-hidden="true" />
							Soporte en El Salvador
						</li>
					</ul>
				</div>
				<div data-motion="hero-card" data-nosnippet className="min-w-0">
					<WorkshopPreview />
				</div>
			</div>
		</section>
	);
}

function WorkshopPreview() {
	const [tab, setTab] = useState<WorkshopTab>("orden");
	const cardRef = useRef<HTMLElement>(null);
	usePreviewSwapMotion(cardRef, tab);

	const active = TABS[tab];

	return (
		<figure
			ref={cardRef}
			aria-label="Vista previa interactiva de Kilora para talleres"
			className="rounded-lg border bg-card shadow-[0_1px_0_rgba(17,24,39,0.04),0_24px_48px_-24px_rgba(17,24,39,0.18)] dark:shadow-[0_1px_0_rgba(255,255,255,0.04),0_24px_48px_-24px_rgba(0,0,0,0.6)]"
		>
			<div className="flex items-start justify-between gap-3 border-b px-4 py-3 max-[361px]:py-2.5 md:px-5 md:py-4 short-desktop:py-3">
				<div className="min-w-0">
					<p className="font-mono text-xs whitespace-nowrap uppercase tracking-[0.08em] text-ink-3 max-[340px]:tracking-[0.03em]">
						<span className="md:hidden">{active.tagShort}</span>
						<span className="hidden md:inline">{active.tag}</span>
					</p>
					<p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 font-display text-[17px] font-bold">
						Toyota Corolla 2018
						<span className="rounded border px-1.5 py-px font-mono text-xs font-medium whitespace-nowrap text-ink-2">
							P 841 290
						</span>
					</p>
				</div>
				<span
					data-motion="swap-badge"
					className={cn(
						"shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap",
						active.statusTone === "warn"
							? "bg-warn-soft text-warn"
							: "bg-seal-soft text-seal",
					)}
				>
					{active.status}
				</span>
			</div>

			<div className="flex items-center gap-3 border-b bg-[#f7f9fb] px-4 py-1 max-[361px]:py-0.5 dark:bg-surface/50 md:px-5 md:py-1.5 short-desktop:py-1">
				<span className="hidden font-mono text-xs uppercase tracking-[0.12em] text-ink-3 md:inline">
					Vista
				</span>
				<RadioGroup.Root
					value={tab}
					onValueChange={(value) => setTab(value as WorkshopTab)}
					aria-label="Elegir vista previa del taller"
					orientation="horizontal"
					loop
					className="flex w-full rounded-lg border bg-surface p-[3px] md:inline-flex md:w-auto"
				>
					{TAB_ORDER.map((key) => (
						<RadioGroup.Item
							key={key}
							value={key}
							className="min-h-11 flex-1 rounded-md px-1.5 text-[13px] font-medium text-ink-3 transition-colors duration-150 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=checked]:bg-card data-[state=checked]:text-foreground data-[state=checked]:shadow-sm max-[361px]:text-[12.5px] md:min-h-[38px] md:flex-none md:px-3.5"
						>
							{TABS[key].label}
						</RadioGroup.Item>
					))}
				</RadioGroup.Root>
			</div>

			<div className="grid p-4 md:p-5" aria-live="polite">
				<div
					aria-hidden={tab !== "orden"}
					className={cn(
						"col-start-1 row-start-1 space-y-3.5",
						tab !== "orden" && "pointer-events-none invisible select-none",
					)}
				>
					<ol
						data-motion={tab === "orden" ? "swap-item" : undefined}
						className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4"
						aria-label="Estados de la orden"
					>
						{["Recibido", "Diagnóstico", "En reparación", "Listo"].map(
							(status) => (
								<li
									key={status}
									className={cn(
										"rounded-md border px-2 py-2 text-center",
										status === "En reparación"
											? "border-seal bg-seal-soft font-semibold text-seal"
											: "text-ink-3",
									)}
								>
									{status}
								</li>
							),
						)}
					</ol>
					<ul
						data-motion={tab === "orden" ? "swap-item" : undefined}
						className="divide-y rounded-md border px-3.5 text-[13.5px] md:text-sm"
					>
						{[
							["Aceite sintético 5W-30 + filtro", "$48.00"],
							["Pastillas delanteras · Brembo", "$65.00"],
							["Mano de obra frenos y revisión", "$25.00"],
						].map(([job, price]) => (
							<li
								key={job}
								className="flex items-start justify-between gap-3 py-2.5"
							>
								<span className="flex min-w-0 items-start gap-2">
									<Check
										className="mt-0.5 size-4 shrink-0 text-seal"
										aria-hidden="true"
									/>
									<span className="min-w-0">{job}</span>
								</span>
								<span className="shrink-0 font-mono text-xs text-ink-2 tabular-nums">
									{price}
								</span>
							</li>
						))}
					</ul>
					<div
						data-motion={tab === "orden" ? "swap-item" : undefined}
						className="flex items-start gap-2.5 rounded-md bg-muted p-3 text-xs"
					>
						<Lock
							className="mt-0.5 size-3.5 shrink-0 text-ink-3"
							aria-hidden="true"
						/>
						<p className="leading-relaxed text-ink-2">
							<strong className="font-semibold text-foreground">
								Privado para tu equipo:
							</strong>{" "}
							costos internos y notas del mecánico nunca salen del taller.
						</p>
					</div>
				</div>

				<div
					aria-hidden={tab !== "seguimiento"}
					className={cn(
						"col-start-1 row-start-1 space-y-3.5",
						tab !== "seguimiento" &&
							"pointer-events-none invisible select-none",
					)}
				>
					<div
						data-motion={tab === "seguimiento" ? "swap-item" : undefined}
						className="rounded-md border bg-background/60 p-3.5"
					>
						<div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-3">
							<span className="font-mono uppercase tracking-wider">
								Mensaje del taller
							</span>
							<span className="inline-flex items-center gap-1 text-seal">
								<Clock className="size-3.5" aria-hidden="true" />
								Hoy, 4:30 p. m.
							</span>
						</div>
						<p className="mt-2 text-sm leading-relaxed">
							«Ya instalamos las pastillas delanteras y terminamos el cambio de
							aceite. Estamos en la prueba final para entregar hoy por la
							tarde.»
						</p>
					</div>
					<div
						data-motion={tab === "seguimiento" ? "swap-item" : undefined}
						className="grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2"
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
						data-motion={tab === "seguimiento" ? "swap-item" : undefined}
						className="flex items-start gap-2 text-xs text-ink-3"
					>
						<MessageCircle
							className="mt-0.5 size-3.5 shrink-0 text-seal"
							aria-hidden="true"
						/>
						<span>
							Se comparte por WhatsApp y evita llamadas repetidas de «¿ya está
							mi carro?».
						</span>
					</p>
				</div>

				<div
					aria-hidden={tab !== "cotizacion"}
					className={cn(
						"col-start-1 row-start-1 space-y-3.5",
						tab !== "cotizacion" && "pointer-events-none invisible select-none",
					)}
				>
					<div
						data-motion={tab === "cotizacion" ? "swap-item" : undefined}
						className="flex flex-wrap items-center justify-between gap-2 rounded-md border bg-seal-soft/60 px-3.5 py-2.5 text-xs text-seal"
					>
						<span className="inline-flex items-center gap-1.5 font-medium">
							<LayoutTemplate
								className="size-3.5 shrink-0"
								aria-hidden="true"
							/>
							Plantilla «Servicio 5,000 km»
						</span>
						<span className="font-mono">Válida 15 días</span>
					</div>
					<ul
						data-motion={tab === "cotizacion" ? "swap-item" : undefined}
						className="divide-y rounded-md border px-3.5 text-[13.5px] md:text-sm"
					>
						{[
							["Aceite 5W-30 sintético (4 qt)", "$36.00"],
							["Filtro de aceite original", "$12.00"],
							["Mano de obra + revisión de 20 puntos", "$20.00"],
						].map(([item, price]) => (
							<li
								key={item}
								className="flex items-start justify-between gap-3 py-2.5"
							>
								<span className="min-w-0">{item}</span>
								<span className="shrink-0 font-mono text-xs tabular-nums">
									{price}
								</span>
							</li>
						))}
					</ul>
					<div
						data-motion={tab === "cotizacion" ? "swap-item" : undefined}
						className="flex items-center justify-between gap-3 rounded-md bg-secondary/60 px-3.5 py-2.5"
					>
						<span className="text-xs font-medium text-ink-2">
							Total estimado · WhatsApp o impresión
						</span>
						<span className="shrink-0 font-display text-lg font-bold tabular-nums">
							$68.00
						</span>
					</div>
				</div>
			</div>

			<figcaption
				data-motion="swap-badge"
				aria-live="polite"
				className="flex items-start gap-2 rounded-b-lg border-t bg-[#f7f9fb] px-4 py-3 text-[13px] text-ink-2 dark:bg-surface/50 md:px-5"
			>
				<Eye className="mt-0.5 size-4 shrink-0 text-seal" aria-hidden="true" />
				<span className="grid flex-1">
					{TAB_ORDER.map((key) => (
						<span
							key={key}
							aria-hidden={key !== tab}
							className={cn(
								"col-start-1 row-start-1",
								key !== tab && "pointer-events-none invisible select-none",
							)}
						>
							{TABS[key].caption}
						</span>
					))}
				</span>
			</figcaption>
		</figure>
	);
}

function WorkshopSectionHead({
	id,
	titleId,
	label,
	title,
	children,
}: {
	id: string;
	titleId: string;
	label: string;
	title: string;
	children?: ReactNode;
}) {
	return (
		<div id={id} className="max-w-[720px] scroll-mt-[72px]">
			<p data-motion="section-head-item" className={SECTION_LABEL}>
				{label}
			</p>
			<h2
				id={titleId}
				data-motion="section-head-item"
				className="mt-3 font-display text-[clamp(1.875rem,3.2vw,2.75rem)] leading-[1.08] font-bold tracking-[-0.025em] text-balance max-[361px]:text-[1.625rem]"
			>
				{title}
			</h2>
			{children && (
				<p
					data-motion="section-head-item"
					className="mt-4 text-[16.5px] leading-relaxed text-pretty text-ink-2 md:text-lg"
				>
					{children}
				</p>
			)}
		</div>
	);
}

const FLOW_STEPS = [
	{
		title: "Recibe el carro y abre la orden",
		body: "Registra cliente, placa y kilometraje sin esperar a que el propietario tenga cuenta.",
	},
	{
		title: "Cotiza desde plantillas o con IA",
		body: "Reutiliza trabajos frecuentes, ajusta precios y marcas, y envía el enlace por WhatsApp.",
		active: true,
	},
	{
		title: "Comparte el avance en vivo",
		body: "Actualiza el estado y la entrega estimada para reducir llamadas de «¿ya está mi carro?».",
	},
	{
		title: "Entrega y deja recomendaciones",
		body: "Marca como lista para publicar el historial y anota próximos mantenimientos para traerlo de vuelta.",
	},
];

const QUOTE_LINES = [
	{ label: "Aceite 5W-30 sintético (4 qt)", amount: "$36.00" },
	{ label: "Filtro de aceite original", amount: "$12.00" },
	{ label: "Mano de obra + revisión", amount: "$20.00" },
];

export function WorkshopFlow() {
	return (
		<section aria-labelledby="como-funciona-title" className="border-b">
			<div className={SECTION_FRAME}>
				<WorkshopSectionHead
					id="como-funciona"
					titleId="como-funciona-title"
					label="Cómo funciona"
					title="De la cotización al historial, sin papeles sueltos."
				/>
				<div className="mt-8 grid grid-cols-1 gap-6 md:mt-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
					<ol className="border-t">
						{FLOW_STEPS.map((step, index) => (
							<li
								key={step.title}
								data-motion="stagger-item"
								className="grid grid-cols-[40px_minmax(0,1fr)] border-b py-3.5 md:py-5"
							>
								<span
									className={cn(
										"pt-0.5 font-mono text-[13px]",
										step.active ? "font-semibold text-seal" : "text-ink-3",
									)}
								>
									0{index + 1}
								</span>
								<div>
									<h3 className="text-[17px] font-semibold">{step.title}</h3>
									<p className="mt-1 hidden text-[15px] text-ink-2 md:block">
										{step.body}
									</p>
								</div>
							</li>
						))}
					</ol>
					<div data-motion="rise" className="order-first min-w-0 lg:order-none">
						<WorkflowExample />
						<p className="mt-3.5 text-sm text-ink-3">
							Funciona desde el navegador en recepción o teléfono. Montos en USD
							y placas de El Salvador sin configurar nada.
						</p>
					</div>
				</div>
			</div>
		</section>
	);
}

function WorkflowExample() {
	return (
		<div
			role="img"
			aria-label="Ejemplo: una cotización enviada por WhatsApp convertida en orden de trabajo con seguimiento en vivo"
			className="grid grid-cols-1 overflow-hidden rounded-lg border bg-card shadow-[0_1px_0_rgba(17,24,39,0.04),0_24px_48px_-24px_rgba(17,24,39,0.18)] dark:shadow-[0_1px_0_rgba(255,255,255,0.04),0_24px_48px_-24px_rgba(0,0,0,0.6)] md:grid-cols-[minmax(0,250px)_minmax(0,1fr)]"
		>
			<div className="flex flex-col justify-between gap-4 border-b bg-[#f7f9fb] p-4 dark:bg-surface/50 md:border-r md:border-b-0 md:p-5">
				<div>
					<div className="flex items-center justify-between gap-2">
						<span className="font-mono text-[11px] uppercase tracking-wider text-ink-3">
							Cotización COT-042
						</span>
						<span className="rounded-full bg-ok-soft px-2 py-0.5 text-[11px] font-semibold text-ok">
							Aceptada
						</span>
					</div>
					<p className="mt-2 text-sm font-semibold">Servicio 5,000 km</p>
					<ul className="mt-3 divide-y border-t text-xs">
						{QUOTE_LINES.map((item) => (
							<li
								key={item.label}
								className="flex items-start justify-between gap-2 py-2 text-ink-2"
							>
								<span className="min-w-0">{item.label}</span>
								<span className="shrink-0 font-mono tabular-nums">
									{item.amount}
								</span>
							</li>
						))}
					</ul>
				</div>
				<div className="flex items-center justify-between border-t pt-3">
					<span className="text-xs text-ink-3">Total USD</span>
					<span className="font-display text-base font-bold tabular-nums">
						$68.00
					</span>
				</div>
			</div>

			<div className="min-w-0 p-4 md:p-5">
				<div className="flex flex-wrap items-center justify-between gap-2">
					<p className="inline-flex items-center gap-1.5 text-base font-semibold">
						<ClipboardList
							className="size-4 shrink-0 text-seal"
							aria-hidden="true"
						/>
						Orden #148 abierta
					</p>
					<span className="rounded-full bg-accent px-2.5 py-0.5 text-xs text-accent-foreground">
						Desde cotización
					</span>
				</div>
				<div className="mt-4 space-y-3">
					<div className="rounded-md border p-3">
						<div className="flex items-center justify-between gap-2 text-xs text-ink-3">
							<span className="font-mono uppercase tracking-wider">
								Hoja del mecánico
							</span>
							<span className="text-ink-2">Sucursal Santa Tecla</span>
						</div>
						<p className="mt-1.5 text-sm font-medium">
							Toyota Corolla 2018 · 84 210 km
						</p>
						<p className="mt-1 text-xs text-ink-2">
							Revisar desgaste de pastillas delanteras y nivel de líquido de
							frenos.
						</p>
					</div>
					<div className="rounded-md border border-dashed p-3 text-xs">
						<p className="flex items-center gap-1.5 font-medium text-seal">
							<MessageCircle className="size-3.5 shrink-0" aria-hidden="true" />
							Enlace de seguimiento listo para WhatsApp
						</p>
						<p className="mt-1 text-ink-2">
							El cliente ve estado y entrega estimada. Cotizado vs. cobrado y
							costos internos quedan solo para tu equipo.
						</p>
					</div>
				</div>
				<div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3.5 text-xs text-ink-3">
					<span>Próxima recomendación: 89 200 km</span>
					<span className="inline-flex items-center gap-1 font-medium text-seal">
						<ShieldCheck className="size-3.5" aria-hidden="true" />
						Sello verificado
					</span>
				</div>
			</div>
		</div>
	);
}

const PRIVACY_ROWS: { label: string; values: [boolean, boolean, boolean] }[] = [
	{ label: "Trabajos, piezas y fechas", values: [true, true, true] },
	{ label: "Kilometraje", values: [true, true, true] },
	{ label: "Nombre de tu taller", values: [true, true, false] },
	{ label: "Marca de repuestos y fotos", values: [true, true, false] },
	{ label: "Total cobrado y cotización", values: [true, true, false] },
	{ label: "Costos internos y notas privadas", values: [true, false, false] },
];

const PRIVACY_AUDIENCES = ["taller", "cliente", "otro"] as const;
const TEAM_COLUMN = "max-[340px]:hidden";

const WORKSHOP_EXTRAS = [
	{
		icon: Lightbulb,
		title: "Recomendaciones que traen visitas",
		body: "Anota mantenimientos futuros por fecha o km y mira en tu tablero a quién contactar.",
	},
	{
		icon: Building2,
		title: "Sucursales, roles y bitácora",
		body: "Permisos para administración, recepción y mecánica, con autor y hora en cada cambio.",
	},
	{
		icon: Sparkles,
		title: "Hoja de piso y asistente IA",
		body: "Imprime la hoja del mecánico, compara cotizado vs. cobrado y redacta cotizaciones rápido.",
	},
];

export function WorkshopPrivacy() {
	return (
		<section aria-labelledby="privacidad-title" className="border-b">
			<div className={SECTION_FRAME}>
				<WorkshopSectionHead
					id="privacidad"
					titleId="privacidad-title"
					label="Privacidad y control"
					title="Tus precios y notas se quedan en tu taller."
				>
					Publica el historial para el cliente sin exponer tu operación. Otro
					taller vinculado solo ve el contexto técnico del carro.
				</WorkshopSectionHead>
				<div className="mt-10 max-w-[880px] md:mt-14">
					<table
						data-motion="table-rows"
						className="w-full border-separate border-spacing-0 overflow-hidden rounded-lg border bg-card text-[15px] max-md:table-fixed max-md:text-sm max-[361px]:text-[13px]!"
					>
						<caption className="sr-only">
							Qué ve cada persona en un registro de servicio
						</caption>
						<thead>
							<tr className="bg-[#f7f9fb] align-bottom dark:bg-surface/50">
								<th
									scope="col"
									className="w-[38%] border-b px-5 py-3.5 text-left max-md:w-[36%] max-md:px-2 max-[361px]:px-1.5! max-[340px]:w-[42%]!"
								>
									<span className={SECTION_LABEL}>Dato</span>
								</th>
								<PrivacyHead className={`max-md:w-[20%] ${TEAM_COLUMN}`}>
									Tu taller
								</PrivacyHead>
								<PrivacyHead className="max-md:w-[22%] max-[340px]:w-[29%]!">
									Cliente
								</PrivacyHead>
								<PrivacyHead className="max-md:w-[22%] max-[340px]:w-[29%]!">
									Otro taller
								</PrivacyHead>
							</tr>
						</thead>
						<tbody>
							{PRIVACY_ROWS.map((row, rowIndex) => {
								const last = rowIndex === PRIVACY_ROWS.length - 1;
								const cell = `px-5 py-3.5 text-left max-md:px-2 max-[361px]:px-1.5! max-md:py-3 ${last ? "" : "border-b"}`;
								return (
									<tr key={row.label}>
										<th
											scope="row"
											className={`${cell} font-medium text-ink-2`}
										>
											{row.label}
										</th>
										{PRIVACY_AUDIENCES.map((audience, colIndex) => {
											const visible = row.values[colIndex];
											return (
												<td
													key={audience}
													className={`${cell} ${colIndex === 0 ? TEAM_COLUMN : ""}`}
												>
													{visible ? (
														<span className="inline-flex items-center">
															<Check
																className="size-[18px] text-ok"
																aria-hidden="true"
															/>
															<span className="sr-only">Visible</span>
														</span>
													) : (
														<HiddenPill iconOnlyOnPhone />
													)}
												</td>
											);
										})}
									</tr>
								);
							})}
						</tbody>
					</table>
					<p className="mt-4 text-sm text-ink-3">
						Los costos internos y las notas del mecánico nunca salen hacia el
						propietario ni hacia otros talleres.
					</p>
				</div>
				<p className={`${SECTION_LABEL} mt-16 md:mt-[72px]`}>Y además</p>
				<ul className="mt-5 grid grid-cols-1 border-t md:grid-cols-3">
					{WORKSHOP_EXTRAS.map((extra, index) => (
						<li
							key={extra.title}
							data-motion="stagger-item"
							className={`py-5 md:pt-6 md:pb-0 ${index > 0 ? "max-md:border-t md:border-l md:pl-7" : ""} md:pr-7`}
						>
							<extra.icon
								className="size-[22px] text-seal"
								aria-hidden="true"
							/>
							<h3 className="mt-3 text-[17px] font-semibold">{extra.title}</h3>
							<p className="mt-1 text-[15px] text-ink-2">{extra.body}</p>
						</li>
					))}
				</ul>
			</div>
		</section>
	);
}

function PrivacyHead({
	children,
	className,
}: {
	children: ReactNode;
	className: string;
}) {
	return (
		<th
			scope="col"
			className={`border-b px-5 py-3.5 text-left text-[15px] font-semibold max-md:px-2 max-[361px]:px-1.5! max-md:text-xs ${className}`}
		>
			{children}
		</th>
	);
}

function HiddenPill({ iconOnlyOnPhone }: { iconOnlyOnPhone?: boolean }) {
	return (
		<span className="inline-flex h-[18px] items-center gap-1 rounded-full border border-dashed border-input px-2 align-middle text-xs leading-none text-ink-3 max-md:px-1.5">
			<Lock className="size-3" aria-hidden="true" />
			<span className={iconOnlyOnPhone ? "max-md:sr-only" : undefined}>
				Oculto
			</span>
		</span>
	);
}

const PILOT_ITEMS = [
	"Clientes, vehículos y órdenes ilimitadas",
	"Cotizaciones por WhatsApp, plantillas y hoja imprimible",
	"Seguimiento en vivo sin registro para tus clientes",
	"Recomendaciones de mantenimiento, sello verificado e IA",
];

const GUIDED_ITEMS = [
	"Todo lo incluido en Taller independiente",
	"Múltiples sucursales y permisos por rol",
	"Bitácora de auditoría completa por miembro",
	"Carga inicial de plantillas y acompañamiento local",
];

export function WorkshopPricing() {
	const salesHref = contactHref(
		"Consulta comercial · Kilora para talleres",
		"Hola, quiero consultar sobre Kilora para mi taller (sucursales, acompañamiento y planes).",
	);

	return (
		<section aria-labelledby="precios-title" className="border-b">
			<div className={SECTION_FRAME}>
				<WorkshopSectionHead
					id="precios"
					titleId="precios-title"
					label="Planes"
					title="Empieza gratis en el piloto. Crece a tu ritmo."
				/>
				<div className="mt-10 grid grid-cols-1 gap-6 md:mt-12 lg:grid-cols-2">
					<div
						data-motion="stagger-item"
						className="flex flex-col rounded-lg border-2 border-seal bg-card p-6 md:p-8"
					>
						<div className="flex flex-wrap items-center justify-between gap-2">
							<p className={`${SECTION_LABEL} text-seal`}>
								Taller independiente · Piloto
							</p>
							<span className="rounded-full bg-ok-soft px-2.5 py-0.5 text-xs font-semibold text-ok">
								Gratis en piloto
							</span>
						</div>
						<p className="mt-3 font-display text-5xl leading-none font-bold tracking-[-0.03em] tabular-nums">
							$0{" "}
							<span className="font-sans text-base font-normal tracking-normal text-ink-3">
								USD / mes
							</span>
						</p>
						<ul className="mt-6 mb-7 flex-1 grid gap-2.5 text-[15px] text-ink-2">
							{PILOT_ITEMS.map((item) => (
								<li key={item} className="flex gap-2.5">
									<Check
										className="mt-0.5 size-[18px] shrink-0 text-ok"
										aria-hidden="true"
									/>
									{item}
								</li>
							))}
						</ul>
						<Link
							to="/registro"
							search={{ redirect: "/onboarding" }}
							className={cn(
								buttonVariants({ size: "lg" }),
								"h-12 self-start text-base",
							)}
						>
							Empezar gratis con mi taller
							<ArrowRight aria-hidden="true" />
						</Link>
					</div>

					<div
						data-motion="stagger-item"
						className="flex flex-col rounded-lg border bg-card p-6 md:p-8"
					>
						<div className="flex flex-wrap items-center justify-between gap-2">
							<p className={SECTION_LABEL}>Multi-sucursal</p>
							<span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-ink-2">
								A medida
							</span>
						</div>
						<p className="mt-3 font-display text-3xl leading-tight font-bold tracking-[-0.025em]">
							Implementación guiada
						</p>
						<p className="mt-1 font-mono text-xs text-ink-3">
							Cotización según sucursales y tamaño del equipo
						</p>
						<ul className="mt-6 mb-7 flex-1 grid gap-2.5 text-[15px] text-ink-2">
							{GUIDED_ITEMS.map((item) => (
								<li key={item} className="flex gap-2.5">
									<Check
										className="mt-0.5 size-[18px] shrink-0 text-seal"
										aria-hidden="true"
									/>
									{item}
								</li>
							))}
						</ul>
						<a
							href={salesHref}
							target={HAS_CONTACT_WHATSAPP ? "_blank" : undefined}
							rel={HAS_CONTACT_WHATSAPP ? "noopener noreferrer" : undefined}
							className={cn(
								buttonVariants({ size: "lg", variant: "outline" }),
								"h-12 self-start text-base",
							)}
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

				<div
					data-motion="rise"
					className="mt-6 rounded-lg border border-transparent bg-seal-soft p-6 dark:border-border md:p-8"
				>
					<h3 className="text-lg font-semibold text-accent-foreground">
						Lo que Kilora es, y lo que no
					</h3>
					<ul className="mt-4 grid gap-4 text-[15px] text-ink-2 md:grid-cols-3 md:gap-6">
						<HonestItem icon={Info}>
							Se enfoca en órdenes, cotizaciones, seguimiento e historial. No
							reemplaza tu facturación DTE ni tu inventario de bodega.
						</HonestItem>
						<HonestItem icon={ShieldCheck}>
							El sello verifica al taller, no cada reparación individual.
						</HonestItem>
						<HonestItem icon={Lock}>
							Tus clientes, costos internos y notas son de tu taller, sin
							contratos forzosos ni permanencia.
						</HonestItem>
					</ul>
				</div>
			</div>
		</section>
	);
}

function HonestItem({
	icon: Icon,
	children,
}: {
	icon: typeof Info;
	children: ReactNode;
}) {
	return (
		<li className="grid grid-cols-[22px_minmax(0,1fr)] gap-2.5">
			<Icon className="mt-0.5 size-[18px] text-seal" aria-hidden="true" />
			<span>{children}</span>
		</li>
	);
}

export function WorkshopFaq() {
	return (
		<section aria-labelledby="preguntas-title" className="border-b">
			<div className={SECTION_FRAME}>
				<WorkshopSectionHead
					id="preguntas"
					titleId="preguntas-title"
					label="Preguntas"
					title="Lo que nos preguntan."
				/>
				<div className="mt-8 max-w-[880px] border-t md:mt-10">
					{WORKSHOP_FAQS.map((faq, index) => (
						<details
							key={faq.q}
							open={index === 0}
							data-motion="stagger-item"
							className="group border-b"
						>
							<summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-3 text-[17px] font-medium [&::-webkit-details-marker]:hidden">
								<h3>{faq.q}</h3>
								<Plus
									className="size-[18px] shrink-0 text-ink-3 transition-transform duration-200 group-open:rotate-45"
									aria-hidden="true"
								/>
							</summary>
							<p className="max-w-[64ch] pr-10 pb-5 text-[15px] text-ink-2">
								{faq.a}
							</p>
						</details>
					))}
				</div>
			</div>
		</section>
	);
}

export function WorkshopClosing({ demoEnabled }: { demoEnabled: boolean }) {
	return (
		<section
			aria-labelledby="cierre-title"
			data-header-tone="dark"
			className="bg-[#111827] text-[#eef1f4] dark:border-b dark:border-border dark:bg-[#131a24]"
		>
			<div className="frame px-5 max-[361px]:px-4 md:px-8 xl:border-white/10">
				<div
					data-motion="rise"
					className="grid grid-cols-1 gap-8 py-16 md:py-[88px] lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end"
				>
					<div>
						<h2
							id="cierre-title"
							className="max-w-[16em] font-display text-[clamp(1.875rem,3.4vw,2.875rem)] leading-[1.06] font-bold tracking-[-0.025em] text-balance max-[361px]:text-[1.625rem]"
						>
							Organiza tu taller desde la próxima orden.
						</h2>
						<p className="mt-3.5 text-[17px] text-[#c7d0da]">
							Piloto gratis ($0 USD), sin tarjeta y con soporte en El Salvador.
						</p>
					</div>
					<div className="grid gap-1 md:flex md:flex-wrap md:gap-3">
						<Link
							to="/registro"
							search={{ redirect: "/onboarding" }}
							className={cn(
								buttonVariants({ size: "lg" }),
								"h-12 bg-white text-base text-[#1e4f8f] hover:bg-[#e3ebf6] dark:bg-primary dark:text-primary-foreground dark:hover:bg-primary/90",
							)}
						>
							Empezar con mi taller
						</Link>
						{demoEnabled && (
							<Link
								to="/login"
								search={{ redirect: "/taller" }}
								className={cn(
									buttonVariants({ size: "lg", variant: "outline" }),
									"h-11 border-0 bg-transparent text-base text-[#eef1f4] underline decoration-white/30 underline-offset-4 shadow-none hover:bg-white/5 hover:text-white dark:bg-transparent dark:hover:bg-white/5 md:h-12 md:border md:border-white/25 md:no-underline md:dark:border-white/25",
								)}
							>
								Ver la demo
							</Link>
						)}
					</div>
					<p className="border-t border-white/10 pt-6 text-[15px] text-[#c7d0da] lg:col-span-2">
						¿Buscas guardar el historial de tu propio carro?{" "}
						<Link
							to="/"
							className="inline-flex min-h-11 items-center gap-1.5 font-medium text-[#eef1f4] underline decoration-white/30 underline-offset-4"
						>
							Kilora para propietarios
							<ArrowRight className="size-4" aria-hidden="true" />
						</Link>
					</p>
				</div>
			</div>
		</section>
	);
}
