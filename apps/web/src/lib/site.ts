export const SITE_URL = (
	import.meta.env.VITE_SITE_URL || "https://kilora.dev"
).replace(/\/$/, "");

export const SITE_NAME = "Kilora";

export const OG_IMAGE = `${SITE_URL}/og.png`;

export const CONTACT_EMAIL =
	import.meta.env.VITE_CONTACT_EMAIL || "hola@kilora.app";

export const CONTACT_WHATSAPP = (
	import.meta.env.VITE_CONTACT_WHATSAPP || ""
).replace(/\D/g, "");

export const HAS_CONTACT_WHATSAPP = Boolean(CONTACT_WHATSAPP);

export function contactHref(subject: string, message: string) {
	if (CONTACT_WHATSAPP) {
		return `https://wa.me/${CONTACT_WHATSAPP}?text=${encodeURIComponent(message)}`;
	}
	return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
}

export type Faq = { q: string; a: string };

export const OWNER_FAQS: Faq[] = [
	{
		q: "¿Mi taller necesita usar Kilora?",
		a: "No. Tú guardas tus servicios con la foto del recibo o a mano. Si tu taller usa Kilora, te invita a vincular tu carro. Desde ahí, sus servicios aparecen en tu historial.",
	},
	{
		q: "¿Puedo agregar servicios de antes?",
		a: "Sí. Pon la fecha del servicio y, si la tienes, una foto o un PDF del recibo. Queda marcado como agregado por ti.",
	},
	{
		q: "¿Qué pasa si cambio de taller?",
		a: "El historial es tuyo y sigue contigo. Lo que registró el taller anterior no se borra.",
	},
	{
		q: "¿Necesito instalar una app?",
		a: "No. Funciona en el navegador. Si quieres, la instalas en tu teléfono desde ahí, sin pasar por una tienda.",
	},
	{
		q: "¿Qué ve otro taller sobre mi carro?",
		a: "Solo los trabajos, los repuestos, las fechas y el kilometraje. No ve quién hizo el servicio, cuánto pagaste, las marcas de los repuestos, las notas ni las fotos.",
	},
	{
		q: "¿Qué significa que un taller esté verificado?",
		a: "El sello verifica al taller, no cada reparación.",
	},
	{
		q: "¿El historial incluye todo lo que le han hecho al carro?",
		a: "Incluye lo que tú o tus talleres registran en Kilora. No conoce los servicios anteriores que nadie haya agregado.",
	},
];

export const WORKSHOP_FAQS: Faq[] = [
	{
		q: "¿Puedo trabajar antes de que mi cliente cree cuenta?",
		a: "Sí. Registra al cliente y su vehículo, prepara la cotización y abre la orden. Puedes enviar el enlace de seguimiento por WhatsApp sin que cree cuenta e invitarlo después a su historial.",
	},
	{
		q: "¿Otro taller puede ver mis precios o notas privadas?",
		a: "No. Otro taller vinculado solo ve trabajos, repuestos, fechas y kilometraje. Tus precios, costos internos, notas del mecánico, marcas y nombre del taller quedan ocultos.",
	},
	{
		q: "¿Puedo manejar varias sucursales y roles del equipo?",
		a: "Sí. Puedes crear sucursales y asignar roles de administración, recepción o mecánico. Cada cambio sensible queda registrado en Actividad con autor y hora.",
	},
	{
		q: "¿Kilora reemplaza mi facturación o inventario?",
		a: "No. Kilora se enfoca en órdenes, cotizaciones, seguimiento e historial del vehículo. No incluye facturación fiscal DTE, inventario de bodega ni contabilidad.",
	},
	{
		q: "¿Necesito instalar un programa o firmar permanencia?",
		a: "No. Funciona en el navegador de tu computadora o teléfono, en español y USD, sin contratos forzosos. Tus datos siguen siendo de tu taller.",
	},
	{
		q: "¿Qué significa que un taller esté verificado?",
		a: "El sello verifica al taller, no cada reparación.",
	},
];

export type LandingAudience = "owner" | "workshop";

export const LANDING_PAGES = {
	owner: {
		path: "/",
		title: "Kilora: historial de mantenimiento de tu carro en El Salvador",
		description:
			"Guarda servicios, repuestos, gastos y comprobantes de tu carro gratis. Escanea una foto o PDF, recibe recordatorios y comparte tu historial al venderlo. El Salvador.",
		audience: "Propietarios de vehículos en El Salvador",
		category: "LifestyleApplication",
		topic: "Historial de mantenimiento del carro",
		imageAlt:
			"Kilora: historial de mantenimiento, comprobantes y reporte para venta de tu carro en El Salvador",
		features: [
			"Historial de servicios de cualquier taller",
			"Comprobantes privados en imagen o PDF con escaneo IA",
			"Plan de próximos mantenimientos y recordatorios por correo",
			"Mapa visual de repuestos y último cambio por categoría",
			"Enlace de 7 días para compartir con tu mecánico sin precios",
			"Reporte para venta de 30 días sin montos ni notas",
		],
		faqs: OWNER_FAQS,
	},
	workshop: {
		path: "/talleres",
		title:
			"Kilora: servicio de gestión para talleres automotrices en El Salvador",
		description:
			"Organiza clientes, órdenes, plantillas de cotización y seguimiento en vivo por WhatsApp. Servicio web para talleres con una o varias sucursales en El Salvador.",
		audience: "Talleres automotrices independientes en El Salvador",
		category: "BusinessApplication",
		topic: "Gestión de talleres automotrices",
		imageAlt:
			"Kilora para talleres: órdenes, cotizaciones, plantillas y seguimiento por WhatsApp en El Salvador",
		features: [
			"Clientes y vehículos por taller y sucursal",
			"Órdenes desde recepción hasta entrega con hoja del mecánico",
			"Cotizaciones con plantillas reutilizables e IA compartibles por WhatsApp",
			"Seguimiento de la orden para el cliente",
			"Recomendaciones de mantenimiento y comparación entre cotizado y cobrado",
			"Roles, sucursales, registro de actividad y privacidad de costos internos",
		],
		faqs: WORKSHOP_FAQS,
	},
} as const;
