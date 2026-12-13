import { zodResolver } from "@hookform/resolvers/zod";
import type { components } from "@kilora/contracts";
import { ArrowDownToLine, MessageCircle } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Form } from "@/components/ui/form";
import { useWorkshopMutation } from "@/features/taller/mutation";
import { orderActions } from "@/features/taller/orders";
import { api, unwrap } from "@/lib/api";
import { date, money, number, plural } from "@/lib/format";
import { formatCents, lineCents } from "@/lib/money";
import { queryKeys } from "@/lib/query-keys";
import { AIQuoteMessage, type Shared } from "./ai-quote-message";
import {
	blankQuoteItem,
	QuoteItemsFields,
	quoteItemPayload,
	quoteItemsSchema,
	quoteItemValues,
} from "./quote-items-fields";
import { QuoteOutcomeBadge, QuoteOutcomePicker } from "./quote-outcome";
import { WhatsAppNotification } from "./whatsapp-notification";
import { CopyField, SectionCard } from "./workshop-ui";

type S = components["schemas"];

function normalizeLabel(value: string) {
	return value.trim().toLowerCase().replace(/\s+/g, " ");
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
	/** Marca, modelo y año, como contexto para la IA. */
	vehicle?: string;
	canWrite?: boolean;
	locked?: boolean;
}) {
	const readOnly = locked || !canWrite;
	const a = orderActions(workshopID, order.id);
	const quoteInvalidations = [queryKeys.workshop.order(workshopID, order.id)];
	const quote = useWorkshopMutation(workshopID, a.quote, {
		invalidate: quoteInvalidations,
	});
	const share = useWorkshopMutation(workshopID, a.share, {
		invalidate: quoteInvalidations,
	});
	const outcome = useWorkshopMutation(workshopID, a.outcome, {
		invalidate: quoteInvalidations,
	});
	const transfer = useWorkshopMutation(
		workshopID,
		async (plan: {
			labor: S["QuoteItem"][];
			parts: S["QuoteItem"][];
			skipped: number;
		}) => {
			let targetJobID = order.jobs[0]?.id ?? "";
			for (const item of plan.labor) {
				const created = await a.job({
					description: item.description,
					labor_price: formatCents(
						lineCents(String(item.quantity), String(item.unit_price)),
					),
					part: item.part ?? null,
				});
				if (!targetJobID) targetJobID = created.id;
			}
			if (plan.parts.length > 0) {
				if (!targetJobID) {
					const container = await a.job({
						description: "Repuestos de cotización",
						labor_price: "0",
						part: null,
					});
					targetJobID = container.id;
				}
				for (const item of plan.parts) {
					await a.part({
						jobID: targetJobID,
						body: {
							name: item.description,
							brand: item.brand ?? null,
							quantity: String(item.quantity),
							unit_price: String(item.unit_price),
						},
					});
				}
			}
			return {
				jobsAdded: plan.labor.length,
				partsAdded: plan.parts.length,
				skipped: plan.skipped,
			};
		},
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
		if (order.quote && !isDirty)
			reset({ items: order.quote.items.map(quoteItemValues) });
	}, [order.quote, reset, isDirty]);
	const cmp = order.quote_comparison;

	const transferPlan = useMemo(() => {
		const items = order.quote?.items ?? [];
		const existingJobs = new Set(
			order.jobs.map((j) => normalizeLabel(j.description)),
		);
		const existingParts = new Set(
			order.jobs.flatMap((j) => j.parts.map((p) => normalizeLabel(p.name))),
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
	}, [order.quote?.items, order.jobs]);

	const hasQuoteItems = Boolean(order.quote && order.quote.items.length > 0);
	const hasTransferableItems =
		transferPlan.labor.length > 0 || transferPlan.parts.length > 0;

	return (
		<SectionCard
			title="Cotización"
			description={
				order.quote?.shared_at
					? `Compartida el ${date(order.quote.shared_at)}. El cliente la puede ver por link durante 15 días.`
					: "Presupuesto que le das al cliente antes de reparar. Lo ve por link; no necesita firmar."
			}
		>
			{readOnly ? (
				<div className="space-y-4">
					{!order.quote ? (
						<p className="text-[13px] text-ink-3">
							No hay cotización registrada para esta orden.
						</p>
					) : (
						<>
							<ul className="divide-y rounded-md border">
								{order.quote.items.map((item, i) => (
									<li
										// biome-ignore lint/suspicious/noArrayIndexKey: Los ítems no tienen id.
										key={`${item.description}-${item.brand ?? ""}-${i}`}
										className="flex items-start justify-between gap-3 px-3 py-2.5 text-[13px]"
									>
										<div className="min-w-0 flex-1">
											<p className="font-medium wrap-anywhere">
												{item.description}
												{item.brand && (
													<span className="ml-1 font-normal text-ink-3">
														· {item.brand}
													</span>
												)}
											</p>
											<p className="mt-0.5 text-xs text-ink-3 tabular-nums">
												{item.kind === "repuesto" ? "Repuesto" : "Mano de obra"}{" "}
												· {number(item.quantity)} × {money(item.unit_price)}
											</p>
										</div>
										<span className="shrink-0 font-mono tabular-nums">
											{money(
												formatCents(
													lineCents(
														String(item.quantity),
														String(item.unit_price),
													),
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
									{money(order.quote.total)}
								</span>
							</div>
							<div className="flex flex-wrap items-center gap-2 text-xs text-ink-3">
								<span>Respuesta del cliente:</span>
								<QuoteOutcomeBadge outcome={order.quote.outcome} />
								{order.quote.outcome_at &&
									order.quote.outcome !== "pendiente" && (
										<span>· {date(order.quote.outcome_at)}</span>
									)}
							</div>
						</>
					)}
					{cmp && <QuoteComparison dl={cmp} />}
				</div>
			) : (
				<Form {...form}>
					<div className="space-y-4">
						<QuoteItemsFields
							initialUnitPrice="0"
							workshopID={workshopID}
							vehicle={vehicle}
						/>
						<div className="flex flex-wrap gap-2">
							<Button
								loading={quote.isPending}
								loadingLabel="Guardando…"
								disabled={quote.isPending || (!!order.quote && !isDirty)}
								onClick={form.handleSubmit(({ items }) =>
									quote.mutate(
										{ items: items.map(quoteItemPayload) },
										{
											onSuccess: (saved) => {
												reset({ items: saved.items.map(quoteItemValues) });
												toast.success("Cotización guardada");
											},
										},
									),
								)}
							>
								Guardar cotización
							</Button>
							<Button
								variant="outline"
								loading={share.isPending}
								disabled={!order.quote || isDirty || share.isPending}
								title={
									!order.quote || isDirty
										? "Guardá la cotización antes de compartirla"
										: undefined
								}
								onClick={async () => {
									try {
										const result = await share.mutateAsync();
										setShared(result);
									} catch {}
								}}
							>
								<MessageCircle className="size-4" />
								Crear enlace para compartir
							</Button>
							<AIQuoteMessage
								disabled={!order.quote || isDirty}
								disabledReason="Guardá la cotización antes de compartirla"
								generate={async () =>
									unwrap(
										await api.POST(
											"/api/v1/workshops/{workshopID}/work-orders/{orderID}/quote/ai/message",
											{ params: { path: { workshopID, orderID: order.id } } },
										),
									)
								}
								share={() => share.mutateAsync()}
								onShared={setShared}
							/>
							{hasQuoteItems && (
								<Button
									type="button"
									variant={
										order.quote?.outcome === "acepto" ? "default" : "outline"
									}
									loading={transfer.isPending}
									disabled={isDirty || transfer.isPending}
									title={
										isDirty
											? "Guardá la cotización antes de pasar los ítems"
											: undefined
									}
									onClick={() => {
										if (!hasTransferableItems) {
											toast.info(
												"Todos los ítems de la cotización ya están en trabajos y piezas.",
											);
											return;
										}
										setTransferOpen(true);
									}}
								>
									<ArrowDownToLine className="size-4" />
									Pasar ítems a trabajos
								</Button>
							)}
						</div>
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
						{order.quote && (
							<QuoteOutcomePicker
								value={order.quote.outcome}
								markedAt={order.quote.outcome_at}
								pending={outcome.isPending}
								onChange={(value) => outcome.mutate({ outcome: value })}
							/>
						)}
						{cmp && <QuoteComparison dl={cmp} />}
					</div>
				</Form>
			)}
			<Dialog open={transferOpen} onOpenChange={setTransferOpen}>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>¿Pasar ítems de la cotización a trabajos?</DialogTitle>
						<DialogDescription>
							Se agregarán{" "}
							{[
								transferPlan.labor.length > 0 &&
									`${plural(transferPlan.labor.length, "trabajo", "trabajos")} de mano de obra`,
								transferPlan.parts.length > 0 &&
									plural(transferPlan.parts.length, "pieza", "piezas"),
							]
								.filter(Boolean)
								.join(" y ")}{" "}
							a la sección «Trabajos y piezas» de esta orden.
							{transferPlan.skipped > 0
								? transferPlan.skipped === 1
									? ` Se omitirá ${plural(1, "ítem", "ítems")} que ya existe.`
									: ` Se omitirán ${plural(transferPlan.skipped, "ítem", "ítems")} que ya existen.`
								: ""}
						</DialogDescription>
					</DialogHeader>
					<DialogFooter>
						<Button
							type="button"
							variant="outline"
							onClick={() => setTransferOpen(false)}
						>
							Cancelar
						</Button>
						<Button
							type="button"
							loading={transfer.isPending}
							disabled={transfer.isPending}
							onClick={() =>
								transfer.mutate(transferPlan, {
									onSuccess: ({ jobsAdded, partsAdded, skipped }) => {
										setTransferOpen(false);
										const added = [
											jobsAdded > 0 && plural(jobsAdded, "trabajo", "trabajos"),
											partsAdded > 0 && plural(partsAdded, "pieza", "piezas"),
										]
											.filter(Boolean)
											.join(" y ");
										toast.success(
											skipped > 0
												? `Se pasaron ${added} (${number(skipped)} ya existían).`
												: `Se pasaron ${added} a la orden.`,
										);
									},
								})
							}
						>
							Pasar ítems
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</SectionCard>
	);
}

function QuoteComparison({
	dl,
}: {
	dl: NonNullable<S["WorkOrderDetail"]["quote_comparison"]>;
}) {
	return (
		<dl className="grid grid-cols-1 gap-px overflow-hidden rounded-md border bg-line text-center sm:grid-cols-3">
			{[
				["Cotizado", dl.quote_total],
				["Cobrado", dl.charged_total],
				["Diferencia", dl.difference],
			].map(([label, value]) => (
				<div key={label} className="min-w-0 bg-card px-2 py-2.5">
					<dt className="text-[11.5px] text-ink-3">{label}</dt>
					<dd className="font-mono text-[13.5px] font-semibold tabular-nums wrap-anywhere">
						{money(value || 0)}
					</dd>
				</div>
			))}
		</dl>
	);
}
