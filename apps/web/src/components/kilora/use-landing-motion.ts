import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { type RefObject, useRef } from "react";
import type { LandingAudience } from "@/lib/site";

if (typeof window !== "undefined") {
	gsap.registerPlugin(ScrollTrigger, useGSAP);
}

function formatKilometers(value: number) {
	return Math.round(value)
		.toString()
		.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

export function useLandingMotion(
	scopeRef: RefObject<HTMLElement | null>,
	audience: LandingAudience,
) {
	useGSAP(
		() => {
			const root = scopeRef.current;
			if (!root) return;

			const mm = gsap.matchMedia();
			mm.add("(prefers-reduced-motion: no-preference)", () => {
				const heroTimeline = gsap.timeline({
					defaults: { ease: "power3.out" },
				});

				const heroItems = root.querySelectorAll('[data-motion="hero-item"]');
				if (heroItems.length > 0) {
					heroTimeline.from(heroItems, {
						autoAlpha: 0,
						y: 18,
						duration: 0.65,
						stagger: 0.08,
						clearProps: "transform,opacity,visibility",
					});
				}

				const heroCard = root.querySelector('[data-motion="hero-card"]');
				if (heroCard) {
					heroTimeline.from(
						heroCard,
						{
							autoAlpha: 0,
							y: 24,
							scale: 0.985,
							duration: 0.75,
							clearProps: "transform,opacity,visibility",
						},
						"-=0.45",
					);
				}

				const heroCorners = root.querySelectorAll(
					'[data-motion="hero-corner"]',
				);
				if (heroCorners.length > 0) {
					heroTimeline.from(
						heroCorners,
						{
							autoAlpha: 0,
							scale: 0.65,
							duration: 0.4,
							stagger: 0.05,
							ease: "power2.out",
							clearProps: "transform,opacity,visibility",
						},
						"-=0.42",
					);
				}

				const odometer = root.querySelector<HTMLElement>(
					'[data-motion="odometer"]',
				);
				if (odometer) {
					const target = Number(odometer.dataset.target ?? "0");
					const start = Number(odometer.dataset.start ?? "0");
					if (target > 0) {
						const counter = { value: start };
						heroTimeline.to(
							counter,
							{
								value: target,
								duration: 1.15,
								ease: "power2.out",
								onUpdate: () => {
									odometer.textContent = formatKilometers(counter.value);
								},
							},
							"-=0.55",
						);
					}
				}

				const heroSpecs = root.querySelectorAll('[data-motion="hero-spec"]');
				if (heroSpecs.length > 0) {
					heroTimeline.from(
						heroSpecs,
						{
							autoAlpha: 0,
							y: 14,
							duration: 0.5,
							stagger: 0.07,
							ease: "power2.out",
							clearProps: "transform,opacity,visibility",
						},
						"-=0.75",
					);
				}

				const grids = root.querySelectorAll<HTMLElement>(
					'[data-motion="grid-parallax"]',
				);
				for (const grid of grids) {
					const trigger = grid.parentElement ?? grid;
					gsap.to(grid, {
						y: 44,
						ease: "none",
						scrollTrigger: {
							trigger,
							start: "top bottom",
							end: "bottom top",
							scrub: true,
						},
					});
				}

				const sectionHeads = root.querySelectorAll<HTMLElement>(
					'[data-motion="section-head"]',
				);
				for (const head of sectionHeads) {
					const items = head.querySelectorAll(
						'[data-motion="section-head-item"]',
					);
					if (items.length === 0) continue;
					gsap.from(items, {
						autoAlpha: 0,
						y: 18,
						duration: 0.6,
						stagger: 0.09,
						ease: "power3.out",
						clearProps: "transform,opacity,visibility",
						scrollTrigger: {
							trigger: head,
							start: "top 86%",
							once: true,
						},
					});
				}

				const staggerGroups = root.querySelectorAll<HTMLElement>(
					'[data-motion="stagger-group"]',
				);
				for (const group of staggerGroups) {
					const items = group.querySelectorAll('[data-motion="stagger-item"]');
					if (items.length === 0) continue;
					gsap.from(items, {
						autoAlpha: 0,
						y: 22,
						duration: 0.58,
						stagger: 0.075,
						ease: "power3.out",
						clearProps: "transform,opacity,visibility",
						scrollTrigger: {
							trigger: group,
							start: "top 86%",
							once: true,
						},
					});
				}

				const tables = root.querySelectorAll<HTMLElement>(
					'[data-motion="table-rows"]',
				);
				for (const table of tables) {
					const rows = table.querySelectorAll("tbody tr");
					if (rows.length === 0) continue;
					gsap.from(rows, {
						autoAlpha: 0,
						x: -14,
						duration: 0.45,
						stagger: 0.045,
						ease: "power2.out",
						clearProps: "transform,opacity,visibility",
						scrollTrigger: {
							trigger: table,
							start: "top 84%",
							once: true,
						},
					});
				}

				const rises = root.querySelectorAll<HTMLElement>(
					'[data-motion="rise"]',
				);
				for (const element of rises) {
					gsap.from(element, {
						autoAlpha: 0,
						y: 20,
						duration: 0.65,
						ease: "power3.out",
						clearProps: "transform,opacity,visibility",
						scrollTrigger: {
							trigger: element,
							start: "top 86%",
							once: true,
						},
					});
				}
			});
		},
		{ scope: scopeRef, dependencies: [audience], revertOnUpdate: true },
	);
}

export function usePreviewSwapMotion(
	containerRef: RefObject<HTMLElement | null>,
	triggerKey: string,
) {
	const hasMountedRef = useRef(false);

	useGSAP(
		() => {
			if (!hasMountedRef.current) {
				hasMountedRef.current = true;
				return;
			}

			const container = containerRef.current;
			if (!container) return;

			const mm = gsap.matchMedia();
			mm.add("(prefers-reduced-motion: no-preference)", () => {
				const swapItems = container.querySelectorAll(
					'[data-motion="swap-item"]',
				);
				if (swapItems.length > 0) {
					gsap.fromTo(
						swapItems,
						{ autoAlpha: 0, y: 6 },
						{
							autoAlpha: 1,
							y: 0,
							duration: 0.34,
							stagger: 0.035,
							ease: "power2.out",
							clearProps: "transform,opacity,visibility",
						},
					);
				}

				const badge = container.querySelector('[data-motion="swap-badge"]');
				if (badge) {
					gsap.fromTo(
						badge,
						{ scale: 0.94, autoAlpha: 0.7 },
						{
							scale: 1,
							autoAlpha: 1,
							duration: 0.28,
							ease: "power2.out",
							clearProps: "transform,opacity,visibility",
						},
					);
				}
			});
		},
		{ scope: containerRef, dependencies: [triggerKey] },
	);
}
