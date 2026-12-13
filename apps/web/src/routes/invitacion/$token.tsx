import type { components } from "@kilora/contracts";
import { useQuery } from "@tanstack/react-query";
import {
	createFileRoute,
	Link,
	notFound,
	useNavigate,
} from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { RequiredMark } from "@/components/ui/form";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { errorMessage, isNotFound } from "@/lib/api";
import { meQuery } from "@/lib/auth";
import { date } from "@/lib/format";
import { invitationQuery, ownerActions, useOwnerMutation } from "@/lib/owner";
import { OG_IMAGE, SITE_NAME } from "@/lib/site";
export const Route = createFileRoute("/invitacion/$token")({
	loader: async ({ context, params }) => {
		const [inv] = await Promise.all([
			context.queryClient
				.ensureQueryData(invitationQuery(params.token))
				.catch((error) => {
					if (isNotFound(error)) return null;
					throw error;
				}),
			context.queryClient.ensureQueryData(meQuery()),
		]);
		if (!inv) throw notFound();
	},
	head: () => ({
		meta: [
			{ title: "Invitación al historial · Kilora" },
			{
				name: "description",
				content:
					"Aceptá la invitación de tu taller para recibir y conservar el historial de mantenimiento de tu vehículo en Kilora.",
			},
			{ property: "og:type", content: "website" },
			{ property: "og:site_name", content: SITE_NAME },
			{ property: "og:title", content: "Invitación al historial · Kilora" },
			{
				property: "og:description",
				content:
					"Tu taller te invitó a conectar el historial de mantenimiento de tu vehículo en Kilora.",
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
	notFoundComponent: InvitationNotFound,
	component: Page,
});

function InvitationUnavailableAlert({ className }: { className?: string }) {
	return (
		<Alert className={className}>
			<AlertTitle>Invitación no disponible</AlertTitle>
			<AlertDescription>
				Puede haber vencido o ya no estar disponible. Pedí un nuevo enlace al
				taller.
			</AlertDescription>
		</Alert>
	);
}

function InvitationNotFound() {
	return (
		<main className="mx-auto max-w-xl space-y-4 px-5 py-16">
			<p className="text-xs font-bold tracking-widest text-seal">
				<Link to="/" className="underline-offset-4 hover:underline">
					KILORA
				</Link>
			</p>
			<InvitationUnavailableAlert />
			<Button variant="outline" asChild>
				<Link to="/">Ir al inicio de Kilora</Link>
			</Button>
		</main>
	);
}
type InvitationData = components["schemas"]["PublicInvitation"];

function invitationMeta(inv: InvitationData) {
	return [
		inv.email_hint ? `Para ${inv.email_hint}` : null,
		inv.expires_at ? `Vence ${date(inv.expires_at)}` : null,
	]
		.filter(Boolean)
		.join(" · ");
}

function InvitationVehicleCard({ inv }: { inv: InvitationData }) {
	const meta = invitationMeta(inv);
	return (
		<Card className="gap-0 p-5 shadow-none">
			<p className="font-mono wrap-anywhere">
				{inv.vehicle?.plate || "Sin placa"}
			</p>
			<p className="mt-2 text-xl font-bold wrap-anywhere">
				{inv.vehicle?.make} {inv.vehicle?.model} {inv.vehicle?.year}
			</p>
			{meta && (
				<p className="mt-3 text-sm text-ink-3 tabular-nums wrap-anywhere">
					{meta}
				</p>
			)}
		</Card>
	);
}

function InvitationAuthActions({ redirect }: { redirect: string }) {
	return (
		<div className="grid gap-3">
			<Button asChild>
				<Link to="/registro" search={{ redirect }}>
					Crear cuenta
				</Link>
			</Button>
			<Button variant="outline" asChild>
				<Link to="/login" search={{ redirect }}>
					Ya tengo cuenta
				</Link>
			</Button>
		</div>
	);
}

function InvitationAcceptForm({
	workshopName,
	token,
}: {
	workshopName: string;
	token: string;
}) {
	const [consent, setConsent] = useState(false);
	const accept = useOwnerMutation(ownerActions.accept);
	const navigate = useNavigate();

	const handleAccept = async () => {
		try {
			const v = await accept.mutateAsync(token);
			toast.success("Invitación aceptada");
			if (v.id) {
				await navigate({
					to: "/mis-vehiculos/$vehicleId",
					params: { vehicleId: v.id },
				});
			}
		} catch (error) {
			toast.error(errorMessage(error));
		}
	};

	return (
		<div className="space-y-4">
			<Label className="flex items-start gap-3 text-sm">
				<Checkbox
					checked={consent}
					onCheckedChange={(checked) => setConsent(checked === true)}
					className="mt-1 shrink-0"
					aria-required={true}
				/>
				<span className="min-w-0 wrap-anywhere">
					Autorizo que {workshopName} registre los servicios de este vehículo en
					mi historial Kilora y acceda a la información compartida con talleres
					vinculados.
					<RequiredMark />
				</span>
			</Label>
			<Button
				className="w-full sm:w-auto"
				loading={accept.isPending}
				disabled={!consent || accept.isPending}
				onClick={handleAccept}
			>
				{accept.isPending ? "Aceptando…" : "Aceptar invitación"}
			</Button>
			{accept.error && (
				<Alert variant="destructive" className="text-destructive">
					<AlertDescription>{accept.error.message}</AlertDescription>
				</Alert>
			)}
		</div>
	);
}

function InvitationDetails({
	inv,
	token,
	authenticated,
}: {
	inv: InvitationData;
	token: string;
	authenticated: boolean;
}) {
	const redirect = `/invitacion/${encodeURIComponent(token)}`;
	return (
		<section className="mt-12 space-y-5">
			<p className="text-sm text-seal">INVITACIÓN AL HISTORIAL</p>
			<h1 className="font-display text-3xl font-bold wrap-anywhere">
				{inv.workshop_name} te invita a Kilora
			</h1>
			{inv.workshop_verified_at && (
				<p className="text-sm text-seal">✓ Taller verificado</p>
			)}
			<InvitationVehicleCard inv={inv} />
			{authenticated ? (
				<InvitationAcceptForm workshopName={inv.workshop_name} token={token} />
			) : (
				<InvitationAuthActions redirect={redirect} />
			)}
		</section>
	);
}

function Page() {
	const { token } = Route.useParams();
	const { data: inv, isLoading } = useQuery(invitationQuery(token));
	const { data: me } = useQuery(meQuery());
	return (
		<main className="mx-auto min-h-dvh max-w-lg px-5 py-10">
			<Link to="/" className="font-display text-xl font-bold tracking-widest">
				KILORA
			</Link>
			{isLoading ? (
				<Skeleton className="mt-10 h-32" aria-label="Cargando invitación…" />
			) : !inv ? (
				<InvitationUnavailableAlert className="mt-12" />
			) : (
				<InvitationDetails
					inv={inv}
					token={token}
					authenticated={Boolean(me)}
				/>
			)}
		</main>
	);
}
