import { Link } from "@tanstack/react-router";
import { Mail, Menu, MessageCircle, Play, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import {
	Sheet,
	SheetClose,
	SheetContent,
	SheetDescription,
	SheetTitle,
} from "@/components/ui/sheet";
import {
	CONTACT_EMAIL,
	contactHref,
	HAS_CONTACT_WHATSAPP,
	type LandingAudience,
} from "@/lib/site";
import { cn } from "@/lib/utils";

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
