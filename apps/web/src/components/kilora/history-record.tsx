import type { components } from "@kilora/contracts";
import { categoryLabels } from "@/lib/domain";
import { money } from "@/lib/format";

export function HistoryItems({
	items,
	appearance = "plain",
}: {
	items: components["schemas"]["HistoryItem"][];
	appearance?: "plain" | "categorized";
}) {
	const categorized = appearance === "categorized";
	if (!items.length) return null;
	const counts = new Map<string, number>();
	return (
		<ul
			className={
				categorized
					? "mt-2.5 divide-y rounded-md border bg-background/50 text-[13px]"
					: "mt-3 space-y-1"
			}
		>
			{items.map((item) => {
				const base = `${item.description ?? ""}-${item.name ?? ""}-${item.brand ?? ""}-${item.category ?? ""}-${item.price ?? ""}`;
				const count = (counts.get(base) ?? 0) + 1;
				counts.set(base, count);
				return (
					<li
						key={`${base}-${count}`}
						className={
							categorized
								? "flex items-start justify-between gap-3 px-3 py-1.5"
								: "flex items-start justify-between gap-4 text-sm"
						}
					>
						<span className="min-w-0 wrap-anywhere">
							{categorized ? item.description || item.name : item.description}
							{item.brand && (
								<span className="ml-1 text-ink-3">· {item.brand}</span>
							)}
							{categorized && item.category && (
								<span className="ml-2 inline-block whitespace-nowrap rounded bg-secondary px-1.5 py-px text-[10.5px] font-medium text-ink-2">
									{categoryLabels[item.category]}
								</span>
							)}
						</span>
						{(!categorized || item.price) && (
							<span
								className={
									categorized
										? "shrink-0 whitespace-nowrap font-mono text-xs tabular-nums"
										: "shrink-0 whitespace-nowrap font-mono tabular-nums"
								}
							>
								{item.price && money(item.price)}
							</span>
						)}
					</li>
				);
			})}
		</ul>
	);
}
