import { Badge } from "@/components/ui/badge";
import { quoteOutcomeActions, quoteOutcomeLabels } from "@/lib/domain";
import { date } from "@/lib/format";
import { cn } from "@/lib/utils";
import { type QuoteOutcome, quoteOutcomes } from "./quote-outcomes";

export function QuoteOutcomeBadge({
	outcome,
	className,
}: {
	outcome: QuoteOutcome;
	className?: string;
}) {
	const item = quoteOutcomes[outcome];
	return (
		<Badge
			variant="secondary"
			className={cn(
				"inline-flex items-center rounded-full px-2 py-0.5 text-[11.5px] font-semibold whitespace-nowrap",
				item.className,
				className,
			)}
		>
			{quoteOutcomeLabels[outcome]}
		</Badge>
	);
}

export function QuoteOutcomePicker({
	value,
	markedAt,
	pending,
	onChange,
}: {
	value: QuoteOutcome;
	markedAt?: string | null;
	pending?: boolean;
	onChange: (value: Exclude<QuoteOutcome, "pendiente">) => void;
}) {
	return (
		<div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-md bg-secondary/50 p-3">
			<span className="text-[13px] font-medium">
				¿Qué respondió el cliente?
			</span>
			<fieldset className="inline-flex max-w-full flex-wrap rounded-md border bg-card p-0.5">
				<legend className="sr-only">Respuesta del cliente</legend>
				{quoteOutcomeActions.map(([option, label]) => (
					<button
						key={option}
						type="button"
						aria-pressed={value === option}
						disabled={pending}
						onClick={() => onChange(option)}
						className={cn(
							"rounded px-2.5 py-1 text-[12.5px] font-medium whitespace-nowrap text-ink-3 hover:text-foreground disabled:opacity-60",
							value === option && quoteOutcomes[option].className,
						)}
					>
						{label}
					</button>
				))}
			</fieldset>
			{markedAt && value !== "pendiente" ? (
				<span className="text-[11.5px] text-ink-3">
					Marcado el {date(markedAt)}
				</span>
			) : null}
		</div>
	);
}
