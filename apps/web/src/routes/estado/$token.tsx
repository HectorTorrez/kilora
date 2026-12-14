import type { components } from "@kilora/contracts";
import { useQuery } from "@tanstack/react-query";
import {
	createFileRoute,
	Link,
	notFound,
	useRouter,
} from "@tanstack/react-router";
import { ArrowRight, Check, Clock, RefreshCw } from "lucide-react";
import { IntakeSummaryView } from "@/components/kilora/order-intake-card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import { Card } from "@/components/ui/card";
import { isNotFound } from "@/lib/api";
import { statusLabel } from "@/lib/format";
import { publicIntakePhotoUrl } from "@/lib/intake";
import { publicOrderTrackingQuery, trackingDate } from "@/lib/order-tracking";
import { OG_IMAGE, SITE_NAME } from "@/lib/site";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/estado/$token")({
	loader: async ({ context, params }) => {
		try {
			await context.queryClient.ensureQueryData(
				publicOrderTrackingQuery(params.token),
			);
		} catch (error) {
			if (isNotFound(error)) throw notFound();
			throw error;
		}
	},
	head: () => ({
		meta: [
			{ title: "Estado de tu reparación · Kilora" },
			{
				name: "description",
				content:
					"Consultá en vivo el avance de la reparación de tu vehículo sin crear cuenta.",
			},
			{ property: "og:type", content: "website" },
			{ property: "og:site_name", content: SITE_NAME },
			{ property: "og:title", content: "Estado de tu reparación · Kilora" },
			{
				property: "og:description",
				content:
					"Seguimiento en vivo del estado de tu vehículo en el taller, compartido por WhatsApp.",
			},
			{ property: "og:image", content: OG_IMAGE },
			{ name: "robots", content: "noindex, nofollow, noarchive" },
			{ name: "referrer", content: "no-referrer" },
		],
	}),
	headers: () => ({
		"Cache-Control": "no-store",
		"Referrer-Policy": "no-referrer",
		"X-Robots-Tag": "noindex, nofollow, noarchive",
	}),
	notFoundComponent: TrackingUnavailable,
	errorComponent: TrackingLoadError,
	component: PublicOrderTracking,
});

function TrackingUnavailable() {
	return (
		<main className="mx-auto max-w-xl px-5 py-16">
			<Card className="gap-4 p-6 shadow-none">
				<p className="text-xs font-semibold tracking-widest text-seal">
					<Link to="/" className="underline-offset-4 hover:underline">
						KILORA
					</Link>
				</p>
				<h1 className="font-display text-2xl font-bold">
					Seguimiento no disponible
				</h1>
				<p className="text-sm text-ink-3">
					El enlace puede haber vencido o el taller lo desactivó. Pedile un
					enlace nuevo al taller.
				</p>
				<div>
					<Button variant="outline" asChild>
						<Link to="/">Ir al inicio de Kilora</Link>
					</Button>
				</div>
			</Card>
		</main>
	);
}
function TrackingLoadError() {
	const router = useRouter();
	return (
		<main className="mx-auto max-w-xl px-5 py-16">
			<Alert variant="destructive">
				<AlertTitle>No pudimos cargar el seguimiento</AlertTitle>
				<AlertDescription>
					Intentá de nuevo en un momento.
					<Button
						type="button"
						variant="outline"
						className="mt-3"
						onClick={() => router.invalidate()}
					>
						Reintentar
					</Button>
				</AlertDescription>
			</Alert>
		</main>
	);
}
function PublicOrderTracking() {
	const { token } = Route.useParams();
	const query = useQuery(publicOrderTrackingQuery(token));
	if (query.error && isNotFound(query.error)) return <TrackingUnavailable />;
	const data = query.data;
	if (!data) return null;
	return (
		<main className="mx-auto max-w-2xl space-y-6 px-5 py-8 sm:py-12">
			<TrackingHeader data={data} />
			<TrackingStatusCard
				data={data}
				isFetching={query.isFetching}
				isError={query.isError}
				onRefresh={() => query.refetch()}
			/>
			<Card className="gap-3 p-5 shadow-none sm:p-6">
				<h2 className="font-display text-xl font-bold">Mensaje del taller</h2>
				<p className="text-sm leading-relaxed whitespace-pre-line wrap-anywhere">
					{data.customer_update ||
						"El taller todavía no publicó un mensaje. El estado de la reparación se muestra arriba."}
				</p>
			</Card>
			{data.estimated_ready_at && (
				<TrackingEstimateCard estimatedReadyAt={data.estimated_ready_at} />
			)}
			{data.intake && (
				<Card className="gap-4 p-5 shadow-none sm:p-6">
					<div className="space-y-1">
						<h2 className="font-display text-xl font-bold">
							Acta de ingreso del vehículo
						</h2>
						<p className="text-xs text-ink-3">
							Constancia de cómo recibió el taller tu vehículo al abrir la
							orden.
						</p>
					</div>
					<IntakeSummaryView
						intake={data.intake}
						photoUrl={(photoID) => publicIntakePhotoUrl(token, photoID)}
					/>
				</Card>
			)}
			{data.status === "listo" && <TrackingSignupCard />}
			<TrackingFooter data={data} />
		</main>
	);
}

function TrackingHeader({
	data,
}: {
	data: components["schemas"]["PublicOrderTracking"];
}) {
	return (
		<header className="space-y-2">
			<p className="text-xs font-bold tracking-widest text-seal">
				<Link to="/" className="underline-offset-4 hover:underline">
					KILORA
				</Link>{" "}
				· SEGUIMIENTO DE REPARACIÓN
			</p>
			<h1 className="font-display text-3xl font-bold wrap-anywhere">
				{data.vehicle.make} {data.vehicle.model}
				{data.vehicle.year ? ` ${data.vehicle.year}` : ""}
			</h1>
			<p className="text-sm text-ink-3 tabular-nums wrap-anywhere">
				{[data.workshop_name, data.branch_name, `Orden #${data.number}`]
					.filter(Boolean)
					.join(" · ")}
			</p>
		</header>
	);
}

function TrackingStatusCard({
	data,
	isFetching,
	isError,
	onRefresh,
}: {
	data: components["schemas"]["PublicOrderTracking"];
	isFetching: boolean;
	isError: boolean;
	onRefresh: () => void;
}) {
	return (
		<Card className="gap-5 p-5 shadow-none sm:p-6">
			<div className="flex flex-wrap items-start justify-between gap-3">
				<div className="min-w-0">
					<p className="text-xs text-ink-3">Estado actual</p>
					<h2 className="mt-1 font-display text-2xl font-bold">
						{data.status === "listo"
							? "Listo para retirar"
							: statusLabel(data.status)}
					</h2>
				</div>
				<Button
					type="button"
					variant="outline"
					className="shrink-0"
					loading={isFetching}
					disabled={isFetching}
					onClick={onRefresh}
				>
					<RefreshCw className="size-4" aria-hidden />
					Actualizar
				</Button>
			</div>
			{data.status === "cancelado" ? (
				<Alert>
					<AlertTitle>La orden fue cancelada</AlertTitle>
					<AlertDescription>
						Contactá al taller para conocer los siguientes pasos.
					</AlertDescription>
				</Alert>
			) : (
				<RepairProgress status={data.status} />
			)}
			{data.status === "listo" && (
				<p className="flex items-start gap-2 text-sm font-medium text-seal">
					<Check className="mt-0.5 size-4 shrink-0" aria-hidden />
					El taller marcó tu vehículo como listo. Coordiná la entrega con el
					taller.
				</p>
			)}
			<p className="text-xs text-ink-3 tabular-nums">
				Última actualización del taller: {trackingDate(data.updated_at)}.
			</p>
			<output className="text-xs text-ink-3">
				{isFetching
					? "Consultando el estado…"
					: "El estado se consulta automáticamente cada 30 segundos mientras esta página está visible."}
			</output>
			{isError && (
				<Alert variant="destructive">
					<AlertDescription>
						No pudimos actualizar el estado. Se muestra la última información
						disponible; usá Actualizar para volver a intentarlo.
					</AlertDescription>
				</Alert>
			)}
		</Card>
	);
}

function TrackingEstimateCard({
	estimatedReadyAt,
}: {
	estimatedReadyAt: string;
}) {
	return (
		<Card className="gap-2 p-5 shadow-none sm:p-6">
			<h2 className="flex items-center gap-2 font-display text-xl font-bold">
				<Clock className="size-5 text-seal" aria-hidden />
				Entrega estimada
			</h2>
			<p className="text-lg font-medium tabular-nums">
				{trackingDate(estimatedReadyAt)}
			</p>
			<p className="text-xs text-ink-3">
				Hora de El Salvador. Es una estimación del taller; puede cambiar durante
				la reparación.
			</p>
		</Card>
	);
}

function TrackingSignupCard() {
	return (
		<Card className="gap-3 border-seal/30 bg-seal-soft/40 p-5 shadow-none sm:p-6">
			<h2 className="font-display text-lg font-bold">
				Conservá el historial de tu vehículo gratis
			</h2>
			<p className="text-sm leading-relaxed text-ink-2">
				Creá tu cuenta gratuita en Kilora para guardar este y futuros servicios,
				escanear recibos y recibir recordatorios de mantenimiento.
			</p>
			<div>
				<Link
					to="/registro"
					search={{ redirect: undefined }}
					className={buttonVariants({ size: "lg" })}
				>
					Crear mi cuenta gratis
					<ArrowRight className="size-4" aria-hidden />
				</Link>
			</div>
		</Card>
	);
}

function TrackingFooter({
	data,
}: {
	data: components["schemas"]["PublicOrderTracking"];
}) {
	return (
		<footer className="space-y-2 text-xs text-ink-3 tabular-nums">
			<p>
				Ingresó al taller el {trackingDate(data.received_at)}
				{data.completed_at
					? `. Marcado como listo el ${trackingDate(data.completed_at)}`
					: ""}
				{data.cancelled_at
					? `. Cancelado el ${trackingDate(data.cancelled_at)}`
					: ""}
				.
			</p>
			<p>
				Enlace válido hasta el {trackingDate(data.expires_at)}. Compartido por
				el taller para consultar el estado sin crear una cuenta.
			</p>
		</footer>
	);
}

const stages: components["schemas"]["WorkOrderStatus"][] = [
	"recibido",
	"diagnostico",
	"en_reparacion",
	"listo",
];
function RepairProgress({
	status,
}: {
	status: components["schemas"]["WorkOrderStatus"];
}) {
	const current = stages.indexOf(status);
	return (
		<ol
			className="grid grid-cols-1 gap-2.5 sm:grid-cols-4 sm:gap-2"
			aria-label="Progreso de la reparación"
		>
			{stages.map((stage, index) => {
				const done = index <= current;
				const active = index === current;
				return (
					<li
						key={stage}
						aria-current={active ? "step" : undefined}
						className="flex items-center gap-3 sm:block"
					>
						<div
							aria-hidden
							className={cn(
								"size-2.5 shrink-0 rounded-full bg-secondary sm:h-1.5 sm:w-full",
								done && "bg-seal",
							)}
						/>
						<p
							className={cn(
								"text-sm text-ink-3 sm:mt-2 sm:text-xs",
								active && "font-semibold text-foreground",
							)}
						>
							{statusLabel(stage)}
							{active && <span className="sr-only"> · Etapa actual</span>}
						</p>
					</li>
				);
			})}
		</ol>
	);
}
