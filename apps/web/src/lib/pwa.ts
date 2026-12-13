import { useSyncExternalStore } from "react";

type InstallChoice = { outcome: "accepted" | "dismissed"; platform: string };

type BeforeInstallPromptEvent = Event & {
	prompt: () => Promise<void>;
	userChoice: Promise<InstallChoice>;
};

export type InstallSupport = "prompt" | "ios" | "installed" | "unavailable";

export function canOfferInstall(support: InstallSupport) {
	return support === "prompt" || support === "ios";
}

const dismissedKey = "kilora:install-offer-dismissed";
const listeners = new Set<() => void>();
let deferredPrompt: BeforeInstallPromptEvent | null = null;
let installedThisSession = false;
let started = false;

function notify() {
	for (const listener of listeners) listener();
}

function isStandalone(): boolean {
	const navigatorWithStandalone = navigator as Navigator & {
		standalone?: boolean;
	};
	return (
		window.matchMedia("(display-mode: standalone)").matches ||
		navigatorWithStandalone.standalone === true
	);
}

function isIOS(): boolean {
	const { userAgent, maxTouchPoints } = navigator;
	return (
		/iPhone|iPad|iPod/.test(userAgent) ||
		(/Macintosh/.test(userAgent) && maxTouchPoints > 1)
	);
}

export function startPwa() {
	if (started || typeof window === "undefined") return;
	started = true;
	window.addEventListener("beforeinstallprompt", (event) => {
		event.preventDefault();
		deferredPrompt = event as BeforeInstallPromptEvent;
		notify();
	});
	window.addEventListener("appinstalled", () => {
		deferredPrompt = null;
		installedThisSession = true;
		notify();
	});
	if (import.meta.env.PROD && "serviceWorker" in navigator) {
		const register = () => {
			navigator.serviceWorker.register("/sw.js").catch(() => undefined);
		};
		if (document.readyState === "complete") register();
		else window.addEventListener("load", register, { once: true });
	}
}

function installSupport(): InstallSupport {
	if (installedThisSession || isStandalone()) return "installed";
	if (deferredPrompt) return "prompt";
	if (isIOS()) return "ios";
	return "unavailable";
}

function subscribe(listener: () => void) {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}

export function useInstallSupport(): InstallSupport {
	return useSyncExternalStore(
		subscribe,
		installSupport,
		() => "unavailable" as const,
	);
}

export async function promptInstall(): Promise<boolean> {
	const event = deferredPrompt;
	if (!event) return false;
	deferredPrompt = null;
	notify();
	await event.prompt();
	const choice = await event.userChoice;
	return choice.outcome === "accepted";
}

export function installOfferDismissed(): boolean {
	try {
		return window.localStorage.getItem(dismissedKey) === "1";
	} catch {
		return false;
	}
}

export function dismissInstallOffer() {
	try {
		window.localStorage.setItem(dismissedKey, "1");
	} catch {
		return;
	}
}
