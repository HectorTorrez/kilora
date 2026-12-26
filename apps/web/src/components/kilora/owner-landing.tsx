import { Link } from "@tanstack/react-router";
import {
	ArrowRight,
	Check,
	Eye,
	FileText,
	Lock,
	Plus,
	ShieldCheck,
} from "lucide-react";
import { RadioGroup } from "radix-ui";
import {
	type CSSProperties,
	type ReactNode,
	type Ref,
	useEffect,
	useRef,
	useState,
} from "react";
import { buttonVariants } from "@/components/ui/button-variants";
import { OWNER_FAQS } from "@/lib/site";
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

type Viewer = "tu" | "mecanico" | "comprador";

const VIEWS: Record<Viewer, { label: string; caption: string }> = {
	tu: {
		label: "Tú",
		caption: "Ves todo: montos, notas y tus comprobantes.",
	},
	mecanico: {
		label: "Tu mecánico",
		caption:
			"Ve solo los servicios que eliges, sin montos, notas ni comprobantes. El enlace vence en 7 días.",
	},
	comprador: {
		label: "Comprador",
		caption:
			"Ve talleres, trabajos, fechas y km, sin montos ni notas. El reporte vence en 30 días.",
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
		parts: "Aceite 5W-30, filtro de aceite",
		cost: "$48.00",
		note: "Revisar pastillas de freno en el próximo servicio",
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
		parts: "",
		cost: "$30.00",
		note: "Llanta trasera izq. con desgaste irregular",
		source: "propietario",
		sharedWithMechanic: false,
	},
];

const SECTION_FRAME = LANDING_SECTION_FRAME;

const HERO_HIGHLIGHTS = ["Sin tarjeta", "Aunque tu taller no use Kilora"];

export function OwnerHero({ demoEnabled }: { demoEnabled: boolean }) {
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
								El historial de mantenimiento de tu carro
							</span>
						</span>
					</h1>
					<p className="kl-fade mt-3 max-w-[30em] text-base leading-[1.45] text-pretty text-ink-2 [animation-delay:120ms] md:mt-6 md:text-[19px] md:leading-relaxed short-desktop:mt-5 short-desktop:text-lg">
						Guarda cada servicio con una foto del recibo, de cualquier taller, y
						compártelo cuando lo necesites.
					</p>
					<div className="kl-rise mt-4 grid gap-1 [animation-delay:160ms] md:mt-8 md:flex md:flex-wrap md:items-center md:gap-3 short-desktop:mt-6">
						<Link
							to="/registro"
							search={{ redirect: undefined }}
							className={cn(
								buttonVariants({ size: "lg" }),
								"pressable h-12 text-base active:scale-[0.98]",
							)}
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
									"pressable h-11 border-0 bg-transparent text-base text-seal underline decoration-seal/35 underline-offset-4 shadow-none hover:bg-transparent active:scale-[0.98] dark:bg-transparent dark:hover:bg-transparent md:h-12 md:border md:bg-card md:text-foreground md:no-underline md:shadow-xs md:hover:bg-surface md:dark:bg-card md:dark:hover:bg-surface",
								)}
							>
								Ver la demo
							</Link>
						)}
					</div>
					<ul className="kl-fade mt-2 flex flex-wrap gap-x-3.5 gap-y-1 text-[13px] text-ink-3 [animation-delay:220ms] md:mt-4 md:text-sm">
						{HERO_HIGHLIGHTS.map((label) => (
							<li key={label} className="inline-flex items-center gap-1.5">
								<Check className="size-3.5 text-ok" aria-hidden="true" />
								{label}
							</li>
						))}
					</ul>
				</div>
				<div
					data-nosnippet
					className="kl-landing-rise min-w-0 [animation-delay:140ms]"
				>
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

	return (
		<figure
			ref={cardRef}
			aria-label="Ejemplo de historial de un vehículo"
			className="rounded-lg border bg-card"
		>
			<div className="flex items-end justify-between gap-4 border-b px-4 py-3 max-[361px]:py-2 md:px-5 md:py-4 short-desktop:py-3">
				<div className="min-w-0">
					<p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-display text-[17px] font-bold">
						Toyota Corolla 2016
						<span className="rounded border px-1.5 py-px font-mono text-xs font-medium whitespace-nowrap text-ink-2">
							P 512 834
						</span>
					</p>
				</div>
				<div className="shrink-0 text-right">
					<p className="text-sm whitespace-nowrap tabular-nums md:text-lg">
						<span data-motion="odometer" data-start="83640" data-target="84210">
							84 210
						</span>
						<span className="ml-1 text-xs text-ink-3">km</span>
					</p>
				</div>
			</div>

			<div className="flex items-center gap-3 border-b bg-[#f7f9fb] px-4 py-1 max-[361px]:py-0.5 dark:bg-surface/50 md:px-5 md:py-1.5 short-desktop:py-1">
				<span id="ver-como" className="hidden text-[13px] text-ink-3 md:inline">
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
											<span>Ver un servicio más de {record.month}</span>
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
						<p className="flex gap-3 text-xs whitespace-nowrap text-ink-3 tabular-nums">
							<span>{record.date}</span>
							<span>{record.km} km</span>
						</p>
					</div>
					<dl
						className={`mt-1.5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3.5 gap-y-[3px] text-[13px] ${dim}`}
					>
						<dt className="text-ink-3">Taller</dt>
						<dd>{record.shop}</dd>
						{record.parts && (
							<>
								<dt className="text-ink-3">Repuestos</dt>
								<dd>{record.parts}</dd>
							</>
						)}
						<dt className="text-ink-3">Costo</dt>
						<dd>
							<Concealable hidden={shared}>
								<span className="tabular-nums">{record.cost}</span>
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
		<span data-motion="swap-item">
			{hidden ? <LandingHiddenPill /> : children}
		</span>
	);
}

function RecordSource({
	record,
	viewer,
}: {
	record: ExampleRecord;
	viewer: Viewer;
}) {
	const notShared = viewer === "mecanico" && !record.sharedWithMechanic;
	const addedByOwner =
		viewer === "tu" ? "Agregado por ti" : "Agregado por el propietario";
	return (
		<p className="mt-2 inline-flex items-center gap-1.5 text-xs text-ink-3">
			{notShared && (
				<>
					<Lock className="size-3.5" aria-hidden="true" />
					No lo compartiste
				</>
			)}
			{!notShared && record.source === "taller" && (
				<>
					<ShieldCheck className="size-3.5 text-seal" aria-hidden="true" />
					Registrado por un taller verificado
				</>
			)}
			{!notShared && record.source === "propietario" && addedByOwner}
		</p>
	);
}

const STEPS = [
	{
		title: "Registra tu carro",
		body: "Marca, modelo y año. La placa es opcional.",
	},
	{
		title: "Escanea el recibo o anótalo",
		body: "Kilora lee la foto y arma el borrador.",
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
				<LandingSectionHead
					id="como-funciona"
					titleId="como-funciona-title"
					title="Cómo funciona"
				/>
				<div className="mt-8 grid grid-cols-1 gap-6 md:mt-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
					<ol className="border-t">
						{STEPS.map((step) => (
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
	const [ref, active] = useInView<HTMLDivElement>(0.3);

	return (
		<div
			ref={ref}
			role="img"
			aria-label="Ejemplo: un recibo del Taller Mecánico Ruiz convertido en el borrador de un servicio de $48.00"
			className="grid grid-cols-1 overflow-hidden rounded-lg border bg-card md:grid-cols-[minmax(0,220px)_minmax(0,1fr)]"
		>
			<div className="relative flex items-center gap-3 overflow-hidden border-b bg-[#fbfaf6] px-4 py-3 font-mono text-[11.5px] leading-relaxed text-[#3a3a3a] dark:bg-[#1a212b] dark:text-[#d5dce4] md:block md:border-r md:border-b-0 md:px-[18px] md:pt-6 md:pb-14">
				<span
					aria-hidden="true"
					className="h-[72px] w-[52px] shrink-0 rounded border bg-[repeating-linear-gradient(180deg,#fbfaf6_0_7px,#e7e3d8_7px_8px)] dark:bg-[repeating-linear-gradient(180deg,#1a212b_0_7px,#2a333d_7px_8px)] md:hidden"
				/>
				<div aria-hidden="true" className="hidden md:block">
					<p className="text-center text-[12.5px] font-bold">
						Taller Mecánico Ruiz
					</p>
					<p className="text-center text-[#6b6b6b] dark:text-ink-3">
						Col. Escalón, San Salvador
					</p>
					<hr className="my-2.5 border-dashed border-[#b9b4a8] dark:border-border" />
					<ReceiptRow
						label="Fecha"
						value="14/10/2026"
						highlight={active}
						delayMs={320}
					/>
					<ReceiptRow
						label="Km"
						value="84,210"
						highlight={active}
						delayMs={460}
					/>
					<hr className="my-2.5 border-dashed border-[#b9b4a8] dark:border-border" />
					{RECEIPT_ITEMS.map((item, idx) => (
						<ReceiptRow
							key={item.label}
							label={item.label}
							value={item.amount}
							highlight={active}
							delayMs={620 + idx * 140}
						/>
					))}
					<hr className="my-2.5 border-dashed border-[#b9b4a8] dark:border-border" />
					<ReceiptRow
						label="Total $"
						value="48.00"
						strong
						highlight={active}
						delayMs={1080}
					/>
				</div>
				<p className="flex min-w-0 flex-1 items-center gap-1.5 rounded-md border bg-card px-2 py-1.5 font-sans text-xs text-ink-3 md:absolute md:right-3 md:bottom-3 md:left-3">
					<FileText className="size-3.5 shrink-0" aria-hidden="true" />
					<span className="truncate">recibo-ruiz.jpg</span>
				</p>
			</div>
			<div className="min-w-0 p-4 md:px-[22px] md:py-5">
				<div className="flex flex-wrap items-center justify-between gap-2">
					<p className="text-base font-semibold">Nuevo servicio</p>
					<span
						style={active ? { animationDelay: "900ms" } : undefined}
						className={cn("text-[13px] text-ink-3", active && "kl-pop")}
					>
						Leído del recibo
					</span>
				</div>
				<div className="mt-3 grid grid-cols-2 gap-2.5 md:mt-4 md:gap-3">
					<DraftField
						label="Fecha"
						value="14 oct 2026"
						animate={active}
						delayMs={380}
					/>
					<DraftField
						label="Kilometraje"
						optional
						value="84 210 km"
						animate={active}
						delayMs={500}
					/>
					<DraftField
						label="Descripción"
						value="Cambio de aceite y filtro"
						full
						animate={active}
						delayMs={640}
					/>
					<DraftField
						label="Taller"
						optional
						value="Taller Mecánico Ruiz"
						full
						animate={active}
						delayMs={760}
					/>
					<div
						style={active ? { animationDelay: "880ms" } : undefined}
						className={cn(
							"col-span-2 flex flex-col gap-1.5",
							active && "kl-rise",
						)}
					>
						<span className="hidden text-[12.5px] font-medium text-ink-2 md:block">
							Trabajos y repuestos{" "}
							<span className="font-normal text-ink-3">(opcional)</span>
						</span>
						<div className="flex min-h-10 items-center justify-between rounded-md border border-input px-3 text-sm md:hidden">
							<span>3 trabajos y repuestos</span>
							<span className="tabular-nums">$48.00</span>
						</div>
						<div className="hidden rounded-md border border-input text-[13.5px] md:block">
							{RECEIPT_ITEMS.map((item, index) => (
								<div
									key={item.label}
									className={`flex justify-between gap-3 px-3 py-2 ${index > 0 ? "border-t" : ""}`}
								>
									<span>{item.label}</span>
									<span className="tabular-nums">${item.amount}</span>
								</div>
							))}
						</div>
					</div>
				</div>
				<div className="mt-4 flex flex-wrap items-center justify-between gap-3 md:mt-[18px]">
					<p className="text-[13px] text-ink-3">
						Total <b className="text-foreground tabular-nums">$48.00</b>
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
	highlight,
	delayMs,
}: {
	label: string;
	value: string;
	strong?: boolean;
	highlight?: boolean;
	delayMs?: number;
}) {
	return (
		<p
			data-active={highlight ? "true" : undefined}
			style={
				highlight && delayMs !== undefined
					? ({ "--sweep-delay": `${delayMs}ms` } as CSSProperties)
					: undefined
			}
			className={cn(
				"kl-highlight flex justify-between gap-2 px-1 -mx-1",
				strong ? "text-[13px] font-bold" : "",
			)}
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
	animate,
	delayMs,
}: {
	label: string;
	value: string;
	optional?: boolean;
	full?: boolean;
	animate?: boolean;
	delayMs?: number;
}) {
	return (
		<div
			style={
				animate && delayMs !== undefined
					? { animationDelay: `${delayMs}ms` }
					: undefined
			}
			className={cn(
				"flex min-w-0 flex-col gap-1.5",
				full && "col-span-2",
				animate && "kl-rise",
			)}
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
		title: "Recordatorios por correo",
		body: "Actívalos por carro y te avisamos del próximo mantenimiento.",
	},
	{
		title: "Instálalo en tu teléfono",
		body: "Agrégalo desde el navegador y escanea recibos con la cámara.",
	},
	{
		title: "Asistente",
		body: "Pregunta “¿Cuándo cambié las pastillas?” y responde con tu historial.",
	},
];

export function OwnerShare() {
	return (
		<section aria-labelledby="compartir-title" className="border-b">
			<div className={SECTION_FRAME}>
				<LandingSectionHead
					id="compartir"
					titleId="compartir-title"
					title="Comparte el historial sin mostrar lo que pagaste"
				>
					Manda un enlace por WhatsApp. Quien lo recibe no necesita cuenta.
				</LandingSectionHead>
				<div className="mt-10 md:mt-14">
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
									<span className="text-sm font-normal text-ink-3">
										Qué se ve
									</span>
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
				<LandingExtras items={EXTRAS} />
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
				<span className="mt-0.5 block text-xs font-normal text-ink-3">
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
	return <LandingHiddenPill iconOnlyOnPhone />;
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
			<div
				className={cn(SECTION_FRAME, "grid grid-cols-1 gap-8 lg:grid-cols-2")}
			>
				<LandingSectionHead
					id="precios"
					titleId="precios-title"
					title="Gratis para propietarios"
				/>
				<div
					data-motion="stagger-item"
					className="flex flex-col rounded-lg border bg-card p-6 md:p-8"
				>
					<LandingPlanItems items={PLAN_ITEMS} />
					<Link
						to="/registro"
						search={{ redirect: undefined }}
						className={cn(
							buttonVariants({ size: "lg" }),
							"mt-7 h-12 self-start text-base",
						)}
					>
						Crear mi historial gratis
					</Link>
				</div>
			</div>
		</section>
	);
}

export function OwnerFaq() {
	return <LandingFaq items={OWNER_FAQS} />;
}

export function OwnerClosing({ demoEnabled }: { demoEnabled: boolean }) {
	return (
		<LandingClosing
			title="Crea el historial de tu carro"
			subtitle="Gratis y sin tarjeta."
			primaryLabel="Crear mi historial gratis"
			demoEnabled={demoEnabled}
			switchPrompt="¿Tienes un taller?"
			switchLabel="Kilora para talleres"
			switchTo="/talleres"
		/>
	);
}
