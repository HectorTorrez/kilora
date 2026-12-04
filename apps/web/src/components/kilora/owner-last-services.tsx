import type { components } from "@kilora/contracts";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, History } from "lucide-react";
import { useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { day, km, plural } from "@/lib/format";
import { ownerMaintenanceQuery } from "@/lib/owner";
import { cn } from "@/lib/utils";

const featured = ["aceite", "frenos", "bateria"];

type Item = components["schemas"]["OwnerMaintenanceItem"];

export function OwnerLastServices({
	vehicleID,
	onAddService,
}: {
	vehicleID: string;
	onAddService: () => void;
}) {
	const plan = useQuery(ownerMaintenanceQuery(vehicleID));
	const [showOther, setShowOther] = useState(false);
	const items = [...(plan.data?.items ?? [])].sort((a, b) => {
		const rank = (category: string) =>
			featured.includes(category)
				? featured.indexOf(category)
				: featured.length;
		return (
			rank(a.category) - rank(b.category) ||
			a.label.localeCompare(b.label, "es")
		);
	});
	const featuredItems = items.filter((item) =>
		featured.includes(item.category),
	);
	const otherItems = items.filter((item) => !featured.includes(item.category));

	return (
		<Card className="gap-3 py-4 shadow-none sm:py-5">
			<CardHeader className="gap-1.5 px-4 sm:px-5">
				<div className="flex flex-wrap items-center justify-between gap-2">
					<h2 className="flex items-center gap-2 font-display text-lg font-bold sm:text-xl">
						<History
							className="size-4.5 shrink-0 text-seal sm:size-5"
							aria-hidden
						/>
						Últimos servicios por categoría
					</h2>
					{!plan.isPending && !plan.isError && otherItems.length > 0 && (
						<Button
							type="button"
							variant="ghost"
							size="sm"
							aria-expanded={showOther}
							onClick={() => setShowOther((prev) => !prev)}
							className="h-8 gap-1 px-2.5 text-xs text-ink-2"
						>
							{showOther
								? "Ocultar otras"
								: `Ver ${plural(otherItems.length, "categoría", "categorías")} más`}
							<ChevronDown
								aria-hidden
								className={cn(
									"size-3.5 transition-transform duration-150",
									showOther && "rotate-180",
								)}
							/>
						</Button>
					)}
				</div>
				<p className="text-xs text-ink-3 sm:text-sm">
					Última vez que se registró aceite, frenos o batería. Una revisión no
					implica reemplazo de la pieza.
				</p>
			</CardHeader>
			<CardContent className="px-4 sm:px-5">
				{plan.isPending ? (
					<Skeleton className="h-28" aria-label="Cargando últimos servicios…" />
				) : plan.isError ? (
					<Alert variant="destructive">
						<AlertDescription>
							No pudimos cargar los últimos servicios.{" "}
							<Button
								variant="link"
								loading={plan.isFetching}
								onClick={() => plan.refetch()}
							>
								Reintentar
							</Button>
						</AlertDescription>
					</Alert>
				) : (
					<>
						<dl className="grid gap-2.5 sm:grid-cols-3 sm:gap-3">
							{featuredItems.map((item) => (
								<LastService key={item.category} item={item} />
							))}
						</dl>
						{showOther && otherItems.length > 0 && (
							<dl className="mt-3 grid gap-2.5 border-t pt-3 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3 *:animate-in *:fade-in-0 *:slide-in-from-top-1 *:duration-200 *:ease-out *:fill-mode-both [&>:nth-child(2)]:[animation-delay:40ms] [&>:nth-child(3)]:[animation-delay:70ms] [&>:nth-child(n+4)]:[animation-delay:90ms]">
								{otherItems.map((item) => (
									<LastService key={item.category} item={item} />
								))}
							</dl>
						)}
						{items.every((item) => !item.last_performed_on) && (
							<Button
								className="mt-3"
								type="button"
								variant="outline"
								size="sm"
								onClick={onAddService}
							>
								Registrar mi último servicio
							</Button>
						)}
					</>
				)}
			</CardContent>
		</Card>
	);
}

function LastService({ item }: { item: Item }) {
	const urgent = item.status === "vencido" || item.status === "proximo";
	return (
		<div className="min-w-0 rounded-lg border border-transparent bg-muted/60 px-3.5 py-2.5 sm:p-3.5">
			<div className="flex items-center justify-between gap-2">
				<dt className="truncate text-sm font-semibold" title={item.label}>
					{item.label}
				</dt>
				{urgent ? (
					<Badge
						variant={item.status === "vencido" ? "destructive" : "secondary"}
						className={cn(
							"shrink-0 px-1.5 py-0 text-[10.5px]",
							item.status === "proximo" &&
								"border-warn/30 bg-warn-soft text-warn",
						)}
					>
						{item.status === "vencido" ? "Pendiente" : "Próximo"}
					</Badge>
				) : item.last_performed_on ? (
					<span className="shrink-0 whitespace-nowrap text-xs font-medium text-foreground tabular-nums sm:hidden">
						{day(item.last_performed_on)}
					</span>
				) : (
					<span className="shrink-0 whitespace-nowrap text-xs text-ink-3 sm:hidden">
						Sin registro
					</span>
				)}
			</div>
			<dd className="mt-1 space-y-0.5 text-sm sm:mt-1.5">
				{item.last_performed_on ? (
					<>
						<p className="hidden font-medium tabular-nums sm:block">
							{day(item.last_performed_on)}
						</p>
						<p className="font-mono text-xs text-ink-3 tabular-nums">
							{item.last_odometer_km != null
								? km(item.last_odometer_km)
								: "Sin kilometraje"}
						</p>
						<p
							className="line-clamp-1 break-words text-xs text-ink-2"
							title={item.last_summary ?? undefined}
						>
							{item.last_summary}
						</p>
					</>
				) : (
					<p className="hidden text-xs text-ink-3 sm:block">
						Sin servicio registrado
					</p>
				)}
			</dd>
		</div>
	);
}
