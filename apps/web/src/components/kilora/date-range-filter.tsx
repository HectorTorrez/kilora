import {
	endOfMonth,
	format,
	isValid,
	parse,
	startOfMonth,
	startOfYear,
	subDays,
	subMonths,
} from "date-fns";
import { es } from "date-fns/locale";
import { CalendarDays, X } from "lucide-react";
import { useEffect, useState } from "react";
import type { DateRange as PickerRange } from "react-day-picker";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { todayISO } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Rango de fechas en formato AAAA-MM-DD; ambos extremos son inclusivos. */
export type DateRange = { from?: string; to?: string };

const ISO = "yyyy-MM-dd";
const toDate = (value?: string) => {
	if (!value) return undefined;
	const date = parse(value, ISO, new Date());
	return isValid(date) ? date : undefined;
};
const toISO = (date: Date) => format(date, ISO);
const label = (value: string) =>
	format(toDate(value) ?? new Date(), "d MMM yyyy", { locale: es }).replace(
		".",
		"",
	);

function presets(): { label: string; range: Required<DateRange> }[] {
	const today = toDate(todayISO()) ?? new Date();
	const lastMonth = subMonths(today, 1);
	return [
		{ label: "Hoy", range: { from: toISO(today), to: toISO(today) } },
		{
			label: "Ayer",
			range: { from: toISO(subDays(today, 1)), to: toISO(subDays(today, 1)) },
		},
		{
			label: "Últimos 7 días",
			range: { from: toISO(subDays(today, 6)), to: toISO(today) },
		},
		{
			label: "Últimos 30 días",
			range: { from: toISO(subDays(today, 29)), to: toISO(today) },
		},
		{
			label: "Este mes",
			range: { from: toISO(startOfMonth(today)), to: toISO(today) },
		},
		{
			label: "Mes pasado",
			range: {
				from: toISO(startOfMonth(lastMonth)),
				to: toISO(endOfMonth(lastMonth)),
			},
		},
		{
			label: "Este año",
			range: { from: toISO(startOfYear(today)), to: toISO(today) },
		},
	];
}

function describeRange({ from, to }: DateRange) {
	if (from && to)
		return from === to ? label(from) : `${label(from)} – ${label(to)}`;
	if (from) return `Desde ${label(from)}`;
	if (to) return `Hasta ${label(to)}`;
	return "";
}

function describeDraft(draft?: PickerRange) {
	if (!draft?.from) return "Elegí la fecha inicial y la final";
	if (!draft.to) return "Elegí la fecha final";
	return describeRange({ from: toISO(draft.from), to: toISO(draft.to) });
}

function defaultCalendarMonth(
	twoMonths: boolean,
	selected: PickerRange | undefined,
	today: Date,
) {
	const anchor = selected?.from ?? today;
	return twoMonths ? subMonths(anchor, 1) : anchor;
}

function DateRangeTrigger({
	title,
	value,
	active,
}: {
	title: string;
	value: DateRange;
	active: boolean;
}) {
	return (
		<Button
			variant="outline"
			className={cn(
				"h-10 gap-2 font-normal",
				!active && "border-dashed text-ink-2",
			)}
		>
			<CalendarDays className="size-4" />
			<span className="font-medium">{title}</span>
			{active && (
				<>
					<span className="h-4 w-px bg-border" aria-hidden="true" />
					<span className="rounded bg-seal-soft px-1.5 text-xs font-semibold text-seal">
						{describeRange(value)}
					</span>
				</>
			)}
		</Button>
	);
}

function DateRangePresets({
	options,
	value,
	onApply,
}: {
	options: { label: string; range: Required<DateRange> }[];
	value: DateRange;
	onApply: (range: DateRange) => void;
}) {
	return (
		<ul className="flex flex-wrap gap-1.5 border-b p-2.5 md:flex-col md:flex-nowrap md:gap-1 md:border-r md:border-b-0 md:p-2">
			{options.map((preset) => {
				const on =
					value.from === preset.range.from && value.to === preset.range.to;
				return (
					<li key={preset.label}>
						<button
							type="button"
							aria-pressed={on}
							onClick={() => onApply(preset.range)}
							className={cn(
								"rounded-md bg-secondary/70 px-2 py-1 text-left text-xs whitespace-nowrap transition-colors hover:bg-accent md:w-full md:rounded-sm md:bg-transparent md:px-2.5 md:py-1.5 md:text-sm",
								on && "bg-seal-soft font-medium text-seal md:bg-seal-soft",
							)}
						>
							{preset.label}
						</button>
					</li>
				);
			})}
		</ul>
	);
}

function DateRangeFooter({
	draft,
	active,
	onApply,
}: {
	draft: PickerRange | undefined;
	active: boolean;
	onApply: (range: DateRange) => void;
}) {
	const applyDraft = () => {
		if (!draft?.from) return;
		onApply({
			from: toISO(draft.from),
			to: toISO(draft.to ?? draft.from),
		});
	};

	return (
		<div className="flex flex-wrap items-center justify-between gap-2 border-t px-3 py-2">
			<p className="text-xs text-ink-3">{describeDraft(draft)}</p>
			<div className="flex shrink-0 gap-2">
				{draft?.from && (
					<Button size="sm" onClick={applyDraft}>
						Aplicar
					</Button>
				)}
				{active && (
					<Button size="sm" variant="ghost" onClick={() => onApply({})}>
						<X className="size-3.5" />
						Quitar
					</Button>
				)}
			</div>
		</div>
	);
}

export function DateRangeFilter({
	label: title,
	value,
	onChange,
}: {
	label: string;
	value: DateRange;
	onChange: (value: DateRange) => void;
}) {
	const [open, setOpen] = useState(false);
	const [draft, setDraft] = useState<PickerRange | undefined>();
	const [twoMonths, setTwoMonths] = useState(false);
	useEffect(() => {
		const mq = window.matchMedia("(min-width: 768px)");
		const sync = () => setTwoMonths(mq.matches);
		sync();
		mq.addEventListener("change", sync);
		return () => mq.removeEventListener("change", sync);
	}, []);
	const active = !!(value.from || value.to);
	const options = presets();
	const today = toDate(todayISO()) ?? new Date();
	const apply = (range: DateRange) => {
		onChange(range);
		setOpen(false);
	};
	const committedRange = active
		? { from: toDate(value.from), to: toDate(value.to) }
		: undefined;
	const selected: PickerRange | undefined = draft ?? committedRange;

	const handleSelect = (range: PickerRange | undefined) => {
		setDraft(range);
		if (range?.from && range.to && draft?.from) {
			apply({ from: toISO(range.from), to: toISO(range.to) });
		}
	};

	return (
		<Popover
			open={open}
			onOpenChange={(next) => {
				setOpen(next);
				setDraft(undefined);
			}}
		>
			<PopoverTrigger asChild>
				<DateRangeTrigger title={title} value={value} active={active} />
			</PopoverTrigger>
			<PopoverContent
				align="start"
				collisionPadding={8}
				className="max-h-(--radix-popover-content-available-height) w-[min(calc(100vw-1rem),20rem)] max-w-[calc(100vw-1rem)] overflow-x-hidden overflow-y-auto p-0 md:w-auto"
			>
				<div className="flex flex-col md:flex-row">
					<DateRangePresets options={options} value={value} onApply={apply} />
					<div className="min-w-0">
						<Calendar
							key={twoMonths ? "two" : "one"}
							mode="range"
							locale={es}
							numberOfMonths={twoMonths ? 2 : 1}
							defaultMonth={defaultCalendarMonth(twoMonths, selected, today)}
							disabled={{ after: today }}
							endMonth={today}
							selected={selected}
							className="w-full md:w-fit"
							onSelect={handleSelect}
						/>
						<DateRangeFooter draft={draft} active={active} onApply={apply} />
					</div>
				</div>
			</PopoverContent>
		</Popover>
	);
}
