import { Link } from "@tanstack/react-router";
import {
	ArrowRight,
	Bell,
	Check,
	Eye,
	FileText,
	Info,
	Lock,
	MessageCircle,
	Play,
	Plus,
	ShieldCheck,
	Smartphone,
	User,
} from "lucide-react";
import { RadioGroup } from "radix-ui";
import { type ReactNode, type Ref, useEffect, useRef, useState } from "react";
import { buttonVariants } from "@/components/ui/button-variants";

import { OWNER_FAQS } from "@/lib/site";
import { cn } from "@/lib/utils";
import { usePreviewSwapMotion } from "./use-landing-motion";

type Viewer = "tu" | "mecanico" | "comprador";

const VIEWS: Record<
	Viewer,
	{ label: string; tag: string; tagShort: string; caption: string }
> = {
	tu: {
		label: "Tú",
		tag: "Vehículo",
		tagShort: "Vehículo",
		caption: "Ves todo: montos, notas y tus comprobantes.",
	},
	mecanico: {
		label: "Tu mecánico",
		tag: "Para tu mecánico · vence en 7 días",
		tagShort: "Mecánico · 7 días",
		caption:
			"Tu mecánico ve solo los servicios que eliges, sin montos, notas ni comprobantes.",
	},
	comprador: {
		label: "Comprador",
		tag: "Reporte para venta · vence en 30 días",
		tagShort: "Venta · 30 días",
		caption:
			"Quien compra tu carro ve talleres, trabajos, fechas y km, sin montos ni notas.",
	},
};

const VIEW_ORDER: Viewer[] = ["tu", "mecanico", "comprador"];

type ExampleRecord = {
	id: string;
	date: string;
	month: string;
	km: string;
	job: string;
	shop: string;
	parts: string;
	cost: string;
	note: string;
	source: "taller" | "propietario";
	sharedWithMechanic: boolean;
	collapsibleOnPhone?: boolean;
};

const RECORDS: ExampleRecord[] = [
	{
		id: "ejemplo-aceite",
		date: "14 oct 2026",
		month: "oct 2026",
		km: "84 210",
		job: "Cambio de aceite y filtro",
		shop: "Taller Mecánico Ruiz",
		parts: "Aceite 5W-30 · Filtro de aceite",
		cost: "$48.00",
		note: "Revisar balatas en el próximo servicio",
		source: "taller",
		sharedWithMechanic: true,
	},
	{
		id: "ejemplo-frenos",
		date: "02 jun 2026",
		month: "jun 2026",
		km: "79 040",
		job: "Pastillas de freno delanteras",
		shop: "AutoServicio La Cima",
		parts: "Pastillas cerámicas Brembo",
		cost: "$65.00",
		note: "Discos dentro de tolerancia",
		source: "taller",
		sharedWithMechanic: true,
		collapsibleOnPhone: true,
	},
	{
		id: "ejemplo-alineacion",
		date: "18 ene 2026",
		month: "ene 2026",
		km: "72 655",
		job: "Alineación y balanceo",
		shop: "Llantera San Benito",
		parts: "—",
		cost: "$30.00",
		note: "Llanta trasera izq. con desgaste irregular",
		source: "propietario",
		sharedWithMechanic: false,
	},
];

const SECTION_LABEL =
	"font-mono text-xs uppercase tracking-[0.12em] text-ink-3";

const HERO_HIGHLIGHTS = [
	{ label: "Gratis", desktopOnly: true },
	{ label: "Sin tarjeta", desktopOnly: false },
	{ label: "Aunque tu taller no use Kilora", desktopOnly: false },
] as const;

function HeroHighlightItem({
	label,
	desktopOnly,
}: {
	label: string;
	desktopOnly: boolean;
}) {
	return (
		<li
			className={
				desktopOnly
					? "hidden items-center gap-1.5 md:inline-flex"
					: "inline-flex items-center gap-1.5"
			}
		>
			<Check className="size-3.5 text-ok" aria-hidden="true" />
			{label}
		</li>
	);
}

export function OwnerHero({ demoEnabled }: { demoEnabled: boolean }) {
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
						Todo lo que le hicieron a tu carro,{" "}
						<span className="text-seal">siempre contigo.</span>
					</h1>
					<p
						data-motion="hero-item"
						className="mt-3 max-w-[30em] text-base leading-[1.45] text-pretty text-ink-2 md:mt-6 md:text-[19px] md:leading-relaxed short-desktop:mt-5 short-desktop:text-lg"
					>
						Guarda cada servicio con una foto del recibo, de cualquier taller, y
						compártelo cuando lo necesites.
					</p>
					<div
						data-motion="hero-item"
						className="mt-4 grid gap-1 md:mt-8 md:flex md:flex-wrap md:items-center md:gap-3 short-desktop:mt-6"
					>
						<Link
							to="/registro"
							search={{ redirect: undefined }}
							className={cn(buttonVariants({ size: "lg" }), "h-12 text-base")}
						>
							Crear mi historial gratis
							<ArrowRight aria-hidden="true" />
						</Link>
						{demoEnabled && (
							<Link
								to="/login"
								search={{ redirect: undefined }}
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
						{HERO_HIGHLIGHTS.map((item) => (
							<HeroHighlightItem
								key={item.label}
								label={item.label}
								desktopOnly={item.desktopOnly}
							/>
						))}
					</ul>
				</div>
				<div data-motion="hero-card" data-nosnippet className="min-w-0">
					<HistoryPreview />
				</div>
			</div>
		</section>
	);
}

function HistoryPreview() {
	const [viewer, setViewer] = useState<Viewer>("tu");
	const [expanded, setExpanded] = useState(false);
	const cardRef = useRef<HTMLElement>(null);
	const revealedRef = useRef<HTMLLIElement>(null);
	const focusRevealed = useRef(false);
	usePreviewSwapMotion(cardRef, viewer);

	useEffect(() => {
		if (expanded && focusRevealed.current) {
			focusRevealed.current = false;
			revealedRef.current?.focus();
		}
	}, [expanded]);

	const view = VIEWS[viewer];
	const shared = viewer !== "tu";
	const shownCount =
		viewer === "mecanico"
			? `${RECORDS.filter((r) => r.sharedWithMechanic).length} de ${RECORDS.length}`
			: String(RECORDS.length);
	const verifiedCount = RECORDS.filter((r) => r.source === "taller").length;

	return (
		<figure
			ref={cardRef}
			aria-label="Ejemplo de historial de un vehículo"
			className="rounded-lg border bg-card shadow-[0_1px_0_rgba(17,24,39,0.04),0_24px_48px_-24px_rgba(17,24,39,0.18)] dark:shadow-[0_1px_0_rgba(255,255,255,0.04),0_24px_48px_-24px_rgba(0,0,0,0.6)]"
		>
			<div className="flex items-end justify-between gap-4 border-b px-4 py-3 max-[361px]:py-2 md:px-5 md:py-4 short-desktop:py-3">
				<div className="min-w-0">
					<p className="font-mono text-xs whitespace-nowrap uppercase tracking-[0.1em] text-ink-3 max-[340px]:tracking-[0.04em]">
						<span className="md:hidden">{view.tagShort}</span>
						<span className="hidden md:inline">{view.tag}</span>
					</p>
					<p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 font-display text-[17px] font-bold">
						Toyota Corolla 2016
						<span className="rounded border px-1.5 py-px font-mono text-xs font-medium whitespace-nowrap text-ink-2">
							P 512 834
						</span>
					</p>
				</div>
				<div className="shrink-0 text-right">
					<p className="font-mono text-xs uppercase tracking-[0.1em] text-ink-3">
						Kilometraje
					</p>
					<p className="mt-1 font-mono text-base font-semibold whitespace-nowrap tabular-nums md:text-lg">
						84 210
						<span className="ml-1 text-xs text-ink-3">km</span>
					</p>
				</div>
			</div>

			<dl className="grid grid-cols-3 border-b">
				<SummaryItem value={shownCount} label="servicios" />
				<SummaryItem
					value={String(verifiedCount)}
					label={
						<>
							<span className="hidden md:inline">en talleres </span>
							verificados
						</>
					}
					bordered
				/>
				<SummaryItem
					value="14 oct"
					label={
						<>
							último<span className="hidden md:inline"> servicio</span>
						</>
					}
					bordered
				/>
			</dl>

			<div className="flex items-center gap-3 border-b bg-[#f7f9fb] px-4 py-1 max-[361px]:py-0.5 dark:bg-surface/50 md:px-5 md:py-1.5 short-desktop:py-1">
				<span
					id="ver-como"
					className="hidden font-mono text-xs uppercase tracking-[0.12em] text-ink-3 md:inline"
				>
					Ver como
				</span>
				<RadioGroup.Root
					value={viewer}
					onValueChange={(value) => setViewer(value as Viewer)}
					aria-label="Ver el historial como"
					orientation="horizontal"
					loop
					className="flex w-full rounded-lg border bg-surface p-[3px] md:inline-flex md:w-auto"
				>
					{VIEW_ORDER.map((key) => (
						<RadioGroup.Item
							key={key}
							value={key}
							className="min-h-11 flex-1 rounded-md px-1.5 text-[13px] font-medium text-ink-3 transition-colors duration-150 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=checked]:bg-card data-[state=checked]:text-foreground data-[state=checked]:shadow-sm max-[361px]:text-[12.5px] md:min-h-[38px] md:flex-none md:px-3.5"
						>
							{VIEWS[key].label}
						</RadioGroup.Item>
					))}
				</RadioGroup.Root>
			</div>

			<ol className="px-4 pt-1 pb-2 md:px-5 short-desktop:pb-1">
				{RECORDS.map((record, index) => {
					const hiddenOnPhone = record.collapsibleOnPhone && !expanded;
					return (
						<HistoryItem
							key={record.id}
							record={record}
							first={index === 0}
							viewer={viewer}
							shared={shared}
							hiddenOnPhone={hiddenOnPhone}
							itemRef={record.collapsibleOnPhone ? revealedRef : undefined}
							before={
								hiddenOnPhone ? (
									<li className="border-t border-dashed md:hidden">
										<button
											type="button"
											aria-expanded={false}
											aria-controls={record.id}
											onClick={() => {
												focusRevealed.current = true;
												setExpanded(true);
											}}
											className="flex min-h-11 w-full items-center justify-between gap-3 text-left text-sm font-medium text-seal"
										>
											<span>1 servicio más · {record.month}</span>
											<Plus className="size-4" aria-hidden="true" />
										</button>
									</li>
								) : null
							}
						/>
					);
				})}
			</ol>

			<figcaption
				data-motion="swap-badge"
				aria-live="polite"
				className="flex min-h-[66px] items-start gap-2 rounded-b-lg border-t bg-[#f7f9fb] px-4 py-3 text-[13px] text-ink-2 max-[361px]:min-h-[84px] dark:bg-surface/50 md:px-5"
			>
				<Eye className="mt-0.5 size-4 shrink-0 text-seal" aria-hidden="true" />
				{view.caption}
			</figcaption>
		</figure>
	);
}

function SummaryItem({
	value,
	label,
	bordered,
}: {
	value: string;
	label: ReactNode;
	bordered?: boolean;
}) {
	return (
		<div
			className={`flex flex-col-reverse px-3 py-1.5 md:px-5 md:py-2 ${bordered ? "border-l" : ""}`}
		>
			<dt className="text-xs leading-snug text-ink-3">{label}</dt>
			<dd className="font-display text-[17px] leading-tight font-bold tabular-nums md:text-lg">
				{value}
			</dd>
		</div>
	);
}

function HistoryItem({
	record,
	first,
	viewer,
	shared,
	hiddenOnPhone,
	itemRef,
	before,
}: {
	record: ExampleRecord;
	first: boolean;
	viewer: Viewer;
	shared: boolean;
	hiddenOnPhone?: boolean;
	itemRef?: Ref<HTMLLIElement>;
	before: ReactNode;
}) {
	const notShared = viewer === "mecanico" && !record.sharedWithMechanic;
	const dim = notShared ? "opacity-40" : "";
	return (
		<>
			{before}
			<li
				id={record.id}
				ref={itemRef}
				tabIndex={itemRef ? -1 : undefined}
				className={`grid grid-cols-[12px_minmax(0,1fr)] gap-x-4 rounded-md py-2.5 outline-offset-4 focus-visible:outline-2 focus-visible:outline-ring md:py-3 short-desktop:py-2.5 ${first ? "" : "border-t border-dashed"} ${hiddenOnPhone ? "max-md:hidden" : ""}`}
			>
				<span
					aria-hidden="true"
					className={`mt-[7px] size-2.5 rounded-full border-2 ${first ? "border-seal bg-seal" : "border-ink-3 bg-card"} ${dim}`}
				/>
				<div className="min-w-0">
					<div
						className={`flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 ${dim}`}
					>
						<p className="text-[15px] font-semibold">{record.job}</p>
						<p className="font-mono text-xs whitespace-nowrap text-ink-3 tabular-nums">
							{record.date} · {record.km} km
						</p>
					</div>
					<dl
						className={`mt-1.5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3.5 gap-y-[3px] text-[13px] ${dim}`}
					>
						<dt className="text-ink-3">Taller</dt>
						<dd>{record.shop}</dd>
						<dt className="text-ink-3">Repuestos</dt>
						<dd>{record.parts}</dd>
						<dt className="text-ink-3">Costo</dt>
						<dd>
							<Concealable hidden={shared}>
								<span className="font-mono tabular-nums">{record.cost}</span>
							</Concealable>
						</dd>
						<div className="contents max-md:hidden short-desktop:hidden">
							<dt className="text-ink-3">Nota</dt>
							<dd>
								<Concealable hidden={shared}>{record.note}</Concealable>
							</dd>
						</div>
					</dl>
					<RecordSource record={record} viewer={viewer} />
				</div>
			</li>
		</>
	);
}

function Concealable({
	hidden,
	children,
}: {
	hidden: boolean;
	children: ReactNode;
}) {
	return (
		<span data-motion="swap-item">{hidden ? <HiddenPill /> : children}</span>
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

const BADGE =
	"inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium";

function RecordSource({
	record,
	viewer,
}: {
	record: ExampleRecord;
	viewer: Viewer;
}) {
	if (viewer === "mecanico" && !record.sharedWithMechanic) {
		return (
			<p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-3">
				<span className={`${BADGE} bg-surface text-ink-2`}>
					<Lock className="size-3" aria-hidden="true" />
					No lo compartiste
				</span>
			</p>
		);
	}
	if (record.source === "taller") {
		return (
			<p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-3">
				<span className={`${BADGE} bg-seal-soft text-seal`}>
					<ShieldCheck className="size-3.5" aria-hidden="true" />
					Taller verificado
				</span>
				Registrado por el taller
			</p>
		);
	}
	return (
		<p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-3">
			<span className={`${BADGE} bg-surface text-ink-2`}>
				<User className="size-3.5" aria-hidden="true" />
				{viewer === "tu" ? "Agregado por ti" : "Registrado por el propietario"}
			</span>
			{viewer === "tu" && (
				<span className="max-[340px]:hidden">con comprobante</span>
			)}
		</p>
	);
}

function OwnerSectionHead({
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
				className="mt-3 font-display text-[clamp(1.875rem,3.2vw,2.75rem)] max-[361px]:text-[1.625rem] leading-[1.08] font-bold tracking-[-0.025em] text-balance"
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

const SECTION_FRAME = "frame px-5 py-16 max-[361px]:px-4 md:px-8 md:py-24";

const STEPS = [
	{
		title: "Registra tu carro",
		body: "Marca, modelo y año. La placa es opcional.",
	},
	{
		title: "Escanea el recibo o anótalo",
		body: "Kilora lee la foto y arma el borrador.",
		active: true,
	},
	{
		title: "Revisa y guarda",
		body: "Solo fecha y descripción son obligatorias.",
	},
	{
		title: "Consúltalo cuando quieras",
		body: "Tu historial, ordenado por fecha y km.",
	},
];

const RECEIPT_ITEMS = [
	{ label: "Aceite 5W-30 4L", amount: "32.00" },
	{ label: "Filtro de aceite", amount: "8.00" },
	{ label: "Mano de obra", amount: "8.00" },
];

export function OwnerReceiptFlow() {
	return (
		<section aria-labelledby="como-funciona-title" className="border-b">
			<div className={SECTION_FRAME}>
				<OwnerSectionHead
					id="como-funciona"
					titleId="como-funciona-title"
					label="Cómo funciona"
					title="Del recibo al historial, en una foto y una revisión."
				/>
				<div className="mt-8 grid grid-cols-1 gap-6 md:mt-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
					<ol className="border-t">
						{STEPS.map((step, index) => (
							<li
								key={step.title}
								data-motion="stagger-item"
								className="grid grid-cols-[40px_minmax(0,1fr)] border-b py-3.5 md:py-5"
							>
								<span
									className={`pt-0.5 font-mono text-[13px] ${step.active ? "font-semibold text-seal" : "text-ink-3"}`}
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
						<ScanExample />
						<p className="mt-3.5 text-sm text-ink-3">
							Foto o archivo JPG, PNG, WebP o PDF, hasta 4 MB. Nada se guarda
							hasta que lo revisas.
						</p>
					</div>
				</div>
			</div>
		</section>
	);
}

function ScanExample() {
	return (
		<div
			role="img"
			aria-label="Ejemplo: un recibo del Taller Mecánico Ruiz convertido en el borrador de un servicio de $48.00"
			className="grid grid-cols-1 overflow-hidden rounded-lg border bg-card shadow-[0_1px_0_rgba(17,24,39,0.04),0_24px_48px_-24px_rgba(17,24,39,0.18)] dark:shadow-[0_1px_0_rgba(255,255,255,0.04),0_24px_48px_-24px_rgba(0,0,0,0.6)] md:grid-cols-[minmax(0,220px)_minmax(0,1fr)]"
		>
			<div className="flex items-center gap-3 border-b bg-[#fbfaf6] px-4 py-3 font-mono text-[11.5px] leading-relaxed text-[#3a3a3a] dark:bg-[#1a212b] dark:text-[#d5dce4] md:relative md:block md:border-r md:border-b-0 md:px-[18px] md:pt-6 md:pb-14">
				<span
					aria-hidden="true"
					className="h-[72px] w-[52px] shrink-0 rounded border bg-[repeating-linear-gradient(180deg,#fbfaf6_0_7px,#e7e3d8_7px_8px)] dark:bg-[repeating-linear-gradient(180deg,#1a212b_0_7px,#2a333d_7px_8px)] md:hidden"
				/>
				<div aria-hidden="true" className="hidden md:block">
					<p className="text-center text-[12.5px] font-bold">
						TALLER MECÁNICO RUIZ
					</p>
					<p className="text-center text-[#6b6b6b] dark:text-ink-3">
						Col. Escalón, San Salvador
					</p>
					<hr className="my-2.5 border-dashed border-[#b9b4a8] dark:border-border" />
					<ReceiptRow label="Fecha" value="14/10/2026" />
					<ReceiptRow label="Km" value="84,210" />
					<hr className="my-2.5 border-dashed border-[#b9b4a8] dark:border-border" />
					{RECEIPT_ITEMS.map((item) => (
						<ReceiptRow
							key={item.label}
							label={item.label}
							value={item.amount}
						/>
					))}
					<hr className="my-2.5 border-dashed border-[#b9b4a8] dark:border-border" />
					<ReceiptRow label="TOTAL $" value="48.00" strong />
				</div>
				<p className="flex min-w-0 flex-1 items-center gap-1.5 rounded-md border bg-card px-2 py-1.5 font-sans text-xs text-ink-3 md:absolute md:right-3 md:bottom-3 md:left-3">
					<FileText className="size-3.5 shrink-0" aria-hidden="true" />
					<span className="truncate">recibo-ruiz.jpg · 1.2 MB</span>
				</p>
			</div>
			<div className="min-w-0 p-4 md:px-[22px] md:py-5">
				<div className="flex flex-wrap items-center justify-between gap-2">
					<p className="text-base font-semibold">Nuevo servicio</p>
					<span className="rounded-full bg-accent px-2.5 py-0.5 text-xs text-accent-foreground">
						Leído del recibo
					</span>
				</div>
				<div className="mt-3 grid grid-cols-2 gap-2.5 md:mt-4 md:gap-3">
					<DraftField label="Fecha" value="14 oct 2026" />
					<DraftField label="Kilometraje" optional value="84 210 km" />
					<DraftField
						label="Descripción"
						value="Cambio de aceite y filtro"
						full
					/>
					<DraftField
						label="Taller"
						optional
						value="Taller Mecánico Ruiz"
						full
					/>
					<div className="col-span-2 flex flex-col gap-1.5">
						<span className="hidden text-[12.5px] font-medium text-ink-2 md:block">
							Trabajos y repuestos{" "}
							<span className="font-normal text-ink-3">(opcional)</span>
						</span>
						<div className="flex min-h-10 items-center justify-between rounded-md border border-input px-3 text-sm md:hidden">
							<span>3 trabajos y repuestos</span>
							<span className="font-mono tabular-nums">$48.00</span>
						</div>
						<div className="hidden rounded-md border border-input text-[13.5px] md:block">
							{RECEIPT_ITEMS.map((item, index) => (
								<div
									key={item.label}
									className={`flex justify-between gap-3 px-3 py-2 ${index > 0 ? "border-t" : ""}`}
								>
									<span>{item.label}</span>
									<span className="font-mono tabular-nums">${item.amount}</span>
								</div>
							))}
						</div>
					</div>
				</div>
				<div className="mt-4 flex flex-wrap items-center justify-between gap-3 md:mt-[18px]">
					<p className="text-[13px] text-ink-3">
						Total{" "}
						<b className="font-mono text-foreground tabular-nums">$48.00</b>
					</p>
					<span className={buttonVariants()}>Guardar servicio</span>
				</div>
			</div>
		</div>
	);
}

function ReceiptRow({
	label,
	value,
	strong,
}: {
	label: string;
	value: string;
	strong?: boolean;
}) {
	return (
		<p
			className={`flex justify-between gap-2 ${strong ? "text-[13px] font-bold" : ""}`}
		>
			<span>{label}</span>
			<span>{value}</span>
		</p>
	);
}

function DraftField({
	label,
	value,
	optional,
	full,
}: {
	label: string;
	value: string;
	optional?: boolean;
	full?: boolean;
}) {
	return (
		<div
			className={`flex min-w-0 flex-col gap-1.5 ${full ? "col-span-2" : ""}`}
		>
			<span className="text-[12.5px] font-medium text-ink-2">
				{label}
				{optional && (
					<span className="font-normal text-ink-3"> (opcional)</span>
				)}
			</span>
			<span className="flex min-h-10 items-center truncate rounded-md border border-input bg-card px-3 text-sm">
				{value}
			</span>
		</div>
	);
}

type Access = boolean | string;

const SHARE_ROWS: { label: string; values: [Access, Access, Access] }[] = [
	{ label: "Servicios", values: ["Todos", "Los que eliges", "Todos"] },
	{ label: "Trabajo, repuestos y taller", values: [true, true, true] },
	{ label: "Fecha y kilometraje", values: [true, true, true] },
	{ label: "Montos", values: [true, false, false] },
	{ label: "Notas", values: [true, false, false] },
	{ label: "Comprobantes", values: [true, false, false] },
];

const OWNER_COLUMN = "max-[340px]:hidden";

const EXTRAS = [
	{
		icon: Bell,
		title: "Recordatorios por correo",
		body: "Actívalos por carro y te avisamos del próximo mantenimiento.",
	},
	{
		icon: Smartphone,
		title: "En tu teléfono, sin tienda",
		body: "Instálala desde el navegador y escanea con la cámara.",
	},
	{
		icon: MessageCircle,
		title: "Pregúntale al asistente",
		body: "“¿Cuándo cambié las pastillas?” Responde con tu historial.",
	},
];

export function OwnerShare() {
	return (
		<section aria-labelledby="compartir-title" className="border-b">
			<div className={SECTION_FRAME}>
				<OwnerSectionHead
					id="compartir"
					titleId="compartir-title"
					label="Compartir"
					title="Compártelo sin mostrar lo que pagaste."
				>
					Manda un enlace por WhatsApp. Cada quien ve solo lo que le toca, y no
					necesita cuenta.
				</OwnerSectionHead>
				<div className="mt-10 max-w-[880px] md:mt-14">
					<table
						data-motion="table-rows"
						className="w-full border-separate border-spacing-0 overflow-hidden rounded-lg border bg-card text-[15px] max-md:table-fixed max-md:text-sm max-[361px]:text-[13px]!"
					>
						<thead>
							<tr className="bg-[#f7f9fb] align-bottom dark:bg-surface/50">
								<th
									scope="col"
									className="w-[36%] border-b px-5 py-3.5 text-left max-md:w-[34%] max-md:px-2 max-[361px]:px-1! max-[340px]:w-[40%]!"
								>
									<span className={SECTION_LABEL}>Qué se ve</span>
								</th>
								<ShareHead className={`max-md:w-[18%] ${OWNER_COLUMN}`}>
									Tú
								</ShareHead>
								<ShareHead
									detail="7 días"
									className="max-md:w-[24%] max-[340px]:w-[30%]!"
								>
									Tu mecánico
								</ShareHead>
								<ShareHead
									detail="30 días"
									className="max-md:w-[24%] max-[340px]:w-[30%]!"
								>
									Comprador
								</ShareHead>
							</tr>
						</thead>
						<tbody>
							{SHARE_ROWS.map((row, rowIndex) => {
								const last = rowIndex === SHARE_ROWS.length - 1;
								const cell = `px-5 py-3.5 text-left max-md:px-2 max-[361px]:px-1! max-md:py-3 ${last ? "" : "border-b"}`;
								return (
									<tr key={row.label}>
										<th
											scope="row"
											className={`${cell} font-medium text-ink-2`}
										>
											{row.label}
										</th>
										{VIEW_ORDER.map((viewer, index) => (
											<td
												key={viewer}
												className={`${cell} ${viewer === "tu" ? OWNER_COLUMN : ""}`}
											>
												<AccessValue value={row.values[index]} />
											</td>
										))}
									</tr>
								);
							})}
						</tbody>
					</table>
					<p className="mt-4 text-sm text-ink-3">
						Puedes revocar el enlace del mecánico cuando quieras. Si creas otro
						reporte de venta, el anterior deja de funcionar.
					</p>
				</div>
				<p className={`${SECTION_LABEL} mt-16 md:mt-[72px]`}>Y además</p>
				<ul className="mt-5 grid grid-cols-1 border-t md:grid-cols-3">
					{EXTRAS.map((extra, index) => (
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

function ShareHead({
	children,
	detail,
	className,
}: {
	children: ReactNode;
	detail?: string;
	className: string;
}) {
	return (
		<th
			scope="col"
			className={`border-b px-5 py-3.5 text-left text-[15px] font-semibold max-md:px-2 max-[361px]:px-1! max-md:text-xs ${className}`}
		>
			{children}
			{detail && (
				<span className="mt-0.5 block font-mono text-xs font-normal text-ink-3">
					{detail}
				</span>
			)}
		</th>
	);
}

function AccessValue({ value }: { value: Access }) {
	if (typeof value === "string") return <>{value}</>;
	if (value) {
		return (
			<span className="inline-flex items-center">
				<Check className="size-[18px] text-ok" aria-hidden="true" />
				<span className="sr-only">Sí</span>
			</span>
		);
	}
	return <HiddenPill iconOnlyOnPhone />;
}

const PLAN_ITEMS = [
	"Todos tus carros y servicios",
	"Escaneo de recibos y comprobantes guardados",
	"Enlaces para tu mecánico y para vender",
	"Recordatorios de mantenimiento",
];

export function OwnerPricing() {
	return (
		<section aria-labelledby="precios-title" className="border-b">
			<div className={SECTION_FRAME}>
				<OwnerSectionHead
					id="precios"
					titleId="precios-title"
					label="Precio"
					title="Gratis para propietarios, siempre."
				/>
				<div className="mt-10 grid grid-cols-1 gap-8 md:mt-12 lg:grid-cols-2">
					<div
						data-motion="stagger-item"
						className="flex flex-col rounded-lg border-2 border-seal bg-card p-6 md:p-8"
					>
						<p className={`${SECTION_LABEL} text-seal`}>Propietarios</p>
						<p className="mt-3 font-display text-5xl leading-none font-bold tracking-[-0.03em]">
							$0{" "}
							<span className="font-sans text-base font-normal tracking-normal text-ink-3">
								siempre
							</span>
						</p>
						<ul className="mt-6 mb-7 grid gap-2.5 text-[15px] text-ink-2">
							{PLAN_ITEMS.map((item) => (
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
							search={{ redirect: undefined }}
							className={cn(
								buttonVariants({ size: "lg" }),
								"h-12 self-start text-base",
							)}
						>
							Crear mi historial gratis
						</Link>
					</div>
					<div
						data-motion="stagger-item"
						className="rounded-lg border border-transparent bg-seal-soft p-6 dark:border-border md:p-8"
					>
						<h3 className="text-lg font-semibold text-accent-foreground">
							Lo que Kilora es, y lo que no
						</h3>
						<ul className="mt-4 grid gap-3.5 text-[15px] text-ink-2">
							<HonestItem icon={ShieldCheck}>
								El sello verifica al taller, no cada reparación.
							</HonestItem>
							<HonestItem icon={User}>
								Lo que agregas tú queda marcado como tuyo, para que nadie lo
								confunda con un registro del taller.
							</HonestItem>
							<HonestItem icon={Info}>
								Kilora tiene lo que tú o tus talleres registran. No conoce el
								pasado del carro antes de eso.
							</HonestItem>
						</ul>
					</div>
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

function OwnerFaqItem({
	question,
	answer,
	defaultOpen,
}: {
	question: string;
	answer: string;
	defaultOpen: boolean;
}) {
	return (
		<details
			open={defaultOpen}
			data-motion="stagger-item"
			className="group border-b"
		>
			<summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-3 text-[17px] font-medium [&::-webkit-details-marker]:hidden">
				<h3>{question}</h3>
				<Plus
					className="size-[18px] shrink-0 text-ink-3 transition-transform duration-200 group-open:rotate-45"
					aria-hidden="true"
				/>
			</summary>
			<p className="max-w-[64ch] pr-10 pb-5 text-[15px] text-ink-2">{answer}</p>
		</details>
	);
}

export function OwnerFaq() {
	return (
		<section aria-labelledby="preguntas-title" className="border-b">
			<div className={SECTION_FRAME}>
				<OwnerSectionHead
					id="preguntas"
					titleId="preguntas-title"
					label="Preguntas"
					title="Lo que nos preguntan."
				/>
				<div className="mt-8 max-w-[880px] border-t md:mt-10">
					{OWNER_FAQS.map((faq, index) => (
						<OwnerFaqItem
							key={faq.q}
							question={faq.q}
							answer={faq.a}
							defaultOpen={index === 0}
						/>
					))}
				</div>
			</div>
		</section>
	);
}

export function OwnerClosing({ demoEnabled }: { demoEnabled: boolean }) {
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
							className="max-w-[16em] font-display text-[clamp(1.875rem,3.4vw,2.875rem)] leading-[1.06] font-bold tracking-[-0.025em] text-balance"
						>
							Empieza con el último recibo que tengas a mano.
						</h2>
						<p className="mt-3.5 text-[17px] text-[#c7d0da]">
							Gratis y sin tarjeta.
						</p>
					</div>
					<div className="grid gap-1 md:flex md:flex-wrap md:gap-3">
						<Link
							to="/registro"
							search={{ redirect: undefined }}
							className={cn(
								buttonVariants({ size: "lg" }),
								"h-12 bg-white text-base text-[#1e4f8f] hover:bg-[#e3ebf6] dark:bg-primary dark:text-primary-foreground dark:hover:bg-primary/90",
							)}
						>
							Crear mi historial gratis
						</Link>
						{demoEnabled && (
							<Link
								to="/login"
								search={{ redirect: undefined }}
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
						¿Tienes un taller?{" "}
						<Link
							to="/talleres"
							className="inline-flex min-h-11 items-center gap-1.5 font-medium text-[#eef1f4] underline decoration-white/30 underline-offset-4"
						>
							Kilora para talleres
							<ArrowRight className="size-4" aria-hidden="true" />
						</Link>
					</p>
				</div>
			</div>
		</section>
	);
}
