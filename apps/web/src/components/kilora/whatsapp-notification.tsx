import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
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

function notificationRefetchInterval(
	queryStatus: string,
	data: { status: string } | undefined,
) {
	if (queryStatus === "error") return false;
	if (!data || ["queued", "sending"].includes(data.status)) {
		return 2000;
	}
	return false;
}

function notificationStatusMessage({
	sendError,
	currentStatus,
	configPending,
	direct,
	hasWhatsAppURL,
}: {
	sendError: unknown;
	currentStatus?: keyof typeof labels;
	configPending: boolean;
	direct: boolean;
	hasWhatsAppURL: boolean;
}) {
	if (sendError) return errorMessage(sendError);
	if (currentStatus) return labels[currentStatus];
	if (configPending) return "Consultando disponibilidad…";
	if (direct) return "Enviaremos el enlace al teléfono registrado del cliente.";
	if (hasWhatsAppURL) {
		return "Se abrirá WhatsApp con el mensaje y el enlace listos para enviar.";
	}
	return "Se abrirá WhatsApp con el enlace listo para que elijas el contacto.";
}

function NotificationAction({
	direct,
	sendPending,
	hasCurrent,
	configPending,
	manualHref,
	onSend,
}: {
	direct: boolean;
	sendPending: boolean;
	hasCurrent: boolean;
	configPending: boolean;
	manualHref: string;
	onSend: () => void;
}) {
	if (!direct) {
		return (
			<Button asChild size="sm" disabled={configPending}>
				<a href={manualHref} target="_blank" rel="noopener noreferrer">
					<MessageCircle className="size-4" />
					Enviar por WhatsApp
				</a>
			</Button>
		);
	}

	return (
		<div className="flex flex-wrap items-center gap-x-3 gap-y-2">
			<Button
				type="button"
				size="sm"
				loading={sendPending}
				disabled={sendPending || hasCurrent}
				onClick={onSend}
			>
				<MessageCircle className="size-4" />
				{sendPending ? "Preparando envío…" : "Enviar por WhatsApp"}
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
	);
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
	const queryClient = useQueryClient();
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
		onSuccess: (notification) => {
			queryClient.setQueryData(
				queryKeys.workshop.whatsappNotification(workshopID, notification.id),
				notification,
			);
		},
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
		refetchInterval: (query) =>
			notificationRefetchInterval(query.state.status, query.state.data),
	});
	const current = status.data ?? send.data;
	const direct = config.data?.[kind] === true;
	const manualHref = whatsAppURL || shareLink(url);
	const statusMessage = notificationStatusMessage({
		sendError: send.isError ? send.error : null,
		currentStatus: current?.status,
		configPending: config.isPending,
		direct,
		hasWhatsAppURL: Boolean(whatsAppURL),
	});

	return (
		<div className="space-y-2">
			<NotificationAction
				direct={direct}
				sendPending={send.isPending}
				hasCurrent={Boolean(current)}
				configPending={config.isPending}
				manualHref={manualHref}
				onSend={() => send.mutate()}
			/>
			<output className="block text-xs text-ink-3">{statusMessage}</output>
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
