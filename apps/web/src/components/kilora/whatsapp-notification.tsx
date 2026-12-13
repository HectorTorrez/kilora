import { useMutation, useQuery } from "@tanstack/react-query";
import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api, errorMessage, unwrap } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";

const labels = {
	queued: "En cola para enviar por WhatsApp…",
	sending: "Enviando por WhatsApp…",
	accepted: "WhatsApp aceptó el mensaje. Esto no confirma su entrega.",
	failed: "No se pudo enviar. Podés compartir el enlace manualmente.",
	unknown:
		"No pudimos confirmar el envío. Revisá WhatsApp antes de volver a compartir.",
	cancelled:
		"No se envió: el enlace venció, se desactivó o cambió el destinatario.",
};

type NotificationProps = {
	workshopID: string;
	url: string;
	whatsAppURL?: string;
	kind: "quote" | "tracking" | "invitation";
};

function shareLink(url: string) {
	return `https://wa.me/?${new URLSearchParams({ text: url }).toString()}`;
}

export function WhatsAppNotification(props: NotificationProps) {
	return <NotificationControl key={props.url} {...props} />;
}

function NotificationControl({
	workshopID,
	url,
	whatsAppURL,
	kind,
}: NotificationProps) {
	const config = useQuery({
		queryKey: queryKeys.workshop.whatsappConfig(workshopID),
		staleTime: 5 * 60_000,
		queryFn: async ({ signal }) =>
			unwrap(
				await api.GET(
					"/api/v1/workshops/{workshopID}/whatsapp-notifications/config",
					{ params: { path: { workshopID } }, signal },
				),
			),
	});
	const send = useMutation({
		mutationFn: async () =>
			unwrap(
				await api.POST(
					"/api/v1/workshops/{workshopID}/whatsapp-notifications",
					{ params: { path: { workshopID } }, body: { url } },
				),
			),
	});
	const notificationID = send.data?.id;
	const status = useQuery({
		queryKey: queryKeys.workshop.whatsappNotification(
			workshopID,
			notificationID,
		),
		enabled: !!notificationID,
		queryFn: async ({ signal }) => {
			if (!notificationID) throw new Error("Notificación no disponible");
			return unwrap(
				await api.GET(
					"/api/v1/workshops/{workshopID}/whatsapp-notifications/{notificationID}",
					{ params: { path: { workshopID, notificationID } }, signal },
				),
			);
		},
		refetchInterval: (query) => {
			if (query.state.status === "error") return false;
			if (
				!query.state.data ||
				["queued", "sending"].includes(query.state.data.status)
			) {
				return 2000;
			}
			return false;
		},
	});
	const current = status.data ?? send.data;
	const direct = config.data?.[kind] === true;
	const manualHref = whatsAppURL || shareLink(url);
	return (
		<div className="space-y-2">
			{direct ? (
				<div className="flex flex-wrap items-center gap-x-3 gap-y-2">
					<Button
						type="button"
						size="sm"
						loading={send.isPending}
						disabled={send.isPending || !!current}
						onClick={() => send.mutate()}
					>
						<MessageCircle className="size-4" />
						{send.isPending ? "Preparando envío…" : "Enviar por WhatsApp"}
					</Button>
					<a
						href={manualHref}
						target="_blank"
						rel="noopener noreferrer"
						className="text-xs text-ink-3 underline-offset-2 hover:text-foreground hover:underline"
					>
						Abrir en mi WhatsApp
					</a>
				</div>
			) : (
				<Button asChild size="sm" disabled={config.isPending}>
					<a href={manualHref} target="_blank" rel="noopener noreferrer">
						<MessageCircle className="size-4" />
						Enviar por WhatsApp
					</a>
				</Button>
			)}
			<output className="block text-xs text-ink-3">
				{send.isError
					? errorMessage(send.error)
					: current
						? labels[current.status]
						: config.isPending
							? "Consultando disponibilidad…"
							: direct
								? "Enviaremos el enlace al teléfono registrado del cliente."
								: whatsAppURL
									? "Se abrirá WhatsApp con el mensaje y el enlace listos para enviar."
									: "Se abrirá WhatsApp con el enlace listo para que elijas el contacto."}
			</output>
			{status.isError && (
				<p className="text-xs text-destructive">
					No pudimos actualizar el estado.{" "}
					<button
						type="button"
						className="underline"
						onClick={() => status.refetch()}
					>
						Reintentar
					</button>
				</p>
			)}
		</div>
	);
}
