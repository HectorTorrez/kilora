import { statusLabels } from "./domain";

export const TIME_ZONE = "America/El_Salvador";

const numberFormatter = new Intl.NumberFormat("es-SV");
const moneyFormatter = new Intl.NumberFormat("es-SV", {
	style: "currency",
	currency: "USD",
});
const todayISOFormatter = new Intl.DateTimeFormat("en-CA", {
	timeZone: TIME_ZONE,
});
const dateFormatter = new Intl.DateTimeFormat("es-SV", {
	day: "numeric",
	month: "long",
	year: "numeric",
	timeZone: TIME_ZONE,
});
const dayFormatter = new Intl.DateTimeFormat("es-SV", {
	day: "numeric",
	month: "short",
	year: "numeric",
	timeZone: "UTC",
});
const shortDateFormatter = new Intl.DateTimeFormat("es-SV", {
	day: "numeric",
	month: "short",
	year: "numeric",
	timeZone: TIME_ZONE,
});
const graphemeSegmenter =
	typeof Intl !== "undefined" && "Segmenter" in Intl
		? new Intl.Segmenter("es", { granularity: "grapheme" })
		: null;
const NAME_SUFFIXES = new Set(["jr", "jr.", "sr", "sr.", "ii", "iii", "iv"]);

function firstGrapheme(word: string): string {
	if (graphemeSegmenter) {
		for (const part of graphemeSegmenter.segment(word)) {
			return part.segment;
		}
		return "";
	}
	return Array.from(word)[0] ?? "";
}

export function initials(name: string | null | undefined): string {
	const raw = (name ?? "").trim();
	if (!raw) return "?";
	const words = raw.split(/\s+/).filter(Boolean);
	const filtered = words.filter((w, i) =>
		i === 0 ? true : !NAME_SUFFIXES.has(w.toLowerCase()),
	);
	const list = filtered.length > 0 ? filtered : words;
	const picked =
		list.length === 1 ? [list[0]] : [list[0], list[list.length - 1]];
	const result = picked
		.map((w) => firstGrapheme(w).toLocaleUpperCase("es-SV"))
		.join("");
	return result || "?";
}

export const number = (value: number | string | null | undefined) => {
	if (value === null || value === undefined || value === "") return "—";
	const parsed = Number(value);
	return Number.isFinite(parsed) ? numberFormatter.format(parsed) : "—";
};

export const todayISO = () => todayISOFormatter.format(new Date());

export const quoteCode = (num: number) => `COT-${String(num).padStart(4, "0")}`;

export const money = (value: number | string | null | undefined) => {
	if (value === null || value === undefined || value === "") return "—";
	const parsed = Number(value);
	return Number.isFinite(parsed) ? moneyFormatter.format(parsed) : "—";
};

export const date = (value: string) => {
	const parsed = new Date(value);
	if (!Number.isFinite(parsed.getTime())) return "—";
	return dateFormatter.format(parsed);
};

export const statusLabel = (status: keyof typeof statusLabels) =>
	statusLabels[status];

export const day = (value: string) => {
	const parsed = new Date(`${value.slice(0, 10)}T00:00:00Z`);
	if (!Number.isFinite(parsed.getTime())) return "—";
	return dayFormatter.format(parsed);
};

export const km = (value: number | string | null | undefined) => {
	if (value === null || value === undefined || value === "") return "—";
	const parsed = Number(value);
	return Number.isFinite(parsed) ? `${numberFormatter.format(parsed)} km` : "—";
};

export const plural = (n: number, one: string, many: string) =>
	`${numberFormatter.format(n)} ${n === 1 ? one : many}`;

export const phone = (value: string | null | undefined) => {
	if (!value) return "";
	const digits = value.replace(/\D/g, "");
	if (value.startsWith("+503") && digits.length === 11) {
		return `+503 ${digits.slice(3, 7)} ${digits.slice(7)}`;
	}
	if (value.startsWith("+1") && digits.length === 11) {
		return `+1 ${digits.slice(1, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
	}
	if (value.startsWith("+") && digits.length >= 10 && digits.length <= 15) {
		const ccLen = digits.length > 11 ? 3 : 2;
		const cc = digits.slice(0, ccLen);
		const rest = digits.slice(ccLen);
		return `+${cc} ${rest.replace(/(\d{4})(?=\d)/g, "$1 ").trim()}`;
	}
	if (digits.length === 8) {
		return `${digits.slice(0, 4)} ${digits.slice(4)}`;
	}
	return value;
};

export const shortDate = (value: string) => {
	const parsed = new Date(value);
	if (!Number.isFinite(parsed.getTime())) return "—";
	return shortDateFormatter.format(parsed).replace(/\./g, "");
};
