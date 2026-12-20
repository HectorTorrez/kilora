import {
	type RefObject,
	useEffect,
	useRef,
	useState,
	useSyncExternalStore,
} from "react";
import type { LandingAudience } from "@/lib/site";

const POWER3_OUT = "cubic-bezier(0.22, 1, 0.36, 1)";
const POWER2_OUT = "cubic-bezier(0.25, 1, 0.5, 1)";
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeToReducedMotion(onChange: () => void) {
	const query = window.matchMedia(REDUCED_MOTION_QUERY);
	query.addEventListener("change", onChange);
	return () => query.removeEventListener("change", onChange);
}

export function usePrefersReducedMotion() {
	return useSyncExternalStore(
		subscribeToReducedMotion,
		() => window.matchMedia(REDUCED_MOTION_QUERY).matches,
		() => false,
	);
}

export function useInView<T extends Element>(threshold = 0.25) {
	const ref = useRef<T>(null);
	const [inView, setInView] = useState(false);

	useEffect(() => {
		const element = ref.current;
		if (!element) return;
		if (typeof IntersectionObserver === "undefined") {
			setInView(true);
			return;
		}
		const observer = new IntersectionObserver(
			([entry]) => {
				if (entry?.isIntersecting) {
					setInView(true);
					observer.disconnect();
				}
			},
			{ threshold },
		);
		observer.observe(element);
		return () => observer.disconnect();
	}, [threshold]);

	return [ref, inView] as const;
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

function animateOdometer(
	element: HTMLElement,
	start: number,
	target: number,
	durationMs: number,
) {
	let frameId = 0;
	let startTime: number | null = null;
	const delta = target - start;

	const tick = (now: number) => {
		if (startTime === null) startTime = now;
		const progress = Math.min(1, (now - startTime) / durationMs);
		const eased = 1 - (1 - progress) * (1 - progress);
		element.textContent = formatKilometers(start + delta * eased);
		if (progress < 1) {
			frameId = window.requestAnimationFrame(tick);
		}
	};

	frameId = window.requestAnimationFrame(tick);
	return () => window.cancelAnimationFrame(frameId);
}

function observeBatchReveal(
	elements: HTMLElement[],
	{
		fromTransform,
		duration,
		stagger,
		easing,
	}: {
		fromTransform: string;
		duration: number;
		stagger: number;
		easing: string;
	},
) {
	if (elements.length === 0) return () => {};

	const animations: Animation[] = [];
	const hidden = new Set(elements);

	for (const el of elements) {
		el.style.opacity = "0";
		el.style.transform = fromTransform;
	}

	const reveal = (batch: HTMLElement[]) => {
		batch.forEach((el, index) => {
			if (!hidden.has(el)) return;
			hidden.delete(el);
			el.style.opacity = "";
			el.style.transform = "";
			if (typeof el.animate === "function") {
				const anim = el.animate(
					[
						{ opacity: 0, transform: fromTransform },
						{ opacity: 1, transform: "translate3d(0, 0, 0)" },
					],
					{
						duration,
						delay: index * stagger,
						easing,
						fill: "backwards",
					},
				);
				animations.push(anim);
			}
		});
	};

	if (typeof IntersectionObserver === "undefined") {
		reveal(elements);
		return () => {
			for (const anim of animations) anim.cancel();
		};
	}

	const observer = new IntersectionObserver(
		(entries) => {
			const entering: HTMLElement[] = [];
			for (const entry of entries) {
				if (entry.isIntersecting) {
					const target = entry.target as HTMLElement;
					entering.push(target);
					observer.unobserve(target);
				}
			}
			if (entering.length > 0) reveal(entering);
		},
		{ rootMargin: "0px 0px -12% 0px", threshold: 0.01 },
	);

	for (const el of elements) observer.observe(el);

	return () => {
		observer.disconnect();
		for (const anim of animations) anim.cancel();
		for (const el of hidden) {
			el.style.opacity = "";
			el.style.transform = "";
		}
	};
}

export function useLandingMotion(
	scopeRef: RefObject<HTMLElement | null>,
	audience: LandingAudience,
) {
	useEffect(() => {
		if (!audience || prefersReducedMotion()) return;
		const root = scopeRef.current;
		if (!root) return;

		const cleanups: (() => void)[] = [];

		const cancelSchedule = scheduleAfterPaint(() => {
			if (!scopeRef.current) return;

			const odometer = root.querySelector<HTMLElement>(
				'[data-motion="odometer"]',
			);
			if (odometer) {
				const target = Number(odometer.dataset.target ?? "0");
				const start = Number(odometer.dataset.start ?? "0");
				if (target > 0) {
					cleanups.push(animateOdometer(odometer, start, target, 1050));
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
			cleanups.push(
				observeBatchReveal(revealTargets, {
					fromTransform: "translate3d(0, 18px, 0)",
					duration: 550,
					stagger: 60,
					easing: POWER3_OUT,
				}),
			);

			const tableRows = belowFold(
				root.querySelectorAll<HTMLElement>(
					'[data-motion="table-rows"] tbody tr',
				),
			);
			cleanups.push(
				observeBatchReveal(tableRows, {
					fromTransform: "translate3d(-12px, 0, 0)",
					duration: 420,
					stagger: 40,
					easing: POWER2_OUT,
				}),
			);
		});

		return () => {
			cancelSchedule();
			for (const cleanup of cleanups) cleanup();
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

		const animations: Animation[] = [];

		const swapItems = container.querySelectorAll<HTMLElement>(
			'[data-motion="swap-item"]',
		);
		swapItems.forEach((el, index) => {
			if (typeof el.animate !== "function") return;
			animations.push(
				el.animate(
					[
						{ opacity: 0, transform: "translate3d(0, 6px, 0)" },
						{ opacity: 1, transform: "translate3d(0, 0, 0)" },
					],
					{
						duration: 320,
						delay: index * 30,
						easing: POWER2_OUT,
						fill: "backwards",
					},
				),
			);
		});

		const badge = container.querySelector<HTMLElement>(
			'[data-motion="swap-badge"]',
		);
		if (badge && typeof badge.animate === "function") {
			animations.push(
				badge.animate(
					[
						{ opacity: 0.7, transform: "scale(0.94)" },
						{ opacity: 1, transform: "scale(1)" },
					],
					{
						duration: 260,
						easing: POWER2_OUT,
						fill: "backwards",
					},
				),
			);
		}

		return () => {
			for (const anim of animations) anim.cancel();
		};
	}, [containerRef, triggerKey]);
}
