import { type RefObject, useEffect, useRef } from "react";
import type { LandingAudience } from "@/lib/site";

type GsapModules = {
	gsap: typeof import("gsap").default;
	ScrollTrigger: typeof import("gsap/ScrollTrigger").ScrollTrigger;
};

let gsapPromise: Promise<GsapModules> | null = null;

function loadGsap(): Promise<GsapModules> {
	if (!gsapPromise) {
		gsapPromise = Promise.all([
			import("gsap"),
			import("gsap/ScrollTrigger"),
		]).then(([gsapModule, scrollTriggerModule]) => {
			const gsap = gsapModule.default;
			const { ScrollTrigger } = scrollTriggerModule;
			gsap.registerPlugin(ScrollTrigger);
			return { gsap, ScrollTrigger };
		});
	}
	return gsapPromise;
}

function prefersReducedMotion() {
	return (
		typeof window === "undefined" ||
		window.matchMedia("(prefers-reduced-motion: reduce)").matches
	);
}

function scheduleAfterPaint(callback: () => void) {
	if (typeof window === "undefined") return () => {};
	if ("requestIdleCallback" in window) {
		const id = window.requestIdleCallback(callback, { timeout: 600 });
		return () => window.cancelIdleCallback(id);
	}
	const id = globalThis.setTimeout(callback, 120);
	return () => globalThis.clearTimeout(id);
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
	useEffect(() => {
		if (!audience || prefersReducedMotion()) return;
		const root = scopeRef.current;
		if (!root) return;

		let cancelled = false;
		let revertContext: (() => void) | undefined;

		const cancelSchedule = scheduleAfterPaint(() => {
			void loadGsap().then(({ gsap, ScrollTrigger }) => {
				if (cancelled || !scopeRef.current) return;

				const ctx = gsap.context(() => {
					const odometer = root.querySelector<HTMLElement>(
						'[data-motion="odometer"]',
					);
					if (odometer) {
						const target = Number(odometer.dataset.target ?? "0");
						const start = Number(odometer.dataset.start ?? "0");
						if (target > 0) {
							const counter = { value: start };
							gsap.to(counter, {
								value: target,
								duration: 1.05,
								ease: "power2.out",
								onUpdate: () => {
									odometer.textContent = formatKilometers(counter.value);
								},
							});
						}
					}

					const viewportCutoff = window.innerHeight * 0.92;
					const belowFold = (elements: NodeListOf<HTMLElement>) =>
						Array.from(elements).filter(
							(el) => el.getBoundingClientRect().top > viewportCutoff,
						);

					const revealTargets = belowFold(
						root.querySelectorAll<HTMLElement>(
							'[data-motion="section-head-item"], [data-motion="stagger-item"], [data-motion="rise"]',
						),
					);
					if (revealTargets.length > 0) {
						gsap.set(revealTargets, { autoAlpha: 0, y: 18 });
						ScrollTrigger.batch(revealTargets, {
							start: "top 88%",
							once: true,
							onEnter: (batch) => {
								gsap.to(batch, {
									autoAlpha: 1,
									y: 0,
									duration: 0.55,
									stagger: 0.06,
									ease: "power3.out",
									overwrite: true,
									clearProps: "transform,opacity,visibility",
								});
							},
						});
					}

					const tableRows = belowFold(
						root.querySelectorAll<HTMLElement>(
							'[data-motion="table-rows"] tbody tr',
						),
					);
					if (tableRows.length > 0) {
						gsap.set(tableRows, { autoAlpha: 0, x: -12 });
						ScrollTrigger.batch(tableRows, {
							start: "top 88%",
							once: true,
							onEnter: (batch) => {
								gsap.to(batch, {
									autoAlpha: 1,
									x: 0,
									duration: 0.42,
									stagger: 0.04,
									ease: "power2.out",
									overwrite: true,
									clearProps: "transform,opacity,visibility",
								});
							},
						});
					}
				}, root);

				revertContext = () => ctx.revert();
			});
		});

		return () => {
			cancelled = true;
			cancelSchedule();
			revertContext?.();
		};
	}, [scopeRef, audience]);
}

export function usePreviewSwapMotion(
	containerRef: RefObject<HTMLElement | null>,
	triggerKey: string,
) {
	const hasMountedRef = useRef(false);

	useEffect(() => {
		if (!hasMountedRef.current) {
			hasMountedRef.current = true;
			return;
		}
		if (!triggerKey || prefersReducedMotion()) return;

		const container = containerRef.current;
		if (!container) return;

		let cancelled = false;
		let revertContext: (() => void) | undefined;

		void loadGsap().then(({ gsap }) => {
			if (cancelled || !containerRef.current) return;

			const ctx = gsap.context(() => {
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
							duration: 0.32,
							stagger: 0.03,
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
							duration: 0.26,
							ease: "power2.out",
							clearProps: "transform,opacity,visibility",
						},
					);
				}
			}, container);

			revertContext = () => ctx.revert();
		});

		return () => {
			cancelled = true;
			revertContext?.();
		};
	}, [containerRef, triggerKey]);
}
