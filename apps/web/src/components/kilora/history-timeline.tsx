import type { components } from "@kilora/contracts";
import { BadgeCheck, EyeOff, History as HistoryIcon, Lock } from "lucide-react";
import { useState } from "react";
import { HistoryItems } from "@/components/kilora/history-record";
import { ListPagination } from "@/components/kilora/list-pagination";
import { EmptyState } from "@/components/kilora/workshop-ui";
import { day, km, money, plural } from "@/lib/format";

type S = components["schemas"];
const TIMELINE_PAGE_SIZE = 25;

export function HistoryTimeline({
	records,
}: {
	records: S["HistoryRecord"][];
}) {
	const [page, setPage] = useState(1);
	if (!records.length)
		return (
			<EmptyState
				icon={HistoryIcon}
				title="Sin historial publicado"
				description="Al marcar una orden como lista, el servicio se publica acá de forma permanente."
			/>
		);
	const visibleRecords =
		records.length > TIMELINE_PAGE_SIZE
			? records.slice(
					(page - 1) * TIMELINE_PAGE_SIZE,
					page * TIMELINE_PAGE_SIZE,
				)
			: records;
	return (
		<div>
			<ol className="relative space-y-5 before:absolute before:top-2 before:bottom-2 before:left-[5px] before:w-px before:bg-line">
				{visibleRecords.map((r) => {
					const blind = r.source === "taller" && !r.workshop_name;
					return (
						<li key={r.id} className="relative min-w-0 pl-6 wrap-anywhere">
							<span
								className={
									blind
										? "absolute top-1.5 left-0 size-[11px] rounded-full border-2 border-ink-3 bg-card"
										: "absolute top-1.5 left-0 size-[11px] rounded-full border-2 border-seal bg-seal-soft"
								}
							/>
							<div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 font-mono text-[11.5px] text-ink-3 tabular-nums">
								<span>{day(r.performed_on)}</span>
								<span aria-hidden="true">·</span>
								<span>{km(r.odometer_km)}</span>
							</div>
							<p className="mt-1 min-w-0 text-[14px] font-semibold wrap-anywhere">
								{r.summary}
							</p>
							<p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-ink-3">
								{blind ? (
									<>
										<EyeOff className="size-3.5 shrink-0" />
										Otro taller · vista ciega, sin costos ni notas
									</>
								) : r.source === "propietario" ? (
									"Registrado por el propietario"
								) : (
									<>
										<span className="min-w-0 font-medium text-ink-2 wrap-anywhere">
											{r.workshop_name}
										</span>
										{r.workshop_verified_at && (
											<span className="inline-flex items-center gap-0.5 font-semibold text-seal">
												<BadgeCheck className="size-3.5 shrink-0" />
												Verificado
											</span>
										)}
									</>
								)}
							</p>
							<HistoryItems items={r.items} appearance="categorized" />
							{(r.total || r.internal_cost) && (
								<div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
									{r.total && (
										<span>
											Total{" "}
											<strong className="font-mono tabular-nums">
												{money(r.total)}
											</strong>
										</span>
									)}
									{r.internal_cost && (
										<span className="inline-flex items-center gap-1 text-ink-3 tabular-nums">
											<Lock className="size-3 shrink-0" />
											Costo interno {money(r.internal_cost)}
										</span>
									)}
								</div>
							)}
							{r.workshop_notes && (
								<p className="mt-2 min-w-0 text-xs text-ink-2 wrap-anywhere">
									<span className="font-medium">Notas:</span> {r.workshop_notes}
								</p>
							)}
							{r.internal_notes && (
								<p className="mt-1 inline-flex min-w-0 items-start gap-1 text-xs text-ink-3 wrap-anywhere">
									<Lock className="mt-0.5 size-3 shrink-0" />
									<span className="min-w-0 wrap-anywhere">
										{r.internal_notes}
									</span>
								</p>
							)}
							{!!r.corrections?.length && (
								<p className="mt-2 text-xs font-medium text-warn tabular-nums">
									{plural(
										r.corrections.length,
										"corrección registrada",
										"correcciones registradas",
									)}
								</p>
							)}
						</li>
					);
				})}
			</ol>
			{records.length > TIMELINE_PAGE_SIZE && (
				<ListPagination
					page={page}
					total={records.length}
					pageSize={TIMELINE_PAGE_SIZE}
					onPageChange={setPage}
					className="mt-5 rounded-xl border bg-card px-4"
				/>
			)}
		</div>
	);
}
