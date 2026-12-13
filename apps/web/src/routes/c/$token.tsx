import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { PartDialog, PartThumb } from "@/components/kilora/car-anatomy";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table";
import { api, isNotFound, unwrap } from "@/lib/api";
import { date, day, money } from "@/lib/format";
import { formatCents, lineCents } from "@/lib/money";
import { type PartKey, partWhere } from "@/lib/part-catalog";
import { plans } from "@/lib/vehicle-plans";

async function getQuote(token: string) {
	try {
		return unwrap(
			await api.GET("/api/v1/public/quotes/{token}", {
				params: { path: { token } },
			}),
		);
	} catch (error) {
		if (isNotFound(error)) return null;
		throw error;
	}
}

export const Route = createFileRoute("/c/$token")({
	loader: async ({ params }) => {
		const quote = await getQuote(params.token);
		if (!quote) throw notFound();
		return quote;
	},
	head: ({ loaderData }) => {
		const vehicle = loaderData
			? [loaderData.make, loaderData.model, loaderData.year]
					.filter(Boolean)
					.join(" ")
			: "";
		const title = loaderData
			? `Cotización de ${loaderData.workshop_name} · Kilora`
			: "Cotización · Kilora";
		const description = loaderData
			? `Cotización${vehicle ? ` para ${vehicle}` : ""}${loaderData.plate ? ` (${loaderData.plate})` : ""} · Total ${money(loaderData.total)} USD.`
			: "Detalle de cotización compartida desde Kilora.";
		return {
			meta: [
				{ title },
				{ name: "description", content: description },
				{ property: "og:title", content: title },
				{ property: "og:description", content: description },
				{ property: "og:type", content: "website" },
				{ name: "robots", content: "noindex, nofollow, noarchive" },
				{ name: "referrer", content: "no-referrer" },
			],
		};
	},
	headers: () => ({
		"Cache-Control": "no-store",
		"Referrer-Policy": "no-referrer",
		"X-Robots-Tag": "noindex, nofollow, noarchive",
	}),
	notFoundComponent: () => (
		<main className="mx-auto max-w-xl px-5 py-16">
			<Card className="space-y-4 p-6 shadow-none">
				<p className="text-xs font-semibold tracking-widest text-seal">
					<Link to="/" className="hover:underline">
						KILORA
					</Link>
				</p>
				<h1 className="font-display text-2xl font-bold">
					Cotización no disponible
				</h1>
				<p className="text-sm text-ink-3">
					El enlace puede haber vencido o ya no estar disponible. Pedile un
					enlace nuevo al taller.
				</p>
				<div>
					<Button asChild variant="outline" size="sm">
						<Link to="/">Ir al inicio</Link>
					</Button>
				</div>
			</Card>
		</main>
	),
	component: PublicQuote,
});
function PublicQuote() {
	const q = Route.useLoaderData();
	const [part, setPart] = useState<PartKey | null>(null);
	const plan = plans[q.body_type ?? "sedan"];
	const withParts = q.items.some((item) => item.part);
	const itemCounts = new Map<string, number>();
	const keyedItems = q.items.map((item) => {
		const base = `${item.kind}-${item.description}-${item.brand ?? ""}-${item.quantity}-${item.unit_price}-${item.part ?? ""}`;
		const count = (itemCounts.get(base) ?? 0) + 1;
		itemCounts.set(base, count);
		return { item, key: `${base}-${count}` };
	});
	return (
		<main className="mx-auto max-w-xl space-y-6 px-5 py-8">
			<header>
				<p className="text-xs font-bold tracking-widest">
					<Link to="/" className="text-seal hover:underline">
						KILORA
					</Link>{" "}
					· COTIZACIÓN
				</p>
				<h1 className="mt-3 text-2xl font-bold wrap-anywhere">
					{q.workshop_name}
				</h1>
				{q.verified_at && (
					<p className="text-sm text-seal">✓ Taller verificado</p>
				)}
			</header>
			<Card className="gap-0 rounded-lg p-5 shadow-none">
				<p className="text-sm text-ink-3 tabular-nums">
					{q.order_number != null
						? `Orden #${q.order_number}`
						: `Cotización COT-${String(q.quote_number).padStart(4, "0")}`}
				</p>
				{q.customer_name ? (
					<p className="mt-1 font-medium wrap-anywhere">{q.customer_name}</p>
				) : null}
				<h2 className="mt-1 text-xl font-semibold wrap-anywhere">
					{q.plate || "Sin placa"}
				</h2>
				<p className="wrap-anywhere">
					{[q.make, q.model, q.year].filter(Boolean).join(" ")}
				</p>
			</Card>
			<Card className="gap-0 rounded-lg p-5 shadow-none">
				<h2 className="font-semibold">Detalle de cotización</h2>
				{withParts && (
					<p className="mt-1 text-sm text-ink-3">
						Tocá el dibujo para ver dónde está cada pieza en tu vehículo.
					</p>
				)}
				<div className="mb-3" />
				<ul className="divide-y md:hidden">
					{keyedItems.map(({ item, key }) => {
						const itemLabel = `${item.description}${item.brand ? ` · ${item.brand}` : ""}`;
						return (
							<li
								key={key}
								className="space-y-2 py-3 text-sm first:pt-0 last:pb-0"
							>
								{item.part && (
									<button
										type="button"
										className="w-44 cursor-pointer rounded-md focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
										onClick={() => item.part && setPart(item.part)}
										aria-label={`Ver dónde está: ${itemLabel}`}
									>
										<PartThumb part={item.part} bodyType={q.body_type} />
									</button>
								)}
								<div className="flex items-start justify-between gap-3">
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
											{item.kind === "repuesto" ? "Repuesto" : "Mano de obra"} ·{" "}
											{item.quantity} × {money(item.unit_price)}
										</p>
									</div>
									<span className="shrink-0 font-mono font-semibold tabular-nums">
										{money(
											formatCents(lineCents(item.quantity, item.unit_price)),
										)}
									</span>
								</div>
								{item.part && (
									<p className="text-xs leading-snug text-ink-2">
										<b>¿Dónde está?</b> {partWhere(item.part, plan)}
									</p>
								)}
							</li>
						);
					})}
				</ul>
				<div className="hidden md:block">
					<Table>
						<TableBody>
							{keyedItems.map(({ item, key }) => {
								const itemLabel = `${item.description}${item.brand ? ` · ${item.brand}` : ""}`;
								return (
									<TableRow key={key} className="text-sm">
										<TableCell className="whitespace-normal">
											<div className="flex flex-col items-start gap-2 sm:flex-row sm:gap-3">
												{item.part && (
													<button
														type="button"
														className="w-44 shrink-0 cursor-pointer rounded-md focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none sm:w-32"
														onClick={() => item.part && setPart(item.part)}
														aria-label={`Ver dónde está: ${itemLabel}`}
													>
														<PartThumb
															part={item.part}
															bodyType={q.body_type}
														/>
													</button>
												)}
												<div className="min-w-0 wrap-anywhere">
													{item.description}
													{item.brand && (
														<span className="ml-1 text-ink-3">
															· {item.brand}
														</span>
													)}
													<p className="text-ink-3 tabular-nums">
														{item.kind === "repuesto"
															? "Repuesto"
															: "Mano de obra"}{" "}
														· {item.quantity} × {money(item.unit_price)}
													</p>
													{item.part && (
														<p className="mt-1 text-xs leading-snug text-ink-2">
															<b>¿Dónde está?</b> {partWhere(item.part, plan)}
														</p>
													)}
												</div>
											</div>
										</TableCell>
										<TableCell className="text-right font-mono whitespace-nowrap tabular-nums">
											{money(
												formatCents(lineCents(item.quantity, item.unit_price)),
											)}
										</TableCell>
									</TableRow>
								);
							})}
						</TableBody>
					</Table>
				</div>
				<p className="mt-4 flex justify-between gap-3 border-t pt-4 text-lg font-bold">
					<span>Total USD</span>
					<span className="shrink-0 font-mono tabular-nums">
						{money(q.total)}
					</span>
				</p>
			</Card>
			{q.notes ? (
				<p className="text-sm whitespace-pre-line wrap-anywhere">{q.notes}</p>
			) : null}
			<PartDialog
				part={part}
				bodyType={q.body_type}
				onOpenChange={(open) => !open && setPart(null)}
				subtitle={[q.make, q.model, q.year].filter(Boolean).join(" ")}
			/>
			<footer className="space-y-2 border-t pt-5 text-xs text-ink-3">
				<p className="tabular-nums">
					Enviada el {date(q.shared_at)} · válida hasta{" "}
					{q.valid_until ? day(q.valid_until) : date(q.share_expires_at)}
				</p>
				<p>
					Cotización enviada con{" "}
					<Link to="/" className="font-semibold text-seal hover:underline">
						Kilora
					</Link>
					. ¿Administrás un taller?{" "}
					<Link to="/" className="font-semibold text-seal hover:underline">
						Conocé Kilora
					</Link>
					.
				</p>
			</footer>
		</main>
	);
}
