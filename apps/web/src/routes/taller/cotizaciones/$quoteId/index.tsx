import type { components } from "@kilora/contracts";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
	ArrowRight,
	Check,
	MessageCircle,
	MoreHorizontal,
	Pencil,
	Printer,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AIQuoteMessage } from "@/components/kilora/ai-quote-message";
import { counterQuoteFormValues } from "@/components/kilora/counter-quote";
import { CounterQuoteForm } from "@/components/kilora/counter-quote-form";
import { FormError } from "@/components/kilora/form-fields";
import {
	QuoteOutcomeBadge,
	QuoteOutcomePicker,
} from "@/components/kilora/quote-outcome";
import { SortableHead, useTableSort } from "@/components/kilora/sortable-table";
import { WhatsAppNotification } from "@/components/kilora/whatsapp-notification";
import {
	BackLink,
	CopyField,
	DetailList,
	PageBody,
	PageHeader,
	Plate,
	SectionCard,
} from "@/components/kilora/workshop-ui";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import {
	Table,
	TableBody,
	TableCell,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { useWorkshopMutation } from "@/features/taller/mutation";
import {
	counterQuoteActions,
	counterQuoteQuery,
	rememberQuoteShare,
} from "@/features/taller/quotes";
import {
	useCanWriteWorkshop,
	useTallerContext,
	useWorkshopId,
} from "@/features/taller/session";
import { api, unwrap } from "@/lib/api";
import { date, day, money, number, phone, quoteCode } from "@/lib/format";
import { formatCents, lineCents } from "@/lib/money";
import { queryKeys } from "@/lib/query-keys";

export const Route = createFileRoute("/taller/cotizaciones/$quoteId/")({
	component: QuoteDetailPage,
});

type CounterQuote = components["schemas"]["CounterQuote"];
type CounterQuoteItem = CounterQuote["items"][number];
type QuoteOutcome = Exclude<CounterQuote["outcome"], "pendiente">;
type KeyedQuoteRow = { item: CounterQuoteItem; key: string };

function vehicleName(quote: CounterQuote) {
	return [quote.vehicle_make, quote.vehicle_model, quote.vehicle_year]
		.filter(Boolean)
		.join(" ");
}

function keyQuoteRows(rows: CounterQuoteItem[]): KeyedQuoteRow[] {
	const rowCounts = new Map<string, number>();
	return rows.map((item) => {
		const base = `${item.kind}-${item.description}-${item.brand ?? ""}-${item.quantity}-${item.unit_price}`;
		const count = (rowCounts.get(base) ?? 0) + 1;
		rowCounts.set(base, count);
		return { item, key: `${base}-${count}` };
	});
}

function itemSubtotal(item: CounterQuoteItem) {
	return money(
		formatCents(lineCents(String(item.quantity), String(item.unit_price))),
	);
}

function itemKindLabel(kind: CounterQuoteItem["kind"]) {
	return kind === "repuesto" ? "Repuesto" : "Mano de obra";
}

function QuoteHeaderActions({
	quote,
	workshopID,
	editable,
	canWrite,
	converted,
	sharePending,
	onEdit,
	onShare,
	onShareMutation,
	onShared,
	onConvert,
}: {
	quote: CounterQuote;
	workshopID: string;
	editable: boolean;
	canWrite: boolean;
	converted: boolean;
	sharePending: boolean;
	onEdit: () => void;
	onShare: () => void;
	onShareMutation: () => Promise<{ url: string; whatsapp_url: string }>;
	onShared: (link: { url: string; whatsapp_url: string }) => void;
	onConvert: () => void;
}) {
	return (
		<>
			<DropdownMenu>
				<DropdownMenuTrigger asChild>
					<Button
						type="button"
						variant="outline"
						size="icon"
						aria-label="Más acciones"
					>
						<MoreHorizontal className="size-4" />
					</Button>
				</DropdownMenuTrigger>
				<DropdownMenuContent align="end">
					<DropdownMenuItem asChild>
						<Link
							to="/taller/cotizaciones/$quoteId/imprimir"
							params={{ quoteId: quote.id }}
						>
							<Printer />
							Imprimir cotización
						</Link>
					</DropdownMenuItem>
					{editable ? (
						<DropdownMenuItem onSelect={onEdit}>
							<Pencil />
							Editar cotización
						</DropdownMenuItem>
					) : null}
				</DropdownMenuContent>
			</DropdownMenu>
			{canWrite ? (
				<>
					<Button
						type="button"
						variant="outline"
						loading={sharePending}
						disabled={sharePending}
						onClick={onShare}
					>
						<MessageCircle className="size-4" />
						Crear enlace
					</Button>
					<AIQuoteMessage
						generate={async () =>
							unwrap(
								await api.POST(
									"/api/v1/workshops/{workshopID}/quotes/{quoteID}/ai/message",
									{ params: { path: { workshopID, quoteID: quote.id } } },
								),
							)
						}
						share={onShareMutation}
						onShared={onShared}
					/>
				</>
			) : null}
			{canWrite && quote.outcome !== "rechazo" && !converted ? (
				<Button type="button" onClick={onConvert}>
					<ArrowRight className="size-4" />
					Convertir en orden
				</Button>
			) : null}
		</>
	);
}

function QuoteItemsMobileList({ keyedRows }: { keyedRows: KeyedQuoteRow[] }) {
	return (
		<ul className="divide-y md:hidden">
			{keyedRows.map(({ item, key }) => (
				<li
					key={key}
					className="flex items-start justify-between gap-3 px-4 py-3 text-[13px]"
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
							{itemKindLabel(item.kind)} · {number(item.quantity)} ×{" "}
							{money(item.unit_price)}
						</p>
					</div>
					<span className="shrink-0 font-mono font-semibold tabular-nums">
						{itemSubtotal(item)}
					</span>
				</li>
			))}
		</ul>
	);
}

type QuoteSortKey = "description" | "kind" | "quantity" | "price" | "subtotal";

function QuoteItemsDesktopTable({
	keyedRows,
	sort,
	onSort,
}: {
	keyedRows: KeyedQuoteRow[];
	sort: ReturnType<typeof useTableSort<CounterQuoteItem, QuoteSortKey>>["sort"];
	onSort: (key: QuoteSortKey) => void;
}) {
	return (
		<div className="hidden md:block">
			<Table>
				<TableHeader>
					<TableRow className="bg-secondary/40 hover:bg-secondary/40">
						<SortableHead
							sortKey="description"
							sort={sort}
							onSort={onSort}
							className="pl-3 sm:pl-5"
						>
							Descripción
						</SortableHead>
						<SortableHead
							sortKey="kind"
							sort={sort}
							onSort={onSort}
							className="hidden sm:table-cell"
						>
							Tipo
						</SortableHead>
						<SortableHead
							sortKey="quantity"
							sort={sort}
							onSort={onSort}
							className="text-right"
							align="right"
						>
							Cant.
						</SortableHead>
						<SortableHead
							sortKey="price"
							sort={sort}
							onSort={onSort}
							className="text-right"
							align="right"
						>
							Precio unit.
						</SortableHead>
						<SortableHead
							sortKey="subtotal"
							sort={sort}
							onSort={onSort}
							className="pr-3 text-right sm:pr-5"
							align="right"
						>
							Subtotal
						</SortableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{keyedRows.map(({ item, key }) => (
						<TableRow key={key} className="hover:bg-transparent">
							<TableCell className="pl-3 text-[13px] font-medium whitespace-normal wrap-anywhere sm:pl-5">
								{item.description}
								{item.brand && (
									<span className="ml-1 text-ink-3">· {item.brand}</span>
								)}
							</TableCell>
							<TableCell className="hidden text-[13px] text-ink-3 sm:table-cell">
								{itemKindLabel(item.kind)}
							</TableCell>
							<TableCell className="text-right font-mono text-[13px] tabular-nums">
								{number(item.quantity)}
							</TableCell>
							<TableCell className="text-right font-mono text-[13px] tabular-nums">
								{money(item.unit_price)}
							</TableCell>
							<TableCell className="pr-3 text-right font-mono text-[13px] tabular-nums sm:pr-5">
								{itemSubtotal(item)}
							</TableCell>
						</TableRow>
					))}
				</TableBody>
			</Table>
		</div>
	);
}

function QuoteSidebar({
	quote,
	canWrite,
	converted,
	outcomePending,
	outcomeError,
	onOutcomeChange,
}: {
	quote: CounterQuote;
	canWrite: boolean;
	converted: boolean;
	outcomePending: boolean;
	outcomeError: unknown;
	onOutcomeChange: (value: QuoteOutcome) => void;
}) {
	return (
		<div className="min-w-0 space-y-6">
			<SectionCard title="Cliente y vehículo">
				<DetailList
					items={[
						{ label: "Cliente", value: quote.customer_name },
						{
							label: "Teléfono",
							value: phone(quote.customer_phone),
							mono: true,
						},
						{ label: "Vehículo", value: vehicleName(quote) },
						{
							label: "Placa",
							value: quote.vehicle_plate && (
								<Plate value={quote.vehicle_plate} />
							),
						},
						{ label: "Sucursal", value: quote.branch_name },
					]}
				/>
			</SectionCard>
			{canWrite && !converted ? (
				<SectionCard
					title="Respuesta del cliente"
					description="El cliente no firma: dejá constancia de lo que respondió."
				>
					<QuoteOutcomePicker
						value={quote.outcome}
						pending={outcomePending}
						onChange={onOutcomeChange}
					/>
					<FormError error={outcomeError} className="mt-3" />
				</SectionCard>
			) : null}
		</div>
	);
}

function ConvertQuoteDialog({
	open,
	onOpenChange,
	quote,
	pending,
	onConfirm,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	quote: CounterQuote;
	pending: boolean;
	onConfirm: () => Promise<void>;
}) {
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Convertir en orden</DialogTitle>
					<DialogDescription>
						Se abre una orden en {quote.branch_name} con el motivo «Cotización{" "}
						{quoteCode(quote.number)}».
						{quote.vehicle_id
							? " Usa el vehículo vinculado."
							: " Se registra un vehículo provisional con estos datos."}
					</DialogDescription>
				</DialogHeader>
				<DialogFooter>
					<Button
						type="button"
						variant="outline"
						onClick={() => onOpenChange(false)}
					>
						Cancelar
					</Button>
					<Button
						type="button"
						loading={pending}
						disabled={pending}
						onClick={onConfirm}
					>
						Convertir en orden
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

function QuoteConvertedBanner({ quote }: { quote: CounterQuote }) {
	if (!quote.converted_order_id) return null;
	return (
		<Alert>
			<Check />
			<AlertDescription>
				<span>
					Convertida en la orden{" "}
					<Link
						className="font-semibold text-seal underline-offset-2 hover:underline"
						to="/taller/ordenes/$orderId"
						params={{ orderId: quote.converted_order_id }}
					>
						#{quote.converted_order_number}
					</Link>
					.
				</span>
			</AlertDescription>
		</Alert>
	);
}

function QuoteDetailPage() {
	const { quoteId } = Route.useParams();
	const workshopID = useWorkshopId();
	const { me } = useTallerContext();
	const branches = me.memberships.filter(
		(item) => item.workshop_id === workshopID,
	);
	const navigate = useNavigate();
	const { data, isLoading, error } = useQuery(
		counterQuoteQuery(workshopID, quoteId),
	);
	const actions = counterQuoteActions(workshopID, quoteId);
	const quoteInvalidations = [
		queryKeys.workshop.counterQuote(workshopID, quoteId),
		queryKeys.workshop.counterQuotesAll(workshopID),
	];
	const update = useWorkshopMutation(workshopID, actions.update, {
		invalidate: quoteInvalidations,
	});
	const outcome = useWorkshopMutation(workshopID, actions.outcome, {
		invalidate: quoteInvalidations,
	});
	const share = useWorkshopMutation(workshopID, actions.share, {
		invalidate: [queryKeys.workshop.counterQuote(workshopID, quoteId)],
	});
	const convert = useWorkshopMutation(workshopID, actions.convert, {
		invalidate: [
			...quoteInvalidations,
			queryKeys.workshop.ordersAll(workshopID),
			queryKeys.workshop.ordersPages(workshopID),
			queryKeys.workshop.vehiclesPages(workshopID),
		],
	});
	const items = useTableSort(data?.items ?? [], {
		description: (item) => item.description,
		kind: (item) => item.kind,
		quantity: (item) => Number(item.quantity),
		price: (item) => Number(item.unit_price),
		subtotal: (item) => Number(item.quantity) * Number(item.unit_price),
	});
	const [editing, setEditing] = useState(false);
	const [confirm, setConfirm] = useState(false);
	const [url, setUrl] = useState("");
	const [whatsAppURL, setWhatsAppURL] = useState("");
	const [shareError, setShareError] = useState<string | null>(null);
	const canWrite = useCanWriteWorkshop(data?.branch_id);

	if (isLoading) {
		return (
			<PageBody>
				<Skeleton className="h-20 w-80" />
				<div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
					<Skeleton className="h-72" />
					<Skeleton className="h-72" />
				</div>
			</PageBody>
		);
	}
	if (error || !data) {
		return (
			<PageBody>
				<Alert variant="destructive">
					<AlertDescription>
						{error?.message ?? "No se encontró la cotización."}
					</AlertDescription>
				</Alert>
			</PageBody>
		);
	}

	const quote = data;
	const converted = Boolean(quote.converted_order_id);
	const editable = canWrite && quote.outcome === "pendiente" && !converted;
	const back = <BackLink to="/taller/cotizaciones">Cotizaciones</BackLink>;

	if (editing && editable) {
		return (
			<PageBody>
				<PageHeader
					back={back}
					eyebrow={quoteCode(quote.number)}
					title="Editar cotización"
				/>
				<CounterQuoteForm
					workshopID={workshopID}
					branches={branches}
					initial={counterQuoteFormValues(quote, branches[0]?.branch_id)}
					pending={update.isPending}
					submitLabel="Guardar cambios"
					onCancel={() => setEditing(false)}
					onSubmit={async (body) => {
						await update.mutateAsync(body);
						toast.success("Cotización actualizada");
						setEditing(false);
					}}
				/>
			</PageBody>
		);
	}

	const handleShared = (link: { url: string; whatsapp_url: string }) => {
		rememberQuoteShare(quote.id, link.url);
		setUrl(link.url);
		setWhatsAppURL(link.whatsapp_url);
	};

	const shareQuote = async () => {
		setShareError(null);
		try {
			const result = await share.mutateAsync();
			handleShared(result);
		} catch (shareFailure) {
			setShareError(
				shareFailure instanceof Error
					? shareFailure.message
					: "No se pudo compartir la cotización.",
			);
		}
	};

	const confirmConvert = async () => {
		try {
			const result = await convert.mutateAsync();
			toast.success("Orden abierta");
			setConfirm(false);
			await navigate({
				to: "/taller/ordenes/$orderId",
				params: { orderId: result.order_id },
			});
		} catch {}
	};

	const keyedRows = keyQuoteRows(items.rows);

	return (
		<PageBody>
			<PageHeader
				back={back}
				eyebrow={`${quoteCode(quote.number)} · ${date(quote.created_at)}`}
				title={quote.customer_name || "Cotización"}
				badges={<QuoteOutcomeBadge outcome={quote.outcome} />}
				description={
					quote.valid_until ? `Válida hasta el ${day(quote.valid_until)}` : null
				}
				actions={
					<QuoteHeaderActions
						quote={quote}
						workshopID={workshopID}
						editable={editable}
						canWrite={canWrite}
						converted={converted}
						sharePending={share.isPending}
						onEdit={() => setEditing(true)}
						onShare={shareQuote}
						onShareMutation={() => share.mutateAsync()}
						onShared={handleShared}
						onConvert={() => setConfirm(true)}
					/>
				}
			/>
			<QuoteConvertedBanner quote={quote} />
			<FormError error={shareError} />
			{url ? (
				<div className="space-y-3">
					<CopyField value={url} label="Enlace de la cotización" />
					<WhatsAppNotification
						workshopID={workshopID}
						url={url}
						whatsAppURL={whatsAppURL || undefined}
						kind="quote"
					/>
				</div>
			) : null}

			<div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
				<SectionCard
					title="Repuestos y mano de obra"
					bodyClassName="p-0 sm:p-0"
				>
					<QuoteItemsMobileList keyedRows={keyedRows} />
					<QuoteItemsDesktopTable
						keyedRows={keyedRows}
						sort={items.sort}
						onSort={items.toggle}
					/>
					<div className="flex items-baseline justify-between border-t bg-secondary/30 px-4 py-3 sm:px-5">
						<span className="text-[13px] font-medium text-ink-2">Total</span>
						<span className="font-display text-xl font-bold tabular-nums">
							{money(quote.total)}
						</span>
					</div>
					{quote.notes ? (
						<div className="border-t px-4 py-3 text-[13px] sm:px-5">
							<p className="text-ink-3">Notas para el cliente</p>
							<p className="mt-1 whitespace-pre-line wrap-anywhere">
								{quote.notes}
							</p>
						</div>
					) : null}
				</SectionCard>
				<QuoteSidebar
					quote={quote}
					canWrite={canWrite}
					converted={converted}
					outcomePending={outcome.isPending}
					outcomeError={outcome.error}
					onOutcomeChange={(value) => outcome.mutate({ outcome: value })}
				/>
			</div>
			<ConvertQuoteDialog
				open={confirm}
				onOpenChange={setConfirm}
				quote={quote}
				pending={convert.isPending}
				onConfirm={confirmConvert}
			/>
		</PageBody>
	);
}
