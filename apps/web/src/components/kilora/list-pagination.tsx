import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { number } from "@/lib/format";
import { LIST_PAGE_SIZE } from "@/lib/pagination";
import { cn } from "@/lib/utils";

function shouldHidePagination(
	alwaysVisible: boolean,
	page: number,
	total: number | undefined,
	pageSize: number,
) {
	return !alwaysVisible && page === 1 && (total ?? 0) <= pageSize;
}

function formatPaginationSummary(
	total: number | undefined,
	page: number,
	pageSize: number,
) {
	if (total === undefined) return null;
	const first = total === 0 ? 0 : (page - 1) * pageSize + 1;
	const last = Math.min(page * pageSize, total);
	const range = first <= last ? `${number(first)}–${number(last)}` : "0";

	return `${range} de ${number(total)}`;
}

export function ListPagination({
	page,
	total,
	onPageChange,
	pending = false,
	pageSize = LIST_PAGE_SIZE,
	alwaysVisible = false,
	className,
}: {
	page: number;
	total: number | undefined;
	onPageChange: (page: number) => void;
	pending?: boolean;
	pageSize?: number;
	alwaysVisible?: boolean;
	className?: string;
}) {
	const pages = Math.max(1, Math.ceil((total ?? 0) / pageSize));
	if (shouldHidePagination(alwaysVisible, page, total, pageSize)) return null;
	const summary = formatPaginationSummary(total, page, pageSize);

	return (
		<nav
			aria-busy={pending}
			aria-label="Paginación"
			className={cn(
				"flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3",
				className,
			)}
		>
			<p className="text-xs text-ink-3 tabular-nums" aria-live="polite">
				{summary}
			</p>
			<div className="flex flex-wrap items-center gap-2">
				<Button
					variant="outline"
					size="sm"
					disabled={pending || page <= 1}
					onClick={() => onPageChange(Math.min(page - 1, pages))}
				>
					<ChevronLeft className="size-4" /> Anterior
				</Button>

				<Button
					variant="outline"
					size="sm"
					disabled={pending || page >= pages}
					onClick={() => onPageChange(page + 1)}
				>
					Siguiente <ChevronRight className="size-4" />
				</Button>
			</div>
		</nav>
	);
}
