import { number } from "@/lib/format";
import { cn } from "@/lib/utils";

export type StatusFilterTabOption<T extends string> = {
	value: T;
	label: string;
	dot?: string;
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
	return (
		<div
			role="tablist"
			aria-label={ariaLabel}
			className="no-scrollbar flex gap-1 overflow-x-auto border-b px-3 py-2"
		>
			<button
				type="button"
				role="tab"
				aria-selected={selected.length === 0}
				onClick={() => onSelect([])}
				className={cn(
					"inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md px-3 text-[13px] font-medium transition-colors",
					selected.length === 0
						? "bg-secondary text-foreground"
						: "text-ink-3 hover:text-foreground",
				)}
			>
				{allLabel}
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
							"inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md px-3 text-[13px] font-medium transition-colors",
							active
								? "bg-secondary text-foreground"
								: "text-ink-3 hover:text-foreground",
						)}
					>
						{option.dot && (
							<span className={cn("size-2 rounded-full", option.dot)} />
						)}
						{option.label}
						{counts && (
							<span className="font-normal text-ink-3 tabular-nums">
								{number(counts[option.value] ?? 0)}
							</span>
						)}
					</button>
				);
			})}
		</div>
	);
}
