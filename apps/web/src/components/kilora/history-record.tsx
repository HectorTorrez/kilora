import type { components } from "@kilora/contracts";
import { money } from "@/lib/format";

export function HistoryItems({
	items,
}: {
	items: components["schemas"]["HistoryItem"][];
}) {
	if (!items.length) return null;
	const counts = new Map<string, number>();
	return (
		<ul className="mt-2.5 space-y-1 text-[13px]">
			{items.map((item) => {
				const base = `${item.description ?? ""}-${item.name ?? ""}-${item.brand ?? ""}-${item.category ?? ""}-${item.price ?? ""}`;
				const count = (counts.get(base) ?? 0) + 1;
				counts.set(base, count);
				return (
					<li
						key={`${base}-${count}`}
						className="flex items-start justify-between gap-4"
					>
						<span className="min-w-0 wrap-anywhere">
							{item.description || item.name}
							{item.brand && (
								<span className="ml-2 text-ink-3">{item.brand}</span>
							)}
						</span>
						{item.price && (
							<span className="shrink-0 whitespace-nowrap tabular-nums">
								{money(item.price)}
							</span>
						)}
					</li>
				);
			})}
		</ul>
	);
}
