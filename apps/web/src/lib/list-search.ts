const ISO_DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function parseDay(value: unknown): string | undefined {
	return typeof value === "string" && ISO_DAY_PATTERN.test(value)
		? value
		: undefined;
}

export function validatePaginatedSearch(search: Record<string, unknown>): {
	q?: string;
	pagina?: number;
} {
	const q =
		typeof search.q === "string" && search.q.trim() ? search.q : undefined;
	const rawPage = Number(search.pagina);
	const pagina = Number.isInteger(rawPage) && rawPage > 1 ? rawPage : undefined;
	return { q, pagina };
}

export type FilteredListSearch = {
	q?: string;
	estado?: string;
	desde?: string;
	hasta?: string;
	pagina?: number;
};

export function validateFilteredListSearch<T extends string>(
	search: Record<string, unknown>,
	allowedStatuses: readonly T[],
): FilteredListSearch {
	const { q, pagina } = validatePaginatedSearch(search);
	const allowed = new Set<string>(allowedStatuses);
	const values = String(search.estado ?? "")
		.split(",")
		.filter((value): value is T => allowed.has(value));
	return {
		q,
		estado: values.length ? values.join(",") : undefined,
		desde: parseDay(search.desde),
		hasta: parseDay(search.hasta),
		pagina,
	};
}
