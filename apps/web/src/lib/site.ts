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

// Las preguntas visibles y sus datos estructurados comparten la misma fuente.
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
		a: "Solo los trabajos, las piezas, las fechas y el kilometraje. No ve quién hizo el servicio, cuánto pagaste, las marcas de los repuestos, las notas ni las fotos.",
	},
];

export const WORKSHOP_FAQS: Faq[] = [
	{
		q: "¿Qué es Kilora para talleres?",
		a: "Es un servicio web para talleres automotrices independientes en El Salvador. Permite organizar clientes, vehículos, órdenes de trabajo, plantillas de cotización y seguimiento en vivo por sucursal, y compartir el historial de los servicios terminados con sus propietarios.",
	},
	{
		q: "¿Cómo empiezo y cuánto cuesta para mi taller?",
		a: "Durante el piloto inicial el acceso para talleres independientes es de $0 USD al mes, sin tarjeta de crédito ni contratos forzosos. Para talleres con varias sucursales o que buscan puesta en marcha guiada y carga de plantillas, cotizamos un plan de acompañamiento según el número de sucursales.",
	},
	{
		q: "¿Puedo trabajar antes de que mi cliente cree su cuenta?",
		a: "Sí. Registra al cliente y su vehículo, prepara la cotización y abre la orden. Puedes enviarle un enlace de seguimiento por WhatsApp sin que cree cuenta, e invitarlo después para que consulte su historial permanente.",
	},
	{
		q: "¿Cómo comparto una cotización o el avance de una orden por WhatsApp?",
		a: "Desde cada cotización u orden generas un enlace de solo lectura para enviar por WhatsApp. En las cotizaciones el cliente ve el detalle sin registrarse; en el seguimiento de orden solo ve el estado, tu mensaje y la entrega estimada, sin precios ni notas internas.",
	},
	{
		q: "¿Otro taller puede ver mis precios o notas privadas?",
		a: "No. Otro taller vinculado al vehículo solo ve el contexto de mantenimiento: trabajos, piezas, fechas y kilometraje. No ve tus precios, costos, notas, marcas de repuestos ni el nombre de tu taller. Los costos internos y las notas del mecánico tampoco se comparten con el propietario.",
	},
	{
		q: "¿Puedo organizar varias sucursales y miembros del equipo?",
		a: "Sí. Kilora permite gestionar sucursales y asignar miembros con roles de administración, recepción o mecánico. El acceso depende de su rol y de las sucursales asignadas, y cada cambio sensible queda en la bitácora de actividad.",
	},
	{
		q: "¿Qué pasa con los datos de mi taller si dejo de usar el servicio?",
		a: "Tus clientes, cotizaciones y órdenes son de tu taller. No hay permanencia obligatoria y puedes imprimir tus hojas y cotizaciones cuando lo necesites; los servicios ya publicados en el historial del propietario permanecen con el dueño del vehículo.",
	},
	{
		q: "¿Kilora reemplaza mi sistema de facturación o inventario?",
		a: "Kilora se enfoca en órdenes, cotizaciones, seguimiento e historial del vehículo. Actualmente no incluye facturación fiscal, inventario, contabilidad ni sincronización con otros sistemas.",
	},
	{
		q: "¿Necesito instalar un programa?",
		a: "No. Abres Kilora en el navegador de tu computadora o teléfono. Está en español, los montos se registran en dólares estadounidenses y cuenta con soporte directo en El Salvador.",
	},
];

export type LandingAudience = "owner" | "workshop";

export const LANDING_PAGES = {
	owner: {
		path: "/",
		title: "Kilora | Historial de mantenimiento de tu carro en El Salvador",
		description:
			"Guarda servicios, repuestos, gastos y comprobantes de tu carro gratis. Escanea una foto o PDF, recibe recordatorios y comparte tu historial al venderlo. El Salvador.",
		audience: "Propietarios de vehículos en El Salvador",
		category: "LifestyleApplication",
		topic: "Historial de mantenimiento del carro",
		imageAlt:
			"Kilora · Historial de mantenimiento, comprobantes y reporte para venta de tu carro en El Salvador",
		features: [
			"Historial de servicios de cualquier taller",
			"Comprobantes privados en imagen o PDF con escaneo IA",
			"Plan de próximos mantenimientos y recordatorios por correo",
			"Mapa visual de piezas y último cambio por categoría",
			"Enlace de 7 días para compartir con tu mecánico sin precios",
			"Reporte para venta de 30 días sin montos ni notas",
		],
		faqs: OWNER_FAQS,
	},
	workshop: {
		path: "/talleres",
		title:
			"Kilora | Servicio de gestión para talleres automotrices en El Salvador",
		description:
			"Organiza clientes, órdenes, plantillas de cotización y seguimiento en vivo por WhatsApp. Servicio web multi-sucursal para talleres en El Salvador.",
		audience: "Talleres automotrices independientes en El Salvador",
		category: "BusinessApplication",
		topic: "Gestión de talleres automotrices",
		imageAlt:
			"Kilora para talleres · Órdenes, cotizaciones, plantillas y seguimiento por WhatsApp en El Salvador",
		features: [
			"Clientes y vehículos por taller y sucursal",
			"Órdenes desde recepción hasta entrega con hoja del mecánico",
			"Cotizaciones con plantillas reutilizables e IA compartibles por WhatsApp",
			"Seguimiento en vivo de la orden sin llamadas repetidas",
			"Recomendaciones de mantenimiento y comparación cotizado vs. cobrado",
			"Roles, sucursales, bitácora de auditoría y privacidad de costos internos",
		],
		faqs: WORKSHOP_FAQS,
	},
} as const;
