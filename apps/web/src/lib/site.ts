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
		q: "¿Cuánto cuesta usar Kilora para mi carro?",
		a: "La cuenta para propietarios es gratuita y no pide tarjeta de crédito. Podés registrar tus vehículos, escanear comprobantes, ver tus próximos mantenimientos, compartir el historial con tu mecánico y generar reportes para venta sin costo.",
	},
	{
		q: "¿Para qué me sirve Kilora?",
		a: "Kilora reúne qué le hicieron a tu carro, cuándo y cuánto pagaste. Podés guardar servicios de cualquier taller, tomar una foto o subir una imagen o PDF del comprobante, recibir recordatorios de mantenimiento y conservar todo aunque tu taller no use Kilora.",
	},
	{
		q: "¿Mi taller necesita usar Kilora?",
		a: "No. Podés crear tu cuenta, registrar tu carro y agregar servicios de cualquier taller. No necesitás una invitación. Si tu taller también usa Kilora, puede invitarte para conectar los servicios que registró.",
	},
	{
		q: "¿Puedo compartir mi historial con un mecánico que no usa Kilora?",
		a: "Sí. Desde tu vehículo podés seleccionar los servicios que querés mostrar y enviar un enlace por WhatsApp válido por 7 días. El mecánico no necesita cuenta, y tus precios, notas y comprobantes se mantienen privados.",
	},
	{
		q: "¿Qué pasa con mi historial si cambio de taller?",
		a: "Lo conservás en tu cuenta y podés seguir agregando servicios, aunque el nuevo taller no use Kilora. Si lo usa, puede invitarte para conectar sus registros a tu cuenta.",
	},
	{
		q: "¿Puedo agregar servicios de antes de usar Kilora?",
		a: "Sí. Podés anotarlos vos, tomar una foto o subir un comprobante JPG, PNG, WebP o PDF de hasta 4 MB. Revisá los datos antes de guardar. El archivo queda adjunto al servicio y solo vos podés descargarlo.",
	},
	{
		q: "¿Necesito instalar una app?",
		a: "No. Kilora se abre desde el navegador de tu teléfono o computadora. Creá tu cuenta y registrá tu carro para empezar. También podés aceptar una invitación si tu taller ya registró servicios en Kilora.",
	},
	{
		q: "¿Qué puede ver otro taller sobre mi carro?",
		a: "Un taller vinculado a tu carro puede consultar los trabajos, las piezas, las fechas y el kilometraje. No ve lo que pagaste, las marcas de los repuestos, las fotos, las notas ni qué otro taller hizo el servicio. Los costos internos y las notas privadas quedan solo en el taller que realizó el trabajo.",
	},
	{
		q: "¿Puedo compartir el historial al vender mi carro?",
		a: "Sí. Desde tu vehículo, creá un Reporte para venta y compartí el enlace con el comprador. Puede ver los servicios, los talleres y el kilometraje durante 30 días, sin ver montos ni notas. También podés imprimirlo o guardarlo como PDF. Si creás otro enlace, el anterior deja de funcionar.",
	},
	{
		q: "¿Está pensado para El Salvador?",
		a: "Sí. Kilora está pensado para talleres independientes y propietarios de vehículos en El Salvador, con precios en dólares y todo en español.",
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
		a: "Sí. Registrá al cliente y su vehículo, prepará la cotización y abrí la orden. Podés enviarle un enlace de seguimiento por WhatsApp sin que cree cuenta, e invitarlo después para que consulte su historial permanente.",
	},
	{
		q: "¿Cómo comparto una cotización o el avance de una orden por WhatsApp?",
		a: "Desde cada cotización u orden generás un enlace de solo lectura para enviar por WhatsApp. En las cotizaciones el cliente ve el detalle sin registrarse; en el seguimiento de orden solo ve el estado, tu mensaje y la entrega estimada, sin precios ni notas internas.",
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
		a: "Tus clientes, cotizaciones y órdenes son de tu taller. No hay permanencia obligatoria y podés imprimir tus hojas y cotizaciones cuando lo necesités; los servicios ya publicados en el historial del propietario permanecen con el dueño del vehículo.",
	},
	{
		q: "¿Kilora reemplaza mi sistema de facturación o inventario?",
		a: "Kilora se enfoca en órdenes, cotizaciones, seguimiento e historial del vehículo. Actualmente no incluye facturación fiscal, inventario, contabilidad ni sincronización con otros sistemas.",
	},
	{
		q: "¿Necesito instalar un programa?",
		a: "No. Abrís Kilora en el navegador de tu computadora o teléfono. Está en español, los montos se registran en dólares estadounidenses y cuenta con soporte directo en El Salvador.",
	},
];

export type LandingAudience = "owner" | "workshop";

export const LANDING_PAGES = {
	owner: {
		path: "/",
		title: "Kilora | Historial de mantenimiento de tu carro en El Salvador",
		description:
			"Guardá servicios, repuestos, gastos y comprobantes de tu carro gratis. Escaneá una foto o PDF, recibí recordatorios y compartí tu historial al venderlo. El Salvador.",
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
			"Organizá clientes, órdenes, plantillas de cotización y seguimiento en vivo por WhatsApp. Servicio web multi-sucursal para talleres en El Salvador.",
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
