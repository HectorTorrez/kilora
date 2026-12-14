import { Link } from "@tanstack/react-router";
import { ArrowRight, Lock, type LucideIcon, Plus } from "lucide-react";
import type { ReactNode } from "react";
import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "@/lib/utils";

export const LANDING_SECTION_LABEL =
	"font-mono text-xs uppercase tracking-[0.12em] text-ink-3";

export const LANDING_SECTION_FRAME =
	"frame px-5 py-16 max-[361px]:px-4 md:px-8 md:py-24";

export function LandingSectionHead({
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
			<p data-motion="section-head-item" className={LANDING_SECTION_LABEL}>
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

export function LandingHiddenPill({
	iconOnlyOnPhone,
}: {
	iconOnlyOnPhone?: boolean;
}) {
	return (
		<span className="inline-flex h-[18px] items-center gap-1 rounded-full border border-dashed border-input px-2 align-middle text-xs leading-none text-ink-3 max-md:px-1.5">
			<Lock className="size-3" aria-hidden="true" />
			<span className={iconOnlyOnPhone ? "max-md:sr-only" : undefined}>
				Oculto
			</span>
		</span>
	);
}

export function LandingHonestItem({
	icon: Icon,
	children,
}: {
	icon: LucideIcon;
	children: ReactNode;
}) {
	return (
		<li className="grid grid-cols-[22px_minmax(0,1fr)] gap-2.5">
			<Icon className="mt-0.5 size-[18px] text-seal" aria-hidden="true" />
			<span>{children}</span>
		</li>
	);
}

export function LandingFaq({
	items,
}: {
	items: ReadonlyArray<{ q: string; a: string }>;
}) {
	return (
		<section aria-labelledby="preguntas-title" className="border-b">
			<div className={LANDING_SECTION_FRAME}>
				<LandingSectionHead
					id="preguntas"
					titleId="preguntas-title"
					label="Preguntas"
					title="Lo que nos preguntan."
				/>
				<div className="mt-8 max-w-[880px] border-t md:mt-10">
					{items.map((faq, index) => (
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

export function LandingClosing({
	title,
	subtitle,
	primaryLabel,
	primaryRedirect,
	demoEnabled,
	demoRedirect,
	switchPrompt,
	switchLabel,
	switchTo,
}: {
	title: string;
	subtitle: string;
	primaryLabel: string;
	primaryRedirect?: string;
	demoEnabled: boolean;
	demoRedirect?: string;
	switchPrompt: string;
	switchLabel: string;
	switchTo: "/" | "/talleres";
}) {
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
							{title}
						</h2>
						<p className="mt-3.5 text-[17px] text-[#c7d0da]">{subtitle}</p>
					</div>
					<div className="grid gap-1 md:flex md:flex-wrap md:gap-3">
						<Link
							to="/registro"
							search={{ redirect: primaryRedirect }}
							className={cn(
								buttonVariants({ size: "lg" }),
								"h-12 bg-white text-base text-[#1e4f8f] hover:bg-[#e3ebf6] dark:bg-primary dark:text-primary-foreground dark:hover:bg-primary/90",
							)}
						>
							{primaryLabel}
						</Link>
						{demoEnabled && (
							<Link
								to="/login"
								search={{ redirect: demoRedirect }}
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
						{switchPrompt}{" "}
						<Link
							to={switchTo}
							className="inline-flex min-h-11 items-center gap-1.5 font-medium text-[#eef1f4] underline decoration-white/30 underline-offset-4"
						>
							{switchLabel}
							<ArrowRight className="size-4" aria-hidden="true" />
						</Link>
					</p>
				</div>
			</div>
		</section>
	);
}
