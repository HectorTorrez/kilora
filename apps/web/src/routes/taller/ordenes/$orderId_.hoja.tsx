import type { components } from "@kilora/contracts";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Printer } from "lucide-react";
import { type ReactNode, useSyncExternalStore } from "react";
import {
	PrintDocument,
	useDocumentQr,
} from "@/components/kilora/print-document";
import { PageBody } from "@/components/kilora/workshop-ui";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { orderQuery } from "@/features/taller/orders";
import { vehicleRecommendationsQuery } from "@/features/taller/recommendations";
import { unlessFailed, useWorkshopId } from "@/features/taller/session";
import { workshopQuery } from "@/features/taller/team";
import { historyQuery, vehicleQuery } from "@/features/taller/vehicles";
import { categoryLabels } from "@/lib/domain";
import { date, day, km, phone, statusLabel } from "@/lib/format";
import { lastByCategory } from "@/lib/history";
import { dueText, urgency } from "@/lib/recommendations";
import { selectedWorkspace } from "@/lib/workspace-selection";

export const Route = createFileRoute("/taller/ordenes/$orderId_/hoja")({
	loader: async ({ context, params }) => {
		const { workshopID } = selectedWorkspace(context.me);
		const [order] = await Promise.all([
			unlessFailed(
				context.queryClient.ensureQueryData(
					orderQuery(workshopID, params.orderId),
				),
			),
			unlessFailed(
				context.queryClient.ensureQueryData(workshopQuery(workshopID)),
			),
		]);
		const vehicleID = order?.vehicle_id ?? "";
		if (!vehicleID) return;
		await Promise.all([
			unlessFailed(
				context.queryClient.ensureQueryData(
					vehicleQuery(workshopID, vehicleID),
				),
			),
			unlessFailed(
				context.queryClient.ensureQueryData(
					historyQuery(workshopID, vehicleID),
				),
			),
			unlessFailed(
				context.queryClient.ensureQueryData(
					vehicleRecommendationsQuery(workshopID, vehicleID),
				),
			),
		]);
	},
	head: () => ({ meta: [{ title: "Hoja del mecánico · Kilora" }] }),
	component: MechanicSheet,
});

const emptySubscribe = () => () => {};

function getOrderUrl() {
	return window.location.href.replace(/\/hoja$/, "");
}

function getServerOrderUrl() {
	return "";
}

type S = components["schemas"];

const RULED_LINE_KEYS = ["line-1", "line-2", "line-3", "line-4"] as const;

function formatJobParts(parts: S["JobDetail"]["parts"]) {
	return parts
		.map(
			(p) =>
				`${p.name}${p.brand ? ` (${p.brand})` : ""} ×${Number(p.quantity)}`,
		)
		.join(", ");
}

function SheetVehicleInfo({
	order,
	vehicle,
	qr,
}: {
	order: S["WorkOrderDetail"];
	vehicle: S["Vehicle"];
	qr?: string;
}) {
	return (
		<section className="mt-5 grid gap-5 sm:grid-cols-[1fr_auto] print:grid-cols-[1fr_auto]">
			<dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-3 print:grid-cols-3">
				<Field label="Placa">
					<span className="font-mono text-lg font-bold tracking-wider">
						{vehicle.plate || "SIN PLACA"}
					</span>
				</Field>
				<Field label="Vehículo">
					{vehicle.make} {vehicle.model} {vehicle.year ?? ""}
				</Field>
				<Field label="Kilometraje">
					<span className="font-mono">{km(order.odometer_km)}</span>
				</Field>
				<Field label="VIN">
					<span className="font-mono text-xs">{vehicle.vin || "—"}</span>
				</Field>
				<Field label="Cliente">{vehicle.customer?.full_name || "—"}</Field>
				<Field label="Teléfono">
					<span className="font-mono">
						{phone(vehicle.customer?.phone) || "—"}
					</span>
				</Field>
			</dl>
			<figure className="text-center">
				{qr ? (
					<img
						src={qr}
						alt="QR para abrir la orden"
						width="96"
						height="96"
						className="mx-auto size-24"
					/>
				) : (
					<div className="mx-auto size-24" aria-hidden="true" />
				)}
				<figcaption className="mt-1 text-[10px] text-[#667180]">
					Abrir la orden
				</figcaption>
			</figure>
		</section>
	);
}

function SheetJobsSection({ jobs }: { jobs: S["JobDetail"][] }) {
	return (
		<section className="mt-6">
			<h2 className="border-b pb-1 text-[11px] font-bold tracking-widest uppercase">
				Trabajos a realizar
			</h2>
			{jobs.length ? (
				<ul className="mt-2 space-y-2">
					{jobs.map((j) => (
						<li key={j.id} className="flex gap-3 text-sm">
							<span className="mt-0.5 size-4 shrink-0 rounded-sm border-2 border-[#111827]" />
							<div>
								<p className="font-semibold">
									{j.description}
									{j.category && (
										<span className="ml-2 text-xs font-normal text-[#667180]">
											[{categoryLabels[j.category]}]
										</span>
									)}
								</p>
								{j.parts.length > 0 && (
									<p className="text-xs text-[#3f4a58]">
										Piezas: {formatJobParts(j.parts)}
									</p>
								)}
							</div>
						</li>
					))}
				</ul>
			) : (
				<p className="mt-2 text-sm text-[#667180]">Pendiente de diagnóstico.</p>
			)}
		</section>
	);
}

function SheetHistoryColumns({ records }: { records: S["HistoryRecord"][] }) {
	return (
		<div className="mt-6 grid gap-6 sm:grid-cols-2 print:grid-cols-2">
			<section>
				<h2 className="border-b pb-1 text-[11px] font-bold tracking-widest uppercase">
					Último cambio por pieza
				</h2>
				<table className="mt-2 w-full text-sm">
					<tbody>
						{lastByCategory(records).map(({ category, label, record }) => (
							<tr key={category} className="border-b border-dashed">
								<td className="py-1.5 font-medium">{label}</td>
								<td className="py-1.5 text-right font-mono text-xs">
									{record
										? `${day(record.performed_on)} · ${km(record.odometer_km)}`
										: "—"}
								</td>
							</tr>
						))}
					</tbody>
				</table>
			</section>
			<section>
				<h2 className="border-b pb-1 text-[11px] font-bold tracking-widest uppercase">
					Últimos servicios
				</h2>
				{records.length ? (
					<ul className="mt-2 space-y-1.5 text-sm">
						{records.slice(0, 5).map((r) => (
							<li key={r.id} className="flex justify-between gap-3">
								<span className="min-w-0 truncate">{r.summary}</span>
								<span className="shrink-0 font-mono text-xs text-[#3f4a58]">
									{day(r.performed_on)}
								</span>
							</li>
						))}
					</ul>
				) : (
					<p className="mt-2 text-sm text-[#667180]">
						Sin servicios publicados.
					</p>
				)}
			</section>
		</div>
	);
}

function SheetPendingRecommendations({
	pendingRecs,
	currentKm,
}: {
	pendingRecs: S["Recommendation"][];
	currentKm?: number | null;
}) {
	if (!pendingRecs.length) return null;
	return (
		<section className="mt-6">
			<h2 className="border-b pb-1 text-[11px] font-bold tracking-widest uppercase">
				Recomendaciones pendientes
			</h2>
			<ul className="mt-2 space-y-1.5 text-sm">
				{pendingRecs.map((r) => (
					<li key={r.id} className="flex justify-between gap-3">
						<span className="min-w-0">
							{urgency(r, currentKm) === "vencida" && (
								<strong className="mr-1">[VENCIDA]</strong>
							)}
							{r.description}
						</span>
						<span className="shrink-0 font-mono text-xs text-[#3f4a58]">
							{dueText(r)}
						</span>
					</li>
				))}
			</ul>
		</section>
	);
}

function MechanicSheet() {
	const { orderId } = Route.useParams();
	const workshopID = useWorkshopId();
	const order = useQuery({
		...orderQuery(workshopID, orderId),
		enabled: !!workshopID,
	});
	const vehicleID = order.data?.vehicle_id ?? "";
	const vehicle = useQuery({
		...vehicleQuery(workshopID, vehicleID),
		enabled: !!vehicleID,
	});
	const history = useQuery({
		...historyQuery(workshopID, vehicleID),
		enabled: !!vehicleID,
	});
	const workshop = useQuery({
		...workshopQuery(workshopID),
		enabled: !!workshopID,
	});
	const recommendations = useQuery({
		...vehicleRecommendationsQuery(workshopID, vehicleID),
		enabled: !!vehicleID,
	});
	const orderUrl = useSyncExternalStore(
		emptySubscribe,
		getOrderUrl,
		getServerOrderUrl,
	);
	const qr = useDocumentQr(orderUrl, 0, 220);

	if (order.isLoading || vehicle.isLoading)
		return (
			<PageBody className="max-w-4xl">
				<Skeleton className="h-[600px]" />
			</PageBody>
		);
	if (order.error || !order.data || !vehicle.data)
		return (
			<PageBody className="max-w-4xl">
				<Alert variant="destructive">
					<AlertDescription>
						{order.error?.message ??
							vehicle.error?.message ??
							"Orden no disponible"}
					</AlertDescription>
				</Alert>
			</PageBody>
		);

	const o = order.data;
	const v = vehicle.data;
	const records = history.data?.records ?? [];
	const pendingRecs = (recommendations.data ?? []).filter(
		(r) => r.status === "pendiente",
	);

	return (
		<PrintDocument
			appearance="mechanic"
			back={
				<Link
					to="/taller/ordenes/$orderId"
					params={{ orderId: o.id }}
					className="inline-flex items-center gap-1 text-[13px] font-medium text-ink-3 hover:text-foreground"
				>
					<ArrowLeft className="size-3.5" />
					Volver a la orden #{o.number}
				</Link>
			}
			printLabel={
				<>
					<Printer className="size-4" />
					Imprimir hoja
				</>
			}
		>
			<header className="flex items-start justify-between gap-6 border-b-2 border-[#111827] pb-4">
				<div>
					<p className="font-display text-sm font-bold tracking-[0.25em]">
						KILORA
					</p>
					<h1 className="mt-1 font-display text-2xl font-bold">
						Hoja del mecánico
					</h1>
					<p className="mt-0.5 text-sm text-[#3f4a58]">
						{workshop.data?.workshop.name}
					</p>
				</div>
				<div className="text-right">
					<p className="font-mono text-2xl font-bold">#{o.number}</p>
					<p className="text-xs text-[#3f4a58]">
						{date(o.received_at)} · {statusLabel(o.status)}
					</p>
				</div>
			</header>

			<SheetVehicleInfo order={o} vehicle={v} qr={qr} />

			<section className="mt-6 rounded-md border-2 border-[#111827] p-4">
				<h2 className="text-[11px] font-bold tracking-widest uppercase">
					Motivo de ingreso
				</h2>
				<p className="mt-1 text-lg font-semibold">{o.reason}</p>
				{o.public_notes && (
					<p className="mt-1 text-sm text-[#3f4a58]">{o.public_notes}</p>
				)}
			</section>

			<SheetJobsSection jobs={o.jobs} />
			<SheetHistoryColumns records={records} />
			<SheetPendingRecommendations
				pendingRecs={pendingRecs}
				currentKm={o.odometer_km ?? v.last_odometer_km}
			/>

			<section className="mt-6">
				<h2 className="border-b pb-1 text-[11px] font-bold tracking-widest uppercase">
					Observaciones del mecánico
				</h2>
				<div className="mt-1">
					{RULED_LINE_KEYS.map((key) => (
						<div
							key={key}
							className="h-8 border-b border-dashed border-[#c7d0da]"
						/>
					))}
				</div>
			</section>

			<footer className="mt-8 flex justify-between gap-6 text-xs text-[#667180]">
				<span>Sin costos ni notas privadas del taller.</span>
				<span>Firma: ______________________</span>
			</footer>
		</PrintDocument>
	);
}

function Field({ label, children }: { label: string; children: ReactNode }) {
	return (
		<div>
			<dt className="text-[10.5px] font-semibold tracking-wider text-[#667180] uppercase">
				{label}
			</dt>
			<dd className="mt-0.5">{children}</dd>
		</div>
	);
}
