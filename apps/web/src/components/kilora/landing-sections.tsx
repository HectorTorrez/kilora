import { Link } from "@tanstack/react-router";
import { ArrowRight, Check, Lock, Plus } from "lucide-react";
import { type ReactNode, useState } from "react";
import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "@/lib/utils";

export const LANDING_SECTION_FRAME =
	"frame px-5 py-16 max-[361px]:px-4 md:px-8 md:py-24";

export function LandingSectionHead({
	id,
	titleId,
	title,
	children,
}: {
	id: string;
	titleId: string;
	title: string;
	children?: ReactNode;
}) {
	return (
		<div id={id} className="max-w-[720px] scroll-mt-[72px]">
			<h2
				id={titleId}
				data-motion="section-head-item"
				className="font-display text-[clamp(1.875rem,3.2vw,2.75rem)] leading-[1.08] font-bold tracking-[-0.025em] text-balance max-[361px]:text-[1.625rem]"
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
		<span className="inline-flex h-[18px] items-center gap-1 align-middle text-xs leading-none text-ink-3">
			<Lock className="size-3" aria-hidden="true" />
			<span className={iconOnlyOnPhone ? "max-md:sr-only" : undefined}>
				Oculto
			</span>
		</span>
	);
}

export function LandingExtras({
	items,
}: {
	items: ReadonlyArray<{ title: string; body: string }>;
}) {
	return (
		<ul className="mt-14 grid grid-cols-1 gap-x-10 gap-y-6 md:mt-16 md:grid-cols-3">
			{items.map((item) => (
				<li key={item.title} data-motion="stagger-item">
					<h3 className="text-[17px] font-semibold">{item.title}</h3>
					<p className="mt-1 text-[15px] text-ink-2">{item.body}</p>
				</li>
			))}
		</ul>
	);
}

export function LandingPlanItems({ items }: { items: readonly string[] }) {
	return (
		<ul className="grid gap-2.5 text-[15px] text-ink-2">
			{items.map((item) => (
				<li key={item} className="flex gap-2.5">
					<Check
						className="mt-0.5 size-[18px] shrink-0 text-ok"
						aria-hidden="true"
					/>
					{item}
				</li>
			))}
		</ul>
	);
}

export function LandingFaq({
	items,
}: {
	items: ReadonlyArray<{ q: string; a: string }>;
}) {
	const [openIndex, setOpenIndex] = useState<number | null>(0);
	return (
		<section aria-labelledby="preguntas-title" className="border-b">
			<div className="frame">
				<div className="grid lg:grid-cols-12">
					<div className="px-5 pt-16 pb-8 max-[361px]:px-4 md:px-8 md:pt-24 lg:col-span-5 lg:pb-24">
						<div className="lg:sticky lg:top-24">
							<LandingSectionHead
								id="preguntas"
								titleId="preguntas-title"
								title="Preguntas frecuentes"
							/>
						</div>
					</div>
					<div className="px-5 pb-16 max-[361px]:px-4 md:px-8 lg:col-span-7 lg:pt-20 lg:pb-24">
						{items.map((faq, index) => {
							const isOpen = openIndex === index;
							const panelId = `faq-panel-${index}`;
							return (
								<div
									key={faq.q}
									data-motion="stagger-item"
									className="border-t first:border-t-0"
								>
									<button
										type="button"
										aria-expanded={isOpen}
										aria-controls={panelId}
										onClick={() => setOpenIndex(isOpen ? null : index)}
										className="flex min-h-16 w-full items-center justify-between gap-4 py-4 text-left text-[17px] font-medium transition-colors duration-150 hover:text-seal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
									>
										<span>{faq.q}</span>
										<Plus
											className={cn(
												"size-[18px] shrink-0 transition-transform duration-300",
												isOpen ? "rotate-45 text-seal" : "text-ink-3",
											)}
											aria-hidden="true"
										/>
									</button>
									<div id={panelId} data-open={isOpen} className="kl-faq-panel">
										<div className="overflow-hidden">
											<p className="max-w-[64ch] pr-8 pb-5 text-[15px] leading-relaxed text-ink-2">
												{faq.a}
											</p>
										</div>
									</div>
								</div>
							);
						})}
					</div>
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
			className="bg-[#111827] text-[#eef1f4] [--border:rgba(255,255,255,0.12)] dark:border-b dark:border-border dark:bg-[#131a24]"
		>
			<div className="frame px-5 max-[361px]:px-4 md:px-8">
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
						<p className="mt-3.5 text-[17px] text-[#c7d0da] tabular-nums">
							{subtitle}
						</p>
					</div>
					<div className="grid gap-1 md:flex md:flex-wrap md:gap-3">
						<Link
							to="/registro"
							search={{ redirect: primaryRedirect }}
							className={cn(
								buttonVariants({ size: "lg" }),
								"pressable h-12 bg-white text-base text-[#1e4f8f] hover:bg-[#e3ebf6] active:scale-[0.98] dark:bg-primary dark:text-primary-foreground dark:hover:bg-primary/90",
							)}
						>
							{primaryLabel}
							<ArrowRight aria-hidden="true" />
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
					<p className="text-[15px] text-[#c7d0da] lg:col-span-2">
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
