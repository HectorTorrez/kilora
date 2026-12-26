import type { components } from "@kilora/contracts";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { RefreshCw } from "lucide-react";
import { IntakeSummaryView } from "@/components/kilora/order-intake-card";
import {
	KiloraLink,
	PublicTokenError,
	PublicTokenUnavailable,
} from "@/components/kilora/public-token-page";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import { Card } from "@/components/ui/card";
import { isNotFound } from "@/lib/api";
import { statusLabel } from "@/lib/format";
import { publicIntakePhotoUrl } from "@/lib/intake";
import { publicOrderTrackingQuery, trackingDate } from "@/lib/order-tracking";
import { PUBLIC_TOKEN_HEADERS } from "@/lib/public-token";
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
			{ title: "Estado de tu reparación" },
			{
				name: "description",
				content:
					"Consulta en vivo el avance de la reparación de tu vehículo sin crear cuenta.",
			},
			{ property: "og:type", content: "website" },
			{ property: "og:site_name", content: SITE_NAME },
			{ property: "og:title", content: "Estado de tu reparación" },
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
	headers: () => PUBLIC_TOKEN_HEADERS,
	notFoundComponent: () => (
		<PublicTokenUnavailable
			title="Seguimiento no disponible"
			description="El enlace puede haber vencido o el taller lo desactivó. Pídele un enlace nuevo al taller."
		/>
	),
	errorComponent: () => (
		<PublicTokenError title="No pudimos cargar el seguimiento" />
	),
	component: PublicOrderTracking,
});
function PublicOrderTracking() {
	const { token } = Route.useParams();
	const query = useQuery(publicOrderTrackingQuery(token));
	if (query.error && isNotFound(query.error))
		return (
			<PublicTokenUnavailable
				title="Seguimiento no disponible"
				description="El enlace puede haber vencido o el taller lo desactivó. Pídele un enlace nuevo al taller."
			/>
		);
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
			{data.customer_update && (
				<Card className="gap-3 p-5 shadow-none sm:p-6">
					<h2 className="font-display text-xl font-bold">Mensaje del taller</h2>
					<p className="text-sm leading-relaxed whitespace-pre-line wrap-anywhere">
						{data.customer_update}
					</p>
				</Card>
			)}
			{data.estimated_ready_at && (
				<TrackingEstimateCard estimatedReadyAt={data.estimated_ready_at} />
			)}
			{data.intake && (
				<Card className="gap-4 p-5 shadow-none sm:p-6">
					<h2 className="font-display text-xl font-bold">
						Recepción del vehículo
					</h2>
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
			<KiloraLink />
			<h1 className="font-display text-3xl font-bold wrap-anywhere">
				{data.vehicle.make} {data.vehicle.model}
				{data.vehicle.year ? ` ${data.vehicle.year}` : ""}
			</h1>
			<p className="text-sm text-ink-3 tabular-nums wrap-anywhere">
				{[data.workshop_name, data.branch_name, `orden #${data.number}`]
					.filter(Boolean)
					.join(", ")}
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
					<h2 className="font-display text-2xl font-bold">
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
						Contacta al taller para conocer los siguientes pasos.
					</AlertDescription>
				</Alert>
			) : (
				<RepairProgress status={data.status} />
			)}
			{data.status === "listo" && (
				<p className="text-sm">Coordina la entrega con el taller.</p>
			)}
			<p className="text-xs text-ink-3 tabular-nums">
				Actualizado: {trackingDate(data.updated_at)}
			</p>

			{isError && (
				<Alert variant="destructive">
					<AlertDescription>
						No pudimos actualizar el estado. Intenta de nuevo.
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
			<h2 className="font-display text-xl font-bold">Entrega estimada</h2>
			<p className="text-lg font-medium tabular-nums">
				{trackingDate(estimatedReadyAt)}
			</p>
			<p className="text-xs text-ink-3">Puede cambiar durante la reparación.</p>
		</Card>
	);
}

function TrackingSignupCard() {
	return (
		<Card className="gap-3 border-seal/30 bg-seal-soft/40 p-5 shadow-none sm:p-6">
			<h2 className="font-display text-lg font-bold">
				Guarda este servicio en tu historial
			</h2>
			<p className="text-sm leading-relaxed text-ink-2">
				Con una cuenta gratis guardas los servicios de tu vehículo y recibes
				avisos de mantenimiento.
			</p>
			<div>
				<Link
					to="/registro"
					search={{ redirect: undefined }}
					className={buttonVariants({ size: "lg" })}
				>
					Crear cuenta gratis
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
			<p>Enlace válido hasta el {trackingDate(data.expires_at)}.</p>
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
								active && "text-foreground",
							)}
						>
							{statusLabel(stage)}
							{active && <span className="sr-only"> (etapa actual)</span>}
						</p>
					</li>
				);
			})}
		</ol>
	);
}
