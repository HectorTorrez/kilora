import { zodResolver } from "@hookform/resolvers/zod";
import type { components } from "@kilora/contracts";
import type { QueryClient } from "@tanstack/react-query";
import { ArrowDownToLine, Link2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { useWorkshopMutation } from "@/features/taller/mutation";
import { orderActions, orderQuery } from "@/features/taller/orders";
import { api, unwrap } from "@/lib/api";
import { date, money, number, plural } from "@/lib/format";
import { formatCents, lineCents } from "@/lib/money";
import { queryKeys } from "@/lib/query-keys";
import { AIQuoteMessage, type Shared } from "./ai-quote-message";
import { ConfirmDialog } from "./form-dialog";
import {
	blankQuoteItem,
	quoteItemPayload,
	quoteItemsSchema,
	quoteItemValues,
} from "./quote-items";
import { QuoteItemsFields } from "./quote-items-fields";
import { QuoteOutcomeBadge, QuoteOutcomePicker } from "./quote-outcome";
import { WhatsAppNotification } from "./whatsapp-notification";
import { CopyField, SectionCard } from "./workshop-ui";

type S = components["schemas"];

function normalizeLabel(value: string) {
	return value.trim().toLowerCase().replace(/\s+/g, " ");
}

function keyedQuoteItems(items: S["QuoteItem"][]) {
	const counts = new Map<string, number>();
	return items.map((item) => {
		const base = `${item.kind}-${item.description}-${item.brand ?? ""}-${item.quantity}-${item.unit_price}`;
		const count = (counts.get(base) ?? 0) + 1;
		counts.set(base, count);
		return { item, key: `${base}-${count}` };
	});
}

type TransferPlan = {
	labor: S["QuoteItem"][];
	parts: S["QuoteItem"][];
	skipped: number;
};

type OrderActions = ReturnType<typeof orderActions>;

function buildTransferPlan(
	items: S["QuoteItem"][],
	jobs: S["WorkOrderDetail"]["jobs"],
): TransferPlan {
	const existingJobs = new Set(jobs.map((j) => normalizeLabel(j.description)));
	const existingParts = new Set(
		jobs.flatMap((j) => j.parts.map((p) => normalizeLabel(p.name))),
	);
	const labor: S["QuoteItem"][] = [];
	const parts: S["QuoteItem"][] = [];
	let skipped = 0;
	for (const item of items) {
		const key = normalizeLabel(item.description);
		if (item.kind === "mano_de_obra") {
			if (existingJobs.has(key)) {
				skipped += 1;
			} else {
				existingJobs.add(key);
				labor.push(item);
			}
		} else if (existingParts.has(key)) {
			skipped += 1;
		} else {
			existingParts.add(key);
			parts.push(item);
		}
	}
	return { labor, parts, skipped };
}

async function executeQuoteTransfer(
	actions: OrderActions,
	initialJobID: string,
	plan: TransferPlan,
) {
	let targetJobID = initialJobID;
	const createdJobs = await Promise.all(
		plan.labor.map((item) =>
			actions.job({
				description: item.description,
				labor_price: formatCents(
					lineCents(String(item.quantity), String(item.unit_price)),
				),
				part: item.part ?? null,
			}),
		),
	);
	if (!targetJobID && createdJobs[0]) targetJobID = createdJobs[0].id;
	if (plan.parts.length > 0) {
		if (!targetJobID) {
			const container = await actions.job({
				description: "Repuestos de cotización",
				labor_price: "0",
				part: null,
			});
			targetJobID = container.id;
		}
		const jobID = targetJobID;
		await Promise.all(
			plan.parts.map((item) =>
				actions.part({
					jobID,
					body: {
						name: item.description,
						brand: item.brand ?? null,
						quantity: String(item.quantity),
						unit_price: String(item.unit_price),
					},
				}),
			),
		);
	}
	return {
		jobsAdded: plan.labor.length,
		partsAdded: plan.parts.length,
		skipped: plan.skipped,
	};
}

function formatTransferDescription(plan: TransferPlan) {
	const summary = [
		plan.labor.length > 0 &&
			`${plural(plan.labor.length, "trabajo", "trabajos")} de mano de obra`,
		plan.parts.length > 0 && plural(plan.parts.length, "repuesto", "repuestos"),
	]
		.filter(Boolean)
		.join(" y ");
	const skippedSuffix =
		plan.skipped === 0
			? ""
			: plan.skipped === 1
				? " Se omitirá 1 que ya existe."
				: ` Se omitirán ${number(plan.skipped)} que ya existen.`;
	return `Se agregarán ${summary} a esta orden.${skippedSuffix}`;
}

function formatTransferSuccessMessage({
	jobsAdded,
	partsAdded,
	skipped,
}: {
	jobsAdded: number;
	partsAdded: number;
	skipped: number;
}) {
	const added = [
		jobsAdded > 0 && plural(jobsAdded, "trabajo", "trabajos"),
		partsAdded > 0 && plural(partsAdded, "repuesto", "repuestos"),
	]
		.filter(Boolean)
		.join(" y ");
	return skipped > 0
		? `Se pasaron ${added} (${number(skipped)} ya existían).`
		: `Se pasaron ${added} a la orden.`;
}

function ReadOnlyQuoteView({
	quote,
	comparison,
}: {
	quote: S["WorkOrderDetail"]["quote"];
	comparison: S["WorkOrderDetail"]["quote_comparison"];
}) {
	return (
		<div className="space-y-4">
			{!quote ? (
				<p className="text-[13px] text-ink-3">
					Esta orden no tiene cotización.
				</p>
			) : (
				<>
					<ul className="divide-y">
						{keyedQuoteItems(quote.items).map(({ item, key }) => (
							<li
								key={key}
								className="flex items-start justify-between gap-3 py-2.5 text-[13px] first:pt-0"
							>
								<div className="min-w-0 flex-1">
									<p className="font-medium wrap-anywhere">
										{item.description}
										{item.brand && (
											<span className="ml-2 font-normal text-ink-3">
												{item.brand}
											</span>
										)}
									</p>
									<p className="mt-0.5 flex gap-3 text-xs text-ink-3 tabular-nums">
										<span>
											{item.kind === "repuesto" ? "Repuesto" : "Mano de obra"}
										</span>
										<span>
											{number(item.quantity)} × {money(item.unit_price)}
										</span>
									</p>
								</div>
								<span className="shrink-0 tabular-nums">
									{money(
										formatCents(
											lineCents(String(item.quantity), String(item.unit_price)),
										),
									)}
								</span>
							</li>
						))}
					</ul>
					<div className="flex items-baseline justify-between border-t pt-3">
						<span className="text-[13px] font-medium text-ink-2">
							Total cotizado
						</span>
						<span className="font-display text-lg font-bold tabular-nums">
							{money(quote.total)}
						</span>
					</div>
					<div className="flex flex-wrap items-center gap-2 text-xs text-ink-3">
						<span>Respuesta del cliente:</span>
						<QuoteOutcomeBadge outcome={quote.outcome} />
						{quote.outcome_at && quote.outcome !== "pendiente" && (
							<span>{date(quote.outcome_at)}</span>
						)}
					</div>
				</>
			)}
			{comparison && <QuoteComparison dl={comparison} />}
		</div>
	);
}

function QuoteActionButtons({
	workshopID,
	orderID,
	hasQuote,
	hasQuoteItems,
	isDirty,
	quotePending,
	sharePending,
	transferPending,
	onSave,
	onShare,
	onShareAsync,
	onShared,
	onRequestTransfer,
}: {
	workshopID: string;
	orderID: string;
	hasQuote: boolean;
	hasQuoteItems: boolean;

	isDirty: boolean;
	quotePending: boolean;
	sharePending: boolean;
	transferPending: boolean;
	onSave: () => void;
	onShare: () => void;
	onShareAsync: () => Promise<Shared>;
	onShared: (shared: Shared) => void;
	onRequestTransfer: () => void;
}) {
	const shareBlocked = !hasQuote || isDirty;

	return (
		<div className="flex flex-wrap gap-2">
			<Button
				variant={isDirty ? "default" : "outline"}
				loading={quotePending}
				loadingLabel="Guardando…"
				disabled={quotePending || (hasQuote && !isDirty)}
				onClick={onSave}
			>
				Guardar cotización
			</Button>
			<Button
				variant="outline"
				loading={sharePending}
				disabled={shareBlocked || sharePending}
				title={
					shareBlocked ? "Guarda la cotización antes de compartirla" : undefined
				}
				onClick={onShare}
			>
				<Link2 className="size-4" /> Crear enlace
			</Button>
			<AIQuoteMessage
				disabled={shareBlocked}
				disabledReason="Guarda la cotización antes de compartirla"
				generate={async () =>
					unwrap(
						await api.POST(
							"/api/v1/workshops/{workshopID}/work-orders/{orderID}/quote/ai/message",
							{ params: { path: { workshopID, orderID } } },
						),
					)
				}
				share={onShareAsync}
				onShared={onShared}
			/>
			{hasQuoteItems && (
				<Button
					type="button"
					variant="outline"
					loading={transferPending}
					disabled={isDirty || transferPending}
					title={
						isDirty
							? "Guarda la cotización antes de pasarla a trabajos"
							: undefined
					}
					onClick={onRequestTransfer}
				>
					<ArrowDownToLine className="size-4" />
					Pasar a trabajos
				</Button>
			)}
		</div>
	);
}

function TransferItemsDialog({
	open,
	onOpenChange,
	plan,
	pending,
	onConfirm,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	plan: TransferPlan;
	pending: boolean;
	onConfirm: () => void;
}) {
	return (
		<ConfirmDialog
			open={open}
			onOpenChange={onOpenChange}
			title="¿Pasar la cotización a trabajos?"
			description={formatTransferDescription(plan)}
			confirmLabel="Pasar a trabajos"
			pending={pending}
			onConfirm={onConfirm}
		/>
	);
}

export function OrderQuoteCard({
	workshopID,
	order,
	vehicle,
	canWrite = true,
	locked = false,
}: {
	workshopID: string;
	order: S["WorkOrderDetail"];
	vehicle?: string;
	canWrite?: boolean;
	locked?: boolean;
}) {
	const readOnly = locked || !canWrite;
	const actions = orderActions(workshopID, order.id);
	const quoteInvalidations = [queryKeys.workshop.order(workshopID, order.id)];
	const applyQuote = (
		qc: QueryClient,
		_variables: unknown,
		saved: S["Quote"],
	) =>
		qc.setQueryData(orderQuery(workshopID, order.id).queryKey, (current) =>
			current ? { ...current, quote: saved } : current,
		);
	const quote = useWorkshopMutation(workshopID, actions.quote, {
		invalidate: quoteInvalidations,
		apply: applyQuote,
	});
	const share = useWorkshopMutation(workshopID, actions.share, {
		invalidate: quoteInvalidations,
		background: true,
	});
	const outcome = useWorkshopMutation(workshopID, actions.outcome, {
		invalidate: quoteInvalidations,
		apply: applyQuote,
	});
	const transfer = useWorkshopMutation(workshopID, (plan: TransferPlan) =>
		executeQuoteTransfer(actions, order.jobs[0]?.id ?? "", plan),
	);
	const form = useForm({
		mode: "onChange",
		resolver: zodResolver(z.object({ items: quoteItemsSchema })),
		defaultValues: {
			items: order.quote?.items.map(quoteItemValues) ?? [blankQuoteItem("0")],
		},
	});
	const {
		reset,
		formState: { isDirty },
	} = form;
	const [shared, setShared] = useState<Shared | null>(null);
	const [transferOpen, setTransferOpen] = useState(false);

	useEffect(() => {
		if (order.quote && !isDirty) {
			reset({ items: order.quote.items.map(quoteItemValues) });
		}
	}, [order.quote, reset, isDirty]);

	const transferPlan = useMemo(
		() => buildTransferPlan(order.quote?.items ?? [], order.jobs),
		[order.quote?.items, order.jobs],
	);

	const hasQuoteItems = Boolean(order.quote && order.quote.items.length > 0);
	const hasTransferableItems =
		transferPlan.labor.length > 0 || transferPlan.parts.length > 0;
	const cmp = order.quote_comparison;

	const handleSave = form.handleSubmit(({ items }) =>
		quote.mutate(
			{ items: items.map(quoteItemPayload) },
			{
				onSuccess: (saved) => {
					reset({ items: saved.items.map(quoteItemValues) });
					toast.success("Cotización guardada");
				},
			},
		),
	);

	const handleShare = async () => {
		try {
			const result = await share.mutateAsync();
			setShared(result);
		} catch {}
	};

	const handleRequestTransfer = () => {
		if (!hasTransferableItems) {
			toast.info("Todo lo cotizado ya está en trabajos y repuestos.");
			return;
		}
		setTransferOpen(true);
	};

	const handleConfirmTransfer = () =>
		transfer.mutate(transferPlan, {
			onSuccess: (result) => {
				setTransferOpen(false);
				toast.success(formatTransferSuccessMessage(result));
			},
		});

	return (
		<SectionCard title="Cotización">
			{readOnly ? (
				<ReadOnlyQuoteView quote={order.quote} comparison={cmp} />
			) : (
				<Form {...form}>
					<div className="space-y-4">
						<QuoteItemsFields
							initialUnitPrice="0"
							workshopID={workshopID}
							vehicle={vehicle}
						/>
						<QuoteActionButtons
							workshopID={workshopID}
							orderID={order.id}
							hasQuote={Boolean(order.quote)}
							hasQuoteItems={hasQuoteItems}
							isDirty={isDirty}
							quotePending={quote.isPending}
							sharePending={share.isPending}
							transferPending={transfer.isPending}
							onSave={handleSave}
							onShare={() => void handleShare()}
							onShareAsync={() => share.mutateAsync()}
							onShared={setShared}
							onRequestTransfer={handleRequestTransfer}
						/>
						{shared && (
							<div className="space-y-3">
								<CopyField value={shared.url} label="Enlace de la cotización" />
								<WhatsAppNotification
									workshopID={workshopID}
									url={shared.url}
									whatsAppURL={shared.whatsapp_url}
									kind="quote"
								/>
							</div>
						)}
						{order.quote?.shared_at && (
							<p className="text-xs text-ink-3">
								Compartida el {date(order.quote.shared_at)}. El enlace vence a
								los 15 días.
							</p>
						)}
						{order.quote && (
							<div className="space-y-2 border-t pt-4">
								<p className="text-[13px] font-medium">Respuesta del cliente</p>
								<QuoteOutcomePicker
									value={order.quote.outcome}
									markedAt={order.quote.outcome_at}
									pending={outcome.isPending}
									onChange={(value) => outcome.mutate({ outcome: value })}
								/>
							</div>
						)}
						{cmp && <QuoteComparison dl={cmp} />}
					</div>
				</Form>
			)}
			<TransferItemsDialog
				open={transferOpen}
				onOpenChange={setTransferOpen}
				plan={transferPlan}
				pending={transfer.isPending}
				onConfirm={handleConfirmTransfer}
			/>
		</SectionCard>
	);
}

function QuoteComparison({
	dl,
}: {
	dl: NonNullable<S["WorkOrderDetail"]["quote_comparison"]>;
}) {
	return (
		<dl className="grid grid-cols-3 gap-4 border-t pt-4">
			{[
				["Cotizado", dl.quote_total],
				["Cobrado", dl.charged_total],
				["Diferencia", dl.difference],
			].map(([label, value]) => (
				<div key={label} className="min-w-0">
					<dt className="text-[11.5px] text-ink-3">{label}</dt>
					<dd className="text-[13.5px] font-semibold tabular-nums wrap-anywhere">
						{money(value || 0)}
					</dd>
				</div>
			))}
		</dl>
	);
}
