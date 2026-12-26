import { Check, ListFilter, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export type FacetOption<T extends string> = {
	value: T;
	label: string;
	count?: number;
};

export function FacetFilter<T extends string>({
	label,
	options,
	selected,
	onChange,
	multiple = true,
}: {
	label: string;
	options: FacetOption<T>[];
	selected: T[];
	onChange: (value: T[]) => void;
	multiple?: boolean;
}) {
	const selectedSet = new Set(selected);
	const chosen = options.filter((o) => selectedSet.has(o.value));
	const toggle = (value: T) => {
		if (!multiple) return onChange(selectedSet.has(value) ? [] : [value]);
		onChange(
			selectedSet.has(value)
				? selected.filter((v) => v !== value)
				: [...selected, value],
		);
	};
	return (
		<Popover>
			<PopoverTrigger asChild>
				<Button
					variant="outline"
					className={cn(
						"h-10 gap-2 font-normal",
						!chosen.length && "text-ink-2",
					)}
				>
					<ListFilter className="size-4" />
					<span className="font-medium">{label}</span>
					{chosen.length > 0 && (
						<span className="max-w-48 truncate text-ink-2">
							{chosen.length > 2
								? `${chosen.length} elegidos`
								: chosen.map((o) => o.label).join(", ")}
						</span>
					)}
				</Button>
			</PopoverTrigger>
			<PopoverContent align="start" className="w-60 p-1">
				<p className="px-2 pt-1.5 pb-1 text-xs font-medium text-ink-3">
					{multiple ? `Filtrar por ${label.toLowerCase()}` : label}
				</p>
				<ul aria-label={label}>
					{options.map((o) => {
						const on = selectedSet.has(o.value);
						return (
							<li key={o.value}>
								<button
									type="button"
									aria-pressed={on}
									onClick={() => toggle(o.value)}
									className="flex w-full items-center gap-2.5 rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
								>
									<span
										className={cn(
											"grid size-4 shrink-0 place-items-center border border-input",
											multiple ? "rounded-[4px]" : "rounded-full",
											on && "border-seal bg-seal text-primary-foreground",
										)}
									>
										{on && <Check className="size-3" />}
									</span>

									<span className="flex-1 truncate">{o.label}</span>
									{o.count !== undefined && (
										<span className="text-xs text-ink-3 tabular-nums">
											{o.count}
										</span>
									)}
								</button>
							</li>
						);
					})}
				</ul>
				{chosen.length > 0 && (
					<>
						<div className="my-1 h-px bg-border" />
						<button
							type="button"
							onClick={() => onChange([])}
							className="w-full rounded-sm px-2 py-1.5 text-center text-sm hover:bg-accent"
						>
							Limpiar filtro
						</button>
					</>
				)}
			</PopoverContent>
		</Popover>
	);
}

export function ClearFilters({
	show,
	onClear,
}: {
	show: boolean;
	onClear: () => void;
}) {
	return (
		<Button
			variant="ghost"
			className={cn("h-10 px-3 text-ink-2", !show && "invisible")}
			onClick={onClear}
			aria-hidden={!show}
			tabIndex={show ? undefined : -1}
		>
			Limpiar
			<X className="size-4" />
		</Button>
	);
}
