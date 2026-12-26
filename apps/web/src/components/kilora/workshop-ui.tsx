import type { components } from "@kilora/contracts";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, CircleHelp, Copy, type LucideIcon } from "lucide-react";
import { Fragment, type ReactNode, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { statusLabel } from "@/lib/format";
import { cn } from "@/lib/utils";
import { orderDot } from "./order-status";

type S = components["schemas"];

export function BackLink({
	children,
	className,
	...props
}: Omit<React.ComponentProps<typeof Link>, "children"> & {
	children: ReactNode;
}) {
	return (
		<Link
			{...props}
			className={cn(
				"inline-flex items-center gap-1 text-[13px] font-medium rounded-sm text-ink-3 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring print:hidden",
				className as string,
			)}
		>
			<ArrowLeft className="size-3.5" aria-hidden="true" />
			{children}
		</Link>
	);
}

export function PageHeader({
	back,
	title,
	badges,
	description,
	actions,
	className,
}: {
	back?: ReactNode;
	title: ReactNode;
	badges?: ReactNode;
	description?: ReactNode;
	actions?: ReactNode;
	className?: string;
}) {
	return (
		<header className={cn("space-y-3", className)}>
			{back}
			<div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
				<div className="min-w-0 flex-1">
					<div className="flex flex-wrap items-center gap-x-3 gap-y-2">
						<h1 className="flex min-w-0 flex-wrap items-center gap-3 font-display text-2xl leading-tight font-bold tracking-tight text-balance wrap-anywhere sm:text-[28px]">
							{title}
						</h1>
						{badges}
					</div>
					{description && (
						<div className="mt-2 text-sm leading-relaxed text-pretty text-ink-3">
							{description}
						</div>
					)}
				</div>
				{actions && (
					<div className="flex shrink-0 flex-wrap-reverse gap-2 *:grow sm:flex-wrap sm:*:grow-0 [&>[data-size=icon]]:grow-0">
						{actions}
					</div>
				)}
			</div>
		</header>
	);
}

export function PageBody({
	children,
	className,
}: {
	children: ReactNode;
	className?: string;
}) {
	return (
		<main
			className={cn(
				"mx-auto w-full max-w-7xl min-w-0 space-y-5 px-4 pt-5 pb-24 sm:px-6 lg:space-y-6 lg:px-8 lg:py-6",
				className,
			)}
		>
			{children}
		</main>
	);
}

export function ListToolbar({ children }: { children: ReactNode }) {
	return (
		<div className="flex flex-wrap items-center gap-2 border-b px-4 py-3 [&>*]:max-w-full">
			{children}
		</div>
	);
}

export function Missing({ children = "—" }: { children?: ReactNode }) {
	return <span className="font-sans font-normal text-ink-3">{children}</span>;
}

const isBlank = (value: ReactNode) =>
	value === null ||
	value === undefined ||
	value === false ||
	value === "" ||
	value === "—";

export function DetailList({
	items,
	className,
}: {
	items: {
		label: ReactNode;
		value: ReactNode;
		mono?: boolean;
		empty?: ReactNode;
	}[];
	className?: string;
}) {
	const counts = new Map<string, number>();
	return (
		<dl
			className={cn(
				"grid grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] gap-x-4 gap-y-2.5 text-[13px]",
				className,
			)}
		>
			{items.map((item) => {
				const base =
					typeof item.label === "string" || typeof item.label === "number"
						? String(item.label)
						: "detail";
				const count = (counts.get(base) ?? 0) + 1;
				counts.set(base, count);
				return (
					<Fragment key={`${base}-${count}`}>
						<dt className="text-ink-3">{item.label}</dt>
						<dd
							className={cn(
								"min-w-0 text-right font-medium wrap-anywhere",
								item.mono && "font-mono font-normal tabular-nums",
							)}
						>
							{isBlank(item.value) ? (
								<Missing>{item.empty}</Missing>
							) : (
								item.value
							)}
						</dd>
					</Fragment>
				);
			})}
		</dl>
	);
}

export function CopyField({ value, label }: { value: string; label: string }) {
	const [copying, setCopying] = useState(false);
	return (
		<div className="flex gap-2">
			<Input
				readOnly
				value={value}
				aria-label={label}
				className="min-w-0 flex-1 font-mono text-xs"
				onFocus={(event) => event.currentTarget.select()}
			/>
			<Button
				type="button"
				variant="outline"
				className="shrink-0"
				loading={copying}
				onClick={async () => {
					setCopying(true);
					try {
						await navigator.clipboard.writeText(value);
						toast.success("Enlace copiado");
					} catch {
						toast.error("No pudimos copiar el enlace. Intenta de nuevo.");
					} finally {
						setCopying(false);
					}
				}}
			>
				<Copy className="size-4" />
				Copiar
			</Button>
		</div>
	);
}

export function OrderStatusBadge({
	status,
	className,
}: {
	status: S["WorkOrderStatus"];
	className?: string;
}) {
	return (
		<span
			className={cn(
				"inline-flex items-center gap-1.5 text-[13px] whitespace-nowrap",
				className,
			)}
		>
			<span
				aria-hidden="true"
				className={cn("size-2 rounded-full", orderDot(status))}
			/>
			{statusLabel(status)}
		</span>
	);
}

const vehicleCopy: Record<S["VehicleStatus"], string> = {
	provisional: "Sin vincular",
	vinculado: "Vinculado",
	archivado: "Archivado",
};

export function VehicleStatusText({ status }: { status: S["VehicleStatus"] }) {
	return (
		<span className="text-[13px] whitespace-nowrap">{vehicleCopy[status]}</span>
	);
}

export function Plate({
	value,
	className,
}: {
	value: string | null | undefined;
	className?: string;
}) {
	return (
		<span
			className={cn(
				"inline-flex shrink-0 items-center rounded border border-foreground/15 bg-card px-1.5 py-0.5 font-mono text-[12.5px] font-semibold tracking-wider whitespace-nowrap",
				!value &&
					"border-transparent bg-transparent px-0 font-sans font-normal tracking-normal text-ink-3",
				className,
			)}
		>
			{value || "Sin placa"}
		</span>
	);
}

export function EmptyState({
	icon: Icon,
	title,
	description,
	action,
	compact = false,
}: {
	icon: LucideIcon;
	title: string;
	description?: string;
	action?: ReactNode;
	compact?: boolean;
}) {
	if (compact) {
		return (
			<div className="px-4 py-5 sm:px-5">
				<p className="text-sm font-semibold">{title}</p>
				{description && (
					<p className="mt-0.5 text-[13px] leading-relaxed text-pretty text-ink-3">
						{description}
					</p>
				)}
				{action && <div className="mt-3">{action}</div>}
			</div>
		);
	}
	return (
		<div className="flex flex-col items-center px-6 py-14 text-center sm:py-16">
			<div className="grid size-11 place-items-center rounded-full bg-secondary text-ink-3">
				<Icon className="size-5" aria-hidden="true" />
			</div>
			<p className="mt-4 font-semibold">{title}</p>
			{description && (
				<p className="mt-2 max-w-sm text-sm leading-relaxed text-pretty text-ink-3">
					{description}
				</p>
			)}
			{action && <div className="mt-5">{action}</div>}
		</div>
	);
}

export function HelpTip({ text }: { text: string }) {
	const [open, setOpen] = useState(false);
	return (
		<Tooltip open={open} onOpenChange={setOpen}>
			<TooltipTrigger asChild>
				<button
					type="button"
					aria-label="Más información"
					className="inline-grid size-6 shrink-0 place-items-center rounded-full text-ink-3 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
					onPointerDown={(event) => event.preventDefault()}
					onClick={(event) => {
						event.preventDefault();
						setOpen(true);
					}}
				>
					<CircleHelp className="size-3.5" aria-hidden="true" />
				</button>
			</TooltipTrigger>
			<TooltipContent className="max-w-64 font-normal">{text}</TooltipContent>
		</Tooltip>
	);
}

export function SectionCard({
	id,
	title,
	help,
	actions,
	children,
	className,
	bodyClassName,
}: {
	id?: string;
	title: ReactNode;
	help?: string;
	actions?: ReactNode;
	children: ReactNode;
	className?: string;
	bodyClassName?: string;
}) {
	return (
		<Card
			id={id}
			className={cn("gap-0 overflow-hidden py-0 shadow-none", className)}
		>
			<div className="flex min-h-14 flex-wrap items-center justify-between gap-3 border-b px-4 py-3 sm:px-5">
				<div className="min-w-min flex-1">
					{" "}
					<h2 className="flex items-center gap-1 text-sm leading-snug font-semibold">
						{title}
						{help && <HelpTip text={help} />}
					</h2>
				</div>
				{actions && (
					<div className="flex max-w-full flex-wrap items-center gap-2">
						{actions}
					</div>
				)}
			</div>
			<div className={cn("p-4 sm:p-5", bodyClassName)}>{children}</div>
		</Card>
	);
}
