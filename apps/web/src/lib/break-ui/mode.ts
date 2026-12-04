export type BreakUiMode = "demo" | "worst" | "empty" | "one" | "huge";

export const BREAK_UI_MODES: ReadonlyArray<{
	value: BreakUiMode;
	label: string;
}> = [
	{ value: "demo", label: "Demo" },
	{ value: "worst", label: "Worst case" },
	{ value: "empty", label: "Empty" },
	{ value: "one", label: "One" },
	{ value: "huge", label: "1,000 rows" },
];

const QUERY_PARAM = "data";
const STORAGE_KEY = "kilora.break_ui.mode";
const VALID_MODES = new Set<string>(BREAK_UI_MODES.map((m) => m.value));

const listeners = new Set<() => void>();

function isBreakUiMode(value: string | null): value is BreakUiMode {
	return value !== null && VALID_MODES.has(value);
}

function readModeFromLocation(): BreakUiMode | null {
	if (typeof window === "undefined") return null;
	const param = new URLSearchParams(window.location.search).get(QUERY_PARAM);
	return isBreakUiMode(param) ? param : null;
}

function readModeFromStorage(): BreakUiMode {
	if (typeof window === "undefined") return "demo";
	try {
		const stored = window.sessionStorage.getItem(STORAGE_KEY);
		return isBreakUiMode(stored) ? stored : "demo";
	} catch {
		return "demo";
	}
}

function writeModeToStorage(mode: BreakUiMode) {
	if (typeof window === "undefined") return;
	try {
		if (mode === "demo") {
			window.sessionStorage.removeItem(STORAGE_KEY);
		} else {
			window.sessionStorage.setItem(STORAGE_KEY, mode);
		}
	} catch {}
}

let currentMode: BreakUiMode = readModeFromLocation() ?? readModeFromStorage();

if (typeof window !== "undefined") {
	const urlMode = readModeFromLocation();
	if (urlMode) {
		writeModeToStorage(urlMode);
	}
	window.addEventListener("popstate", () => {
		const next = readModeFromLocation() ?? readModeFromStorage();
		if (next !== currentMode) {
			currentMode = next;
			for (const listener of listeners) listener();
		}
	});
}

export function getBreakUiMode(): BreakUiMode {
	if (typeof window === "undefined") return "demo";
	const fromUrl = readModeFromLocation();
	if (fromUrl && fromUrl !== currentMode) {
		currentMode = fromUrl;
		writeModeToStorage(fromUrl);
	}
	return currentMode;
}

export function setBreakUiMode(mode: BreakUiMode) {
	if (typeof window === "undefined") return;
	currentMode = mode;
	writeModeToStorage(mode);
	const url = new URL(window.location.href);
	if (mode === "demo") {
		url.searchParams.delete(QUERY_PARAM);
	} else {
		url.searchParams.set(QUERY_PARAM, mode);
	}
	window.history.replaceState(window.history.state, "", url.toString());
	for (const listener of listeners) listener();
}

export function subscribeBreakUiMode(listener: () => void) {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}
