import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { Printer } from "lucide-react";
import { HistoryTimeline } from "@/components/kilora/history-timeline";
import {
	KiloraLink,
	PublicTokenUnavailable,
} from "@/components/kilora/public-token-page";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import { Card } from "@/components/ui/card";
import { api, isNotFound, unwrap } from "@/lib/api";
import { date, day, km, number, plural } from "@/lib/format";
import { PUBLIC_TOKEN_HEADERS } from "@/lib/public-token";
import { OG_IMAGE, SITE_NAME } from "@/lib/site";

async function getReport(token: string) {
	try {
		return unwrap(
			await api.GET("/api/v1/public/reports/{token}", {
				params: { path: { token } },
			}),
		);
	} catch (error) {
		if (isNotFound(error)) return null;
		throw error;
	}
}

export const Route = createFileRoute("/r/$token")({
	loader: async ({ params }) => {
		const report = await getReport(params.token);
		if (!report) throw notFound();
		return report;
	},
	head: () => ({
		meta: [
			{ title: "Historial del vehículo" },
			{
				name: "description",
				content:
					"Reporte de mantenimiento del vehículo compartido por el propietario en Kilora. Fechas, talleres y kilometraje verificados.",
			},
			{ property: "og:type", content: "website" },
			{ property: "og:site_name", content: SITE_NAME },
			{ property: "og:title", content: "Historial del vehículo" },
			{
				property: "og:description",
				content:
					"Reporte de mantenimiento compartido por el propietario. Fechas, talleres y kilometraje verificados, sin montos ni notas privadas.",
			},
			{ property: "og:image", content: OG_IMAGE },
			{ name: "robots", content: "noindex" },
		],
	}),
	headers: () => PUBLIC_TOKEN_HEADERS,
	notFoundComponent: () => (
		<PublicTokenUnavailable
			title="Reporte no disponible"
			description="El enlace puede haber vencido o el propietario lo desactivó."
		/>
	),
	component: PublicReport,
});

function PublicReport() {
	const r = Route.useLoaderData();
	const v = r.vehicle;
	const s = r.stats;
	const facts: [string, string][] = [
		["Servicios", number(s.services)],
		[
			"Periodo",
			s.first_performed_on && s.last_performed_on
				? `${day(s.first_performed_on)} a ${day(s.last_performed_on)}`
				: "Sin servicios",
		],
		["Último kilometraje", km(s.latest_odometer_km)],
		[
			"En talleres",
			`${number(s.workshop_records)}${s.verified_records ? ` (${number(s.verified_records)} ${plural(s.verified_records, "verificado", "verificados")})` : ""}`,
		],
	];
	const odometerRows = r.odometer_readings
		.slice(0, 24)
		.map((o, i) => ({ ...o, key: `${o.read_at}-${o.km}-${i}` }));
	return (
		<main className="mx-auto max-w-2xl space-y-6 px-5 py-8 print:py-0">
			<header className="flex flex-wrap items-start justify-between gap-4">
				<div className="min-w-0">
					<KiloraLink />
					<h1 className="mt-3 text-2xl font-bold wrap-anywhere">
						{[v.make, v.model, v.year].filter(Boolean).join(" ")}
					</h1>
					<p className="font-mono text-sm text-ink-3 wrap-anywhere">
						{v.plate || "Sin placa"}
					</p>
				</div>
				<Button
					type="button"
					variant="outline"
					className="shrink-0 print:hidden"
					onClick={() => window.print()}
				>
					<Printer className="size-4" />
					Imprimir
				</Button>
			</header>
			{r.summary ? (
				<section>
					<p className="leading-relaxed wrap-anywhere">{r.summary}</p>
					<p className="mt-1.5 text-xs text-ink-3">Resumen escrito con IA</p>
				</section>
			) : null}
			<dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
				{facts.map(([label, value]) => (
					<div key={label} className="min-w-0">
						<dt className="text-xs text-ink-3">{label}</dt>
						<dd className="mt-0.5 text-sm font-semibold tabular-nums wrap-anywhere">
							{value}
						</dd>
					</div>
				))}
			</dl>
			<Card className="gap-0 rounded-lg p-5 shadow-none">
				<h2 className="mb-4 font-semibold">Servicios</h2>
				<HistoryTimeline records={r.records} />
			</Card>
			{odometerRows.length ? (
				<Card className="gap-0 rounded-lg p-5 shadow-none">
					<h2 className="font-semibold">Lecturas de kilometraje</h2>
					<ul className="mt-3 divide-y text-sm">
						{odometerRows.map((o) => (
							<li key={o.key} className="flex justify-between gap-3 py-1.5">
								<span className="shrink-0 tabular-nums">{km(o.km)}</span>
								<span className="text-ink-3 tabular-nums">
									{date(o.read_at)}
								</span>
							</li>
						))}
					</ul>
				</Card>
			) : null}
			<footer className="space-y-4">
				<p className="text-xs text-ink-3 tabular-nums">
					Compartido por el propietario el {date(r.created_at)}. No certifica el
					estado actual del vehículo. Válido hasta el {date(r.expires_at)}.
				</p>
				<aside className="flex flex-col gap-3 rounded-lg border bg-card p-4 sm:flex-row sm:items-center sm:justify-between print:hidden">
					<div className="min-w-0 space-y-1">
						<p className="text-sm font-semibold">¿Compraste este vehículo?</p>
						<p className="text-xs text-ink-3">
							Guarda sus próximos servicios y recibe avisos de mantenimiento.
						</p>
					</div>
					<Link
						to="/registro"
						search={{ redirect: undefined }}
						className={`${buttonVariants()} shrink-0`}
					>
						Crear cuenta gratis
					</Link>
				</aside>
			</footer>
		</main>
	);
}
