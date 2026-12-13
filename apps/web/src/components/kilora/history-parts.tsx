import type { components } from "@kilora/contracts";
import { MapPin } from "lucide-react";
import { day, km as formatKm } from "@/lib/format";
import { isPartKey, type PartKey, partCatalog } from "@/lib/part-catalog";
import type { BodyType } from "@/lib/vehicle-plans";

type HistoryRecord = components["schemas"]["HistoryRecord"];

export function recordParts(record: HistoryRecord): PartKey[] {
	return [
		...new Set(record.items.map((i) => i.part).filter((p) => isPartKey(p))),
	];
}

export function HistoryPartsStrip({
	record,
	onOpen,
}: {
	record: HistoryRecord;
	bodyType?: BodyType | null;
	onOpen: (part: PartKey, record: HistoryRecord) => void;
}) {
	const parts = recordParts(record);
	if (!parts.length) return null;
	return (
		<div className="mt-2.5 flex flex-wrap gap-1.5">
			{parts.map((part) => (
				<button
					key={part}
					type="button"
					onClick={() => onOpen(part, record)}
					className="pressable inline-flex items-center gap-1.5 rounded-md border bg-muted/50 px-2.5 py-1 text-xs font-medium text-ink-2 transition-colors hover:border-seal/40 hover:bg-seal-soft/50 hover:text-seal dark:hover:border-primary/40 dark:hover:bg-accent/60 dark:hover:text-accent-foreground"
				>
					<MapPin className="size-3 shrink-0 text-seal" aria-hidden />
					<span>{partCatalog[part].label}</span>
					<span className="text-[11px] text-ink-3">· Ver ubicación</span>
				</button>
			))}
		</div>
	);
}

/** Cuándo se cambió esta pieza en el vehículo, del más reciente al más viejo. */
export function PartHistory({
	part,
	records,
}: {
	part: PartKey;
	records: HistoryRecord[];
}) {
	const changes = records
		.filter((r) => r.items.some((i) => i.part === part))
		.sort((a, b) => b.performed_on.localeCompare(a.performed_on));
	return (
		<div className="rounded-lg border p-3 text-sm">
			<p className="mb-2 text-[11px] font-bold tracking-wider text-seal uppercase">
				En tu vehículo
			</p>
			{changes.length === 0 ? (
				<p className="text-ink-3">Todavía no hay cambios registrados.</p>
			) : (
				<ol className="space-y-1.5">
					{changes.slice(0, 5).map((r, i) => (
						<li key={r.id} className="flex justify-between gap-3">
							<span
								className={
									i
										? "shrink-0 whitespace-nowrap text-ink-3 tabular-nums"
										: "shrink-0 whitespace-nowrap font-medium tabular-nums"
								}
							>
								{i === 0 ? "Último cambio · " : ""}
								{day(r.performed_on)}
							</span>
							<span className="min-w-0 text-right text-ink-3 tabular-nums wrap-anywhere">
								{[
									r.odometer_km != null ? formatKm(r.odometer_km) : null,
									r.workshop_name,
								]
									.filter(Boolean)
									.join(" · ")}
							</span>
						</li>
					))}
				</ol>
			)}
		</div>
	);
}
