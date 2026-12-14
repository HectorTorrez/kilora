import type { components } from "@kilora/contracts";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { nitLabel } from "@/components/kilora/form-schemas";
import {
	PrintDocument,
	useDocumentQr,
} from "@/components/kilora/print-document";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { counterQuoteQuery, storedQuoteShare } from "@/features/taller/quotes";
import { unlessFailed, useWorkshopId } from "@/features/taller/session";
import { date, day, money, phone, quoteCode } from "@/lib/format";
import { formatCents, lineCents } from "@/lib/money";
import { selectedWorkspace } from "@/lib/workspace-selection";

export const Route = createFileRoute("/taller/cotizaciones/$quoteId/imprimir")({
	loader: async ({ context, params }) => {
		const { workshopID } = selectedWorkspace(context.me);
		await unlessFailed(
			context.queryClient.ensureQueryData(
				counterQuoteQuery(workshopID, params.quoteId),
			),
		);
	},
	component: PrintQuotePage,
});

type CounterQuote = components["schemas"]["CounterQuote"];
type CounterQuoteItem = CounterQuote["items"][number];

function kindLabel(kind: string) {
	return kind === "mano_de_obra" ? "Mano de obra" : "Repuesto";
}

function calculateQuoteTotals(items: CounterQuoteItem[]) {
	let parts = 0;
	let labor = 0;
	for (const item of items) {
		const cents = lineCents(String(item.quantity), String(item.unit_price));
		if (item.kind === "mano_de_obra") labor += cents;
		else parts += cents;
	}
	return { parts, labor };
}

function keyQuoteItems(items: CounterQuoteItem[]) {
	const itemCounts = new Map<string, number>();
	return items.map((item) => {
		const base = `${item.kind}-${item.description}-${item.brand ?? ""}-${item.quantity}-${item.unit_price}`;
		const count = (itemCounts.get(base) ?? 0) + 1;
		itemCounts.set(base, count);
		const subtotalCents = lineCents(
			String(item.quantity),
			String(item.unit_price),
		);
		return { item, key: `${base}-${count}`, subtotalCents };
	});
}

function formatQuoteVehicle(data: CounterQuote) {
	return [data.vehicle_make, data.vehicle_model, data.vehicle_year]
		.filter(Boolean)
		.join(" ");
}

function PrintQuoteHeader({ data }: { data: CounterQuote }) {
	const nitPrefix = data.workshop_nit
		? `${nitLabel(data.workshop_nit)} ${data.workshop_nit} · `
		: "";
	return (
		<header className="avoid-break flex items-start justify-between gap-6 border-b border-black pb-4">
			<div>
				<p className="text-xs tracking-[0.16em]">COTIZACIÓN</p>
				<h1 className="mt-1 text-2xl font-bold">{data.workshop_name}</h1>
				<p className="text-sm">
					{nitPrefix}
					{data.branch_name}
				</p>
				{data.verified_at ? (
					<p className="mt-2 inline-block border border-black px-2 py-0.5 text-xs font-semibold">
						Taller verificado
					</p>
				) : null}
			</div>
			<p className="text-right text-xs">Generado con Kilora</p>
		</header>
	);
}

function PrintQuoteMeta({
	data,
	vehicle,
}: {
	data: CounterQuote;
	vehicle: string;
}) {
	return (
		<section className="avoid-break mt-4 grid gap-4 sm:grid-cols-2">
			<div>
				<p className="font-mono text-lg font-bold">{quoteCode(data.number)}</p>
				<p className="text-sm">Fecha {date(data.created_at)}</p>
				{data.valid_until ? (
					<p className="text-sm">Válida hasta {day(data.valid_until)}</p>
				) : null}
			</div>
			<div className="text-sm">
				<p className="font-semibold">Cliente</p>
				<p>{data.customer_name}</p>
				<p>{phone(data.customer_phone) || "Sin teléfono"}</p>
				<p className="mt-2 font-semibold">Vehículo</p>
				<p>{data.vehicle_plate || "Sin placa"}</p>
				<p>{vehicle}</p>
			</div>
		</section>
	);
}

function PrintQuoteItemsTable({ items }: { items: CounterQuoteItem[] }) {
	const keyedItems = keyQuoteItems(items);
	return (
		<table className="mt-5 w-full border-collapse text-sm">
			<thead>
				<tr className="border-b border-black text-left">
					<th className="py-1 pr-2 font-semibold">Tipo</th>
					<th className="py-1 pr-2 font-semibold">Descripción</th>
					<th className="py-1 pr-2 text-right font-semibold">Cant.</th>
					<th className="py-1 pr-2 text-right font-semibold">P. unitario</th>
					<th className="py-1 text-right font-semibold">Subtotal</th>
				</tr>
			</thead>
			<tbody>
				{keyedItems.map(({ item, key, subtotalCents }) => (
					<tr key={key} className="border-b border-black/30">
						<td className="py-1 pr-2">{kindLabel(item.kind)}</td>
						<td className="py-1 pr-2">
							{item.description}
							{item.brand && (
								<span className="ml-1 text-ink-3">· {item.brand}</span>
							)}
						</td>
						<td className="py-1 pr-2 text-right tabular-nums">
							{item.quantity}
						</td>
						<td className="py-1 pr-2 text-right tabular-nums">
							{money(item.unit_price)}
						</td>
						<td className="py-1 text-right tabular-nums">
							{money(formatCents(subtotalCents))}
						</td>
					</tr>
				))}
			</tbody>
		</table>
	);
}

function PrintQuoteTotals({
	parts,
	labor,
	total,
}: {
	parts: number;
	labor: number;
	total: string;
}) {
	return (
		<div className="avoid-break mt-3 ml-auto w-full max-w-xs text-sm">
			<p className="flex justify-between gap-4">
				<span>Subtotal repuestos</span>
				<span className="tabular-nums">{money(formatCents(parts))}</span>
			</p>
			<p className="flex justify-between gap-4">
				<span>Subtotal mano de obra</span>
				<span className="tabular-nums">{money(formatCents(labor))}</span>
			</p>
			<p className="mt-1 flex justify-between gap-4 border-t border-black pt-1 text-base font-bold">
				<span>Total USD</span>
				<span className="tabular-nums">{money(total)}</span>
			</p>
		</div>
	);
}

function PrintQuoteQr({ qr, shareUrl }: { qr: string; shareUrl: string }) {
	if (!qr) return null;
	return (
		<div className="avoid-break mt-4 flex items-center gap-3">
			<img src={qr} alt="" width={96} height={96} />
			<p className="text-xs">
				Consultá el detalle en línea
				<br />
				{shareUrl}
			</p>
		</div>
	);
}

function PrintQuotePage() {
	const { quoteId } = Route.useParams();
	const workshopID = useWorkshopId();
	const { data, isLoading, error } = useQuery(
		counterQuoteQuery(workshopID, quoteId),
	);
	const shareUrl = data?.shared_at ? storedQuoteShare(data.id) : "";
	const qr = useDocumentQr(shareUrl, 1, 128);
	if (isLoading) {
		return (
			<main className="mx-auto max-w-3xl px-5 py-7">
				<Skeleton className="h-96" />
			</main>
		);
	}
	if (error || !data) {
		return (
			<main className="mx-auto max-w-3xl px-5 py-7">
				<Alert variant="destructive">
					<AlertDescription>
						{error?.message ?? "No se encontró la cotización."}
					</AlertDescription>
				</Alert>
			</main>
		);
	}
	const { parts, labor } = calculateQuoteTotals(data.items);
	const vehicle = formatQuoteVehicle(data);
	return (
		<PrintDocument
			appearance="quote"
			back={
				<Button asChild variant="outline">
					<Link
						to="/taller/cotizaciones/$quoteId"
						params={{ quoteId: data.id }}
					>
						Volver
					</Link>
				</Button>
			}
			printLabel="Imprimir"
		>
			<PrintQuoteHeader data={data} />
			<PrintQuoteMeta data={data} vehicle={vehicle} />
			<PrintQuoteItemsTable items={data.items} />
			<PrintQuoteTotals parts={parts} labor={labor} total={data.total} />
			{data.notes ? (
				<p className="avoid-break mt-4 text-sm">
					<span className="font-semibold">Notas. </span>
					{data.notes}
				</p>
			) : null}
			<PrintQuoteQr qr={qr} shareUrl={shareUrl} />
			<footer className="mt-6 border-t border-black pt-2 text-xs">
				Presupuesto informativo; precios sujetos a disponibilidad de repuestos.
			</footer>
		</PrintDocument>
	);
}
