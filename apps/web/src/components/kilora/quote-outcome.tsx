import { quoteOutcomeActions, quoteOutcomeLabels } from "@/lib/domain";
import { date } from "@/lib/format";
import { cn } from "@/lib/utils";
import { outcomeDot, type QuoteOutcome, quoteOutcomes } from "./quote-outcomes";

export function QuoteOutcomeBadge({
	outcome,
	className,
}: {
	outcome: QuoteOutcome;
	className?: string;
}) {
	return (
		<span
			className={cn(
				"inline-flex items-center gap-1.5 text-[13px] whitespace-nowrap",
				className,
			)}
		>
			<span
				aria-hidden="true"
				className={cn("size-2 rounded-full", outcomeDot(outcome))}
			/>
			{quoteOutcomeLabels[outcome]}
		</span>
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
		<div className="flex flex-wrap items-center gap-x-3 gap-y-2">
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
							value === option && quoteOutcomes[option].selected,
						)}
					>
						{label}
					</button>
				))}
			</fieldset>
			{markedAt && value !== "pendiente" ? (
				<span className="text-xs text-ink-3">Marcado el {date(markedAt)}</span>
			) : null}
		</div>
	);
}
