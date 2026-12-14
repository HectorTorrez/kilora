import { number } from "@/lib/format";
import { cn } from "@/lib/utils";

export type StatusFilterTabOption<T extends string> = {
	value: T;
	label: string;
	dot: string;
};

export function StatusFilterTabs<T extends string>({
	ariaLabel,
	allLabel = "Todas",
	options,
	selected,
	counts,
	onSelect,
}: {
	ariaLabel: string;
	allLabel?: string;
	options: ReadonlyArray<StatusFilterTabOption<T>>;
	selected: T[];
	counts?: Record<string, number>;
	onSelect: (values: T[]) => void;
}) {
	const totalCounts = counts
		? options.reduce((sum, option) => sum + (counts[option.value] ?? 0), 0)
		: undefined;

	return (
		<div
			role="tablist"
			aria-label={ariaLabel}
			className="flex gap-1.5 overflow-x-auto border-b px-4 py-2.5"
		>
			<button
				type="button"
				role="tab"
				aria-selected={selected.length === 0}
				onClick={() => onSelect([])}
				className={cn(
					"inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
					selected.length === 0
						? "border-seal bg-seal-soft text-seal"
						: "bg-card text-ink-2 hover:bg-secondary",
				)}
			>
				{allLabel}
				{totalCounts !== undefined && (
					<span className="font-mono text-[11px] opacity-80 tabular-nums">
						{number(totalCounts)}
					</span>
				)}
			</button>
			{options.map((option) => {
				const active = selected.length === 1 && selected[0] === option.value;
				return (
					<button
						key={option.value}
						type="button"
						role="tab"
						aria-selected={active}
						onClick={() => onSelect(active ? [] : [option.value])}
						className={cn(
							"inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
							active
								? "border-seal bg-seal-soft text-seal"
								: "bg-card text-ink-2 hover:bg-secondary",
						)}
					>
						<span className={cn("size-2 rounded-full", option.dot)} />
						{option.label}
						<span className="font-mono text-[11px] opacity-80 tabular-nums">
							{number(counts?.[option.value] ?? 0)}
						</span>
					</button>
				);
			})}
		</div>
	);
}
