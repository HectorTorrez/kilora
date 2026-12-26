import { Link } from "@tanstack/react-router";
import { ArrowRight, Check, Eye, Lock, Mail } from "lucide-react";
import { RadioGroup } from "radix-ui";
import { type CSSProperties, type ReactNode, useRef, useState } from "react";
import { buttonVariants } from "@/components/ui/button-variants";
import { contactHref, HAS_CONTACT_WHATSAPP, WORKSHOP_FAQS } from "@/lib/site";
import { cn } from "@/lib/utils";
import {
	LANDING_SECTION_FRAME,
	LandingClosing,
	LandingExtras,
	LandingFaq,
	LandingHiddenPill,
	LandingPlanItems,
	LandingSectionHead,
} from "./landing-sections";
import { useInView, usePreviewSwapMotion } from "./use-landing-motion";
import { WhatsappIcon } from "./whatsapp-icon";

type WorkshopTab = "orden" | "seguimiento" | "cotizacion";

const TAB_ORDER: WorkshopTab[] = ["orden", "seguimiento", "cotizacion"];

const TABS: Record<
	WorkshopTab,
	{ label: string; status: string; caption: string }
> = {
	orden: {
		label: "Orden",
		status: "En reparación",
		caption:
			"Al marcar la orden como lista, el servicio se publica en el historial del vehículo.",
	},
	seguimiento: {
		label: "Seguimiento",
		status: "En reparación",
		caption:
			"Tu cliente abre el enlace desde WhatsApp sin crear cuenta. Lo desactivas cuando quieras.",
	},
	cotizacion: {
		label: "Cotización",
		status: "Enviada",
		caption:
			"Si el cliente acepta la cotización, la conviertes en orden de trabajo.",
	},
};

const SECTION_FRAME = LANDING_SECTION_FRAME;

export function WorkshopHero({ demoEnabled }: { demoEnabled: boolean }) {
	return (
		<section id="inicio" aria-labelledby="hero-title" className="border-b">
			<div className="frame grid grid-cols-1 gap-4 px-5 pt-4 pb-10 max-[361px]:px-4 max-[361px]:pt-3 md:gap-10 md:px-8 md:pt-10 md:pb-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,560px)] lg:items-start lg:gap-16 short-desktop:pt-4">
				<div className="min-w-0 lg:pt-6 short-desktop:pt-3">
					<h1
						id="hero-title"
						className="font-display text-[2.25rem] leading-[1.02] font-bold tracking-[-0.035em] text-balance max-[361px]:text-[2rem] md:text-[clamp(2.5rem,4.6vw,4rem)]"
					>
						<span className="kl-mask-line">
							<span className="kl-mask-inner">
								Órdenes, cotizaciones y seguimiento para tu taller
							</span>
						</span>
					</h1>
					<p className="kl-fade mt-3 max-w-[30em] text-base leading-[1.45] text-pretty text-ink-2 [animation-delay:120ms] md:mt-6 md:text-[19px] md:leading-relaxed short-desktop:mt-5 short-desktop:text-lg">
						Lleva el trabajo de tu taller en un solo lugar y comparte el avance
						con tus clientes por WhatsApp.
					</p>
					<div className="kl-rise mt-4 grid gap-1 [animation-delay:160ms] md:mt-8 md:flex md:flex-wrap md:items-center md:gap-3 short-desktop:mt-6">
						<Link
							to="/registro"
							search={{ redirect: "/onboarding" }}
							className={cn(
								buttonVariants({ size: "lg" }),
								"pressable h-12 text-base active:scale-[0.98]",
							)}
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
									"pressable h-11 border-0 bg-transparent text-base text-seal underline decoration-seal/35 underline-offset-4 shadow-none hover:bg-transparent active:scale-[0.98] dark:bg-transparent dark:hover:bg-transparent md:h-12 md:border md:bg-card md:text-foreground md:no-underline md:shadow-xs md:hover:bg-surface md:dark:bg-card md:dark:hover:bg-surface",
								)}
							>
								Ver la demo
							</Link>
						)}
					</div>
					<ul className="kl-fade mt-2 flex flex-wrap gap-x-3.5 gap-y-1 text-[13px] text-ink-3 [animation-delay:220ms] md:mt-4 md:text-sm">
						<li className="inline-flex items-center gap-1.5">
							<Check className="size-3.5 text-ok" aria-hidden="true" />
							Gratis durante el piloto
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
				<div
					data-nosnippet
					className="kl-landing-rise min-w-0 [animation-delay:140ms]"
				>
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
			className="rounded-lg border bg-card"
		>
			<div className="flex items-start justify-between gap-3 border-b px-4 py-3 max-[361px]:py-2.5 md:px-5 md:py-4 short-desktop:py-3">
				<div className="min-w-0">
					<p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-display text-[17px] font-bold">
						Toyota Corolla 2018
						<span className="rounded border px-1.5 py-px font-mono text-xs font-medium whitespace-nowrap text-ink-2">
							P 841 290
						</span>
					</p>
				</div>
				<span
					data-motion="swap-badge"
					className={cn("shrink-0 text-sm whitespace-nowrap text-ink-2")}
				>
					{active.status}
				</span>
			</div>

			<div className="flex items-center gap-3 border-b bg-[#f7f9fb] px-4 py-1 max-[361px]:py-0.5 dark:bg-surface/50 md:px-5 md:py-1.5 short-desktop:py-1">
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
				<PreviewPanel visible={tab === "orden"}>
					<ol
						className="grid grid-cols-4 gap-2 text-xs"
						aria-label="Estados de la orden"
					>
						{ORDER_STAGES.map((stage) => (
							<li
								key={stage}
								className={cn(
									"border-t-2 pt-2",
									stage === "En reparación"
										? "border-seal text-foreground"
										: "text-ink-3",
								)}
							>
								{stage}
							</li>
						))}
					</ol>
					<PreviewLines lines={ORDER_LINES} />
					<p className="flex items-start gap-2 text-[13px] text-ink-2">
						<Lock
							className="mt-0.5 size-3.5 shrink-0 text-ink-3"
							aria-hidden="true"
						/>
						Solo tu equipo ve los costos internos y las notas del mecánico.
					</p>
				</PreviewPanel>

				<PreviewPanel visible={tab === "seguimiento"}>
					<p className="text-sm leading-relaxed">
						Ya instalamos las pastillas delanteras y terminamos el cambio de
						aceite. Estamos en la prueba final para entregar hoy por la tarde.
					</p>
					<dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
						<dt className="text-ink-3">Entrega estimada</dt>
						<dd className="tabular-nums">Hoy, 4:30 p. m.</dd>
						<dt className="text-ink-3">Taller</dt>
						<dd>Taller Mecánico Ruiz</dd>
					</dl>
				</PreviewPanel>

				<PreviewPanel visible={tab === "cotizacion"}>
					<dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
						<dt className="text-ink-3">Plantilla</dt>
						<dd>Servicio 5,000 km</dd>
						<dt className="text-ink-3">Validez</dt>
						<dd className="tabular-nums">15 días</dd>
					</dl>
					<PreviewLines lines={QUOTE_LINES} />
					<p className="flex items-baseline justify-between gap-3">
						<span className="text-sm">Total</span>
						<span className="font-display text-lg font-bold tabular-nums">
							$68.00
						</span>
					</p>
				</PreviewPanel>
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

type PriceLine = { label: string; amount: string };

const ORDER_STAGES = ["Recibido", "Diagnóstico", "En reparación", "Listo"];

const ORDER_LINES: PriceLine[] = [
	{ label: "Aceite sintético 5W-30 y filtro", amount: "$48.00" },
	{ label: "Pastillas delanteras Brembo", amount: "$65.00" },
	{ label: "Mano de obra de frenos y revisión", amount: "$25.00" },
];

const QUOTE_LINES: PriceLine[] = [
	{ label: "Aceite 5W-30 sintético (4 qt)", amount: "$36.00" },
	{ label: "Filtro de aceite original", amount: "$12.00" },
	{ label: "Mano de obra y revisión", amount: "$20.00" },
];

function PreviewPanel({
	visible,
	children,
}: {
	visible: boolean;
	children: ReactNode;
}) {
	return (
		<div
			aria-hidden={!visible}
			data-motion={visible ? "swap-item" : undefined}
			className={cn(
				"col-start-1 row-start-1 space-y-4",
				!visible && "pointer-events-none invisible select-none",
			)}
		>
			{children}
		</div>
	);
}

function PreviewLines({ lines }: { lines: PriceLine[] }) {
	return (
		<ul className="divide-y text-sm">
			{lines.map((line) => (
				<li
					key={line.label}
					className="flex items-start justify-between gap-3 py-2.5"
				>
					<span className="min-w-0">{line.label}</span>
					<span className="shrink-0 tabular-nums">{line.amount}</span>
				</li>
			))}
		</ul>
	);
}

const FLOW_STEPS = [
	{
		title: "Recibe el carro y abre la orden",
		body: "Registra cliente, placa y kilometraje. El propietario no necesita cuenta.",
	},
	{
		title: "Cotiza desde plantillas o con IA",
		body: "Reutiliza trabajos frecuentes, ajusta precios y marcas, y envía el enlace por WhatsApp.",
	},
	{
		title: "Comparte el avance",
		body: "Tu cliente ve el estado y la entrega estimada desde su teléfono.",
	},
	{
		title: "Entrega y deja recomendaciones",
		body: "El servicio pasa al historial del vehículo, junto con los próximos mantenimientos.",
	},
];

export function WorkshopFlow() {
	return (
		<section aria-labelledby="como-funciona-title" className="border-b">
			<div className={SECTION_FRAME}>
				<LandingSectionHead
					id="como-funciona"
					titleId="como-funciona-title"
					title="Cómo funciona"
				/>
				<div className="mt-8 grid grid-cols-1 gap-6 md:mt-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
					<ol className="border-t">
						{FLOW_STEPS.map((step) => (
							<li
								key={step.title}
								data-motion="stagger-item"
								className="border-b py-3.5 md:py-5"
							>
								<h3 className="text-[17px] font-semibold">{step.title}</h3>
								<p className="mt-1 text-[15px] text-ink-2">{step.body}</p>
							</li>
						))}
					</ol>
					<div data-motion="rise" className="order-first min-w-0 lg:order-none">
						<WorkflowExample />
					</div>
				</div>
			</div>
		</section>
	);
}

function WorkflowExample() {
	const [ref, active] = useInView<HTMLDivElement>(0.3);

	return (
		<div
			ref={ref}
			role="img"
			aria-label="Ejemplo: una cotización aceptada convertida en orden de trabajo"
			className="grid grid-cols-1 overflow-hidden rounded-lg border bg-card md:grid-cols-2"
		>
			<div className="border-b p-4 md:border-r md:border-b-0 md:p-5">
				<div className="flex items-baseline justify-between gap-2">
					<p className="font-semibold">
						Cotización <span className="font-mono">COT-042</span>
					</p>
					<span
						style={active ? { animationDelay: "460ms" } : undefined}
						className={cn("text-sm text-ok", active && "kl-pop")}
					>
						Aceptada
					</span>
				</div>
				<ul className="mt-3 text-sm">
					{QUOTE_LINES.map((line, index) => (
						<li
							key={line.label}
							data-active={active ? "true" : undefined}
							style={
								active
									? ({
											"--sweep-delay": `${220 + index * 140}ms`,
										} as CSSProperties)
									: undefined
							}
							className="kl-highlight -mx-1 flex items-start justify-between gap-2 px-1 py-2 text-ink-2"
						>
							<span className="min-w-0">{line.label}</span>
							<span className="shrink-0 tabular-nums">{line.amount}</span>
						</li>
					))}
				</ul>
				<p className="mt-2 flex items-baseline justify-between gap-2">
					<span className="text-sm">Total</span>
					<span className="font-display font-bold tabular-nums">$68.00</span>
				</p>
			</div>

			<div className={cn("min-w-0 p-4 md:p-5", active && "kl-rise")}>
				<p className="font-semibold">
					Orden <span className="font-mono">#148</span>
				</p>
				<dl className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
					<dt className="text-ink-3">Vehículo</dt>
					<dd>Toyota Corolla 2018</dd>
					<dt className="text-ink-3">Kilometraje</dt>
					<dd className="tabular-nums">84 210 km</dd>
					<dt className="text-ink-3">Sucursal</dt>
					<dd>Santa Tecla</dd>
					<dt className="text-ink-3">Trabajo</dt>
					<dd>Cambio de aceite y revisión de pastillas delanteras</dd>
				</dl>
				<span
					className={cn(buttonVariants({ variant: "outline" }), "mt-5 w-full")}
				>
					<WhatsappIcon className="size-4" />
					Enviar enlace de seguimiento
				</span>
			</div>
		</div>
	);
}

const PRIVACY_ROWS: { label: string; values: [boolean, boolean, boolean] }[] = [
	{ label: "Trabajos, repuestos y fechas", values: [true, true, true] },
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
		title: "Recomendaciones",
		body: "Anota mantenimientos futuros por fecha o km y ve a quién contactar.",
	},
	{
		title: "Sucursales y roles",
		body: "Permisos para administración, recepción y mecánica. Cada cambio queda con autor y hora.",
	},
	{
		title: "Hoja del mecánico y asistente",
		body: "Imprime la hoja de cada orden y redacta cotizaciones con IA.",
	},
];

export function WorkshopPrivacy() {
	return (
		<section aria-labelledby="privacidad-title" className="border-b">
			<div className={SECTION_FRAME}>
				<LandingSectionHead
					id="privacidad"
					titleId="privacidad-title"
					title="Qué ven tus clientes y otros talleres"
				/>
				<div className="mt-10 md:mt-14">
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
									<span className="text-sm font-normal text-ink-3">Dato</span>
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
									<tr
										key={row.label}
										className="transition-colors duration-150 hover:bg-surface/60"
									>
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
														<LandingHiddenPill iconOnlyOnPhone />
													)}
												</td>
											);
										})}
									</tr>
								);
							})}
						</tbody>
					</table>
				</div>
				<LandingExtras items={WORKSHOP_EXTRAS} />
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

const PILOT_ITEMS = [
	"Clientes, vehículos y órdenes ilimitadas",
	"Cotizaciones por WhatsApp, plantillas y hoja imprimible",
	"Seguimiento de la orden sin cuenta para tus clientes",
	"Recomendaciones de mantenimiento y asistente",
];

const GUIDED_ITEMS = [
	"Todo lo incluido en Taller independiente",
	"Varias sucursales y permisos por rol",
	"Actividad completa de cada miembro del equipo",
	"Carga inicial de plantillas y acompañamiento local",
];

export function WorkshopPricing() {
	const salesHref = contactHref(
		"Consulta sobre Kilora para talleres",
		"Hola, quiero consultar sobre Kilora para mi taller (sucursales, acompañamiento y planes).",
	);

	return (
		<section aria-labelledby="precios-title" className="border-b">
			<div className={SECTION_FRAME}>
				<LandingSectionHead
					id="precios"
					titleId="precios-title"
					title="Planes"
				/>
				<div className="mt-10 grid grid-cols-1 gap-6 md:mt-12 lg:grid-cols-2">
					<div
						data-motion="stagger-item"
						className="flex flex-col rounded-lg border bg-card p-6 md:p-8"
					>
						<h3 className="text-lg font-semibold">Taller independiente</h3>
						<p className="mt-3 font-display text-5xl leading-none font-bold tracking-[-0.03em] tabular-nums">
							$0{" "}
							<span className="font-sans text-base font-normal tracking-normal text-ink-3">
								al mes durante el piloto
							</span>
						</p>
						<div className="mt-6 mb-7 flex-1">
							<LandingPlanItems items={PILOT_ITEMS} />
						</div>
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
						<h3 className="text-lg font-semibold">Varias sucursales</h3>
						<p className="mt-3 text-[15px] text-ink-2">
							Precio según sucursales y tamaño del equipo, con acompañamiento.
						</p>
						<div className="mt-6 mb-7 flex-1">
							<LandingPlanItems items={GUIDED_ITEMS} />
						</div>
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
								<WhatsappIcon className="size-4" />
							) : (
								<Mail className="size-4" aria-hidden="true" />
							)}
							{HAS_CONTACT_WHATSAPP
								? "Escribir por WhatsApp"
								: "Escribir por correo"}
						</a>
					</div>
				</div>
			</div>
		</section>
	);
}

export function WorkshopFaq() {
	return <LandingFaq items={WORKSHOP_FAQS} />;
}

export function WorkshopClosing({ demoEnabled }: { demoEnabled: boolean }) {
	return (
		<LandingClosing
			title="Crea la cuenta de tu taller"
			subtitle="Gratis durante el piloto y sin tarjeta."
			primaryLabel="Empezar con mi taller"
			primaryRedirect="/onboarding"
			demoEnabled={demoEnabled}
			demoRedirect="/taller"
			switchPrompt="¿Buscas guardar el historial de tu propio carro?"
			switchLabel="Kilora para propietarios"
			switchTo="/"
		/>
	);
}
