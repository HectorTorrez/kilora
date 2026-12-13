export const quoteOutcomes = {
	pendiente: {
		className: "bg-secondary text-ink-2",
		dot: "bg-ink-3",
	},
	acepto: { className: "bg-ok-soft text-ok", dot: "bg-ok" },
	rechazo: {
		className: "bg-warn-soft text-warn",
		dot: "bg-warn",
	},
	no_respondio: {
		className: "bg-secondary text-ink-2",
		dot: "bg-ink-3",
	},
} as const;

export type QuoteOutcome = keyof typeof quoteOutcomes;

export const outcomeDot = (outcome: QuoteOutcome) => quoteOutcomes[outcome].dot;
