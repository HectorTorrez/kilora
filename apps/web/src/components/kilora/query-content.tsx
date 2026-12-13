import { RefreshCw } from "lucide-react";
import type { ReactNode } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function QueryContent({
	pending,
	error,
	empty,
	emptyState,
	loading,
	errorClassName,
	fetching,
	stale,
	onRetry,
	children,
}: {
	pending: boolean;
	error?: Error | null;
	empty: boolean;
	emptyState: ReactNode;
	loading?: ReactNode;
	errorClassName?: string;
	fetching?: boolean;
	stale?: boolean;
	onRetry?: () => void;
	children: ReactNode;
}) {
	if (pending)
		return (
			loading ?? (
				<div className="space-y-2 p-4">
					<Skeleton className="h-10" />
					<Skeleton className="h-10" />
					<Skeleton className="h-10" />
				</div>
			)
		);
	if (error)
		return (
			<Alert variant="destructive" className={errorClassName}>
				<AlertDescription className="flex flex-wrap items-center justify-between gap-2">
					<span>{error.message}</span>
					{onRetry && (
						<Button type="button" variant="outline" size="sm" onClick={onRetry}>
							Reintentar
						</Button>
					)}
				</AlertDescription>
			</Alert>
		);
	if (empty) return emptyState;
	return (
		<div className="relative">
			{(fetching || (stale && onRetry)) && (
				<div className="mb-2 flex items-center justify-end gap-2 text-xs text-ink-3">
					{fetching ? (
						<span className="inline-flex items-center gap-1.5">
							<RefreshCw className="size-3 animate-spin" />
							Actualizando…
						</span>
					) : (
						<button
							type="button"
							onClick={onRetry}
							className={cn(
								"inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs text-ink-3 transition-colors hover:bg-surface-2 hover:text-ink-1",
							)}
						>
							<RefreshCw className="size-3" />
							Datos previos · Actualizar
						</button>
					)}
				</div>
			)}
			<div className={cn(fetching && "opacity-75 transition-opacity")}>
				{children}
			</div>
		</div>
	);
}
