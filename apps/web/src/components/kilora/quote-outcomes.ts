export const quoteOutcomes = {
	pendiente: { selected: "bg-secondary text-foreground", dot: "bg-ink-3" },
	acepto: { selected: "bg-ok-soft text-ok", dot: "bg-ok" },
	rechazo: { selected: "bg-warn-soft text-warn", dot: "bg-warn" },
	no_respondio: { selected: "bg-secondary text-foreground", dot: "bg-ink-3" },
} as const;

export type QuoteOutcome = keyof typeof quoteOutcomes;

export const outcomeDot = (outcome: QuoteOutcome) => quoteOutcomes[outcome].dot;
