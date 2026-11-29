import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { LandingFooter } from "@/components/kilora/landing";
import { CONTACT_EMAIL, SITE_NAME } from "@/lib/site";

export const Route = createFileRoute("/terminos")({
	head: () => ({
		meta: [
			{ title: `Términos del servicio | ${SITE_NAME}` },
			{
				name: "description",
				content:
					"Condiciones de uso del servicio web de Kilora para propietarios de vehículos y talleres automotrices en El Salvador.",
			},
			{ name: "robots", content: "index, follow" },
		],
	}),
	component: TermsPage,
});

function TermsPage() {
	return (
		<div className="min-h-dvh bg-background">
			<header className="border-b bg-card">
				<div className="frame flex h-14 items-center justify-between px-5 md:px-8">
					<Link
						to="/"
						className="inline-flex items-center gap-2 text-sm font-medium text-ink-2 hover:text-foreground"
					>
						<ArrowLeft className="size-4" aria-hidden="true" />
						Volver a Kilora
					</Link>
					<span className="font-mono text-xs text-ink-3 uppercase">
						Términos
					</span>
				</div>
			</header>
			<main className="frame px-5 py-14 md:px-8 md:py-20">
				<article className="mx-auto max-w-3xl space-y-8">
					<div>
						<p className="font-mono text-xs tracking-widest text-seal uppercase">
							Términos del servicio
						</p>
						<h1 className="mt-3 font-display text-3xl font-bold tracking-tight md:text-4xl">
							Condiciones claras para propietarios y talleres.
						</h1>
						<p className="mt-4 text-base leading-relaxed text-ink-2">
							Al crear una cuenta o utilizar Kilora aceptás estas condiciones de
							uso diseñadas para mantener un historial confiable y transparente.
						</p>
					</div>

					<section className="space-y-2 border-t pt-6">
						<h2 className="font-display text-xl font-bold">
							1. Alcance del servicio
						</h2>
						<p className="leading-relaxed text-ink-2">
							Kilora es una herramienta digital para registrar y consultar
							historiales de mantenimiento vehicular, órdenes de trabajo,
							cotizaciones y seguimiento. Kilora no emite documentos tributarios
							ni sustituye el criterio mecánico profesional ni garantías
							acordadas entre un taller y su cliente.
						</p>
					</section>

					<section className="space-y-2 border-t pt-6">
						<h2 className="font-display text-xl font-bold">
							2. Integridad del historial y correcciones
						</h2>
						<p className="leading-relaxed text-ink-2">
							Los servicios publicados forman parte del historial permanente del
							vehículo. Si se detecta un error, se agrega una corrección fechada
							conservando el registro original para mantener trazabilidad.
						</p>
					</section>

					<section className="space-y-2 border-t pt-6">
						<h2 className="font-display text-xl font-bold">
							3. Responsabilidad sobre los datos ingresados
						</h2>
						<p className="leading-relaxed text-ink-2">
							Cada propietario y cada taller es responsable de la veracidad de
							los registros, precios y comprobantes que sube, así como de
							proteger sus credenciales y gestionar los permisos de su equipo.
							Las herramientas de IA ofrecen borradores y explicaciones que
							siempre deben ser revisadas por el usuario antes de guardarse o
							compartirse.
						</p>
					</section>

					<section className="space-y-2 border-t pt-6">
						<h2 className="font-display text-xl font-bold">
							4. Disponibilidad y soporte
						</h2>
						<p className="leading-relaxed text-ink-2">
							Trabajamos para mantener el servicio disponible y respaldado de
							forma continua. Para soporte, verificación de talleres o consultas
							comerciales, escribinos a{" "}
							<a
								href={`mailto:${CONTACT_EMAIL}`}
								className="font-medium text-seal underline underline-offset-4"
							>
								{CONTACT_EMAIL}
							</a>
							.
						</p>
					</section>
				</article>
			</main>
			<LandingFooter />
		</div>
	);
}
