import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { LandingFooter } from "@/components/kilora/landing";
import { CONTACT_EMAIL, SITE_NAME } from "@/lib/site";

export const Route = createFileRoute("/privacidad")({
	head: () => ({
		meta: [
			{ title: `Política de privacidad | ${SITE_NAME}` },
			{
				name: "description",
				content:
					"Cómo Kilora protege el historial de tu vehículo, tus comprobantes privados y la información comercial de tu taller.",
			},
			{ name: "robots", content: "index, follow" },
		],
	}),
	component: PrivacyPage,
});

function PrivacyPage() {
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
						Privacidad
					</span>
				</div>
			</header>
			<main className="frame px-5 py-14 md:px-8 md:py-20">
				<article className="mx-auto max-w-3xl space-y-8">
					<div>
						<p className="font-mono text-xs tracking-widest text-seal uppercase">
							Política de privacidad
						</p>
						<h1 className="mt-3 font-display text-3xl font-bold tracking-tight md:text-4xl">
							Tus datos son tuyos y se comparten solo con límites claros.
						</h1>
						<p className="mt-4 text-base leading-relaxed text-ink-2">
							Kilora está diseñado para separar la información del propietario y
							la información comercial de cada taller desde el servidor, antes
							de mostrarse en pantalla o enviarse a cualquier herramienta de
							asistencia.
						</p>
					</div>

					<section className="space-y-2 border-t pt-6">
						<h2 className="font-display text-xl font-bold">
							1. Información que guardamos
						</h2>
						<p className="leading-relaxed text-ink-2">
							Guardamos únicamente los datos necesarios para brindar el
							servicio: datos de tu cuenta (nombre, correo), vehículos,
							servicios, comprobantes que decidas adjuntar y, en el caso de
							talleres, fichas de clientes, órdenes de trabajo, cotizaciones,
							plantillas, sucursales y registro de actividad del equipo.
						</p>
						<p className="leading-relaxed text-ink-2">
							Para mejorar Kilora registramos, dentro de nuestro propio sistema,
							algunos pasos al agregar un servicio: desde dónde abriste el
							formulario, si lo cerraste sin guardar y si la lectura del recibo
							funcionó. No usamos herramientas de analítica de terceros ni
							guardamos el contenido de lo que escribís en esos registros.
						</p>
					</section>

					<section className="space-y-2 border-t pt-6">
						<h2 className="font-display text-xl font-bold">
							2. Reglas de visibilidad entre propietarios y talleres
						</h2>
						<ul className="list-disc space-y-2 pl-5 leading-relaxed text-ink-2">
							<li>
								<strong>Propietarios:</strong> ves el historial completo de tus
								vehículos, tus comprobantes privados y los montos que pagaste.
								Tus comprobantes nunca se comparten con talleres ni en el
								reporte para venta.
							</li>
							<li>
								<strong>Talleres:</strong> tus costos internos y notas del
								equipo nunca se muestran al propietario ni a otros talleres. Un
								taller distinto que atienda el mismo vehículo solo accede al
								contexto de mantenimiento (trabajo, piezas, fecha y
								kilometraje), sin tu nombre ni tus precios.
							</li>
							<li>
								<strong>Enlaces compartidos:</strong> los enlaces de cotización,
								seguimiento de orden, consulta para mecánico (7 días) y reporte
								para venta (30 días) muestran únicamente los campos previstos y
								pueden revocarse o reemplazarse en cualquier momento.
							</li>
						</ul>
					</section>

					<section className="space-y-2 border-t pt-6">
						<h2 className="font-display text-xl font-bold">
							3. Uso de herramientas de IA y correo
						</h2>
						<p className="leading-relaxed text-ink-2">
							Cuando usás funciones asistidas por IA (como escanear un
							comprobante, explicar un servicio o redactar un borrador de
							cotización), enviamos solo el contexto estricto de esa solicitud
							aplicando las mismas reglas de privacidad. Los correos de
							recordatorio de mantenimiento son opcionales y configurables por
							vehículo.
						</p>
					</section>

					<section className="space-y-2 border-t pt-6">
						<h2 className="font-display text-xl font-bold">
							4. Contacto y solicitudes sobre tus datos
						</h2>
						<p className="leading-relaxed text-ink-2">
							Si tenés preguntas sobre privacidad, querés corregir información o
							solicitar la eliminación de tu cuenta, escribinos a{" "}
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
