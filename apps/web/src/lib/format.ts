import { formatPhoneNumberIntl } from "react-phone-number-input";
import { statusLabels } from "./domain";

export const TIME_ZONE = "America/El_Salvador";

const numberFormatter = new Intl.NumberFormat("es-SV");
const moneyFormatter = new Intl.NumberFormat("es-SV", {
	style: "currency",
	currency: "USD",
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

export const todayISO = () =>
	new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(new Date());

export const quoteCode = (num: number) => `COT-${String(num).padStart(4, "0")}`;

export const money = (value: number | string | null | undefined) => {
	if (value === null || value === undefined || value === "") return "—";
	const parsed = Number(value);
	return Number.isFinite(parsed) ? moneyFormatter.format(parsed) : "—";
};

export const date = (value: string) => {
	const parsed = new Date(value);
	if (!Number.isFinite(parsed.getTime())) return "—";
	return new Intl.DateTimeFormat("es-SV", {
		day: "numeric",
		month: "long",
		year: "numeric",
		timeZone: TIME_ZONE,
	}).format(parsed);
};

export const statusLabel = (status: keyof typeof statusLabels) =>
	statusLabels[status];

export const day = (value: string) => {
	const parsed = new Date(`${value.slice(0, 10)}T00:00:00Z`);
	if (!Number.isFinite(parsed.getTime())) return "—";
	return new Intl.DateTimeFormat("es-SV", {
		day: "numeric",
		month: "short",
		year: "numeric",
		timeZone: "UTC",
	}).format(parsed);
};

export const km = (value: number | string | null | undefined) => {
	if (value === null || value === undefined || value === "") return "—";
	const parsed = Number(value);
	return Number.isFinite(parsed) ? `${numberFormatter.format(parsed)} km` : "—";
};

export const plural = (n: number, one: string, many: string) =>
	`${numberFormatter.format(n)} ${n === 1 ? one : many}`;

export const phone = (value: string | null | undefined) =>
	value ? formatPhoneNumberIntl(value) || value : "";

export const shortDate = (value: string) => {
	const parsed = new Date(value);
	if (!Number.isFinite(parsed.getTime())) return "—";
	return new Intl.DateTimeFormat("es-SV", {
		day: "numeric",
		month: "short",
		year: "numeric",
		timeZone: TIME_ZONE,
	})
		.format(parsed)
		.replace(/\./g, "");
};
