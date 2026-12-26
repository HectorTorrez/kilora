import type { components } from "@kilora/contracts";

type S = components["schemas"];

export type IntakeFuelLevel = S["IntakeFuelLevel"];
export type IntakeWarningLight = S["IntakeWarningLight"];
export type IntakeBelonging = S["IntakeBelonging"];
export type IntakePhotoSlot = S["IntakePhotoSlot"];
export type WorkOrderIntakePhotoInput = S["WorkOrderIntakePhotoInput"];
export type WorkOrderIntakePhotoMeta = S["WorkOrderIntakePhotoMeta"];
export type DashboardReading = S["DashboardReading"];

export const FUEL_LEVELS: {
	value: IntakeFuelLevel;
	label: string;
	shortLabel: string;
	percent: number;
}[] = [
	{ value: "vacio", label: "Vacío / Reserva", shortLabel: "Vacío", percent: 8 },
	{ value: "cuarto", label: "1/4 de tanque", shortLabel: "1/4", percent: 25 },
	{ value: "medio", label: "Medio tanque", shortLabel: "1/2", percent: 50 },
	{
		value: "tres_cuartos",
		label: "3/4 de tanque",
		shortLabel: "3/4",
		percent: 75,
	},
	{ value: "lleno", label: "Tanque lleno", shortLabel: "Lleno", percent: 100 },
];

export const WARNING_LIGHTS: {
	value: IntakeWarningLight;
	label: string;
	severity: "critical" | "caution";
}[] = [
	{ value: "check_engine", label: "Check Engine", severity: "caution" },
	{ value: "oil_pressure", label: "Presión de aceite", severity: "critical" },
	{ value: "temperature", label: "Temperatura", severity: "critical" },
	{ value: "battery", label: "Batería / Alternador", severity: "critical" },
	{ value: "brake", label: "Frenos", severity: "critical" },
	{ value: "abs", label: "ABS", severity: "caution" },
	{ value: "airbag", label: "Airbag / SRS", severity: "caution" },
	{ value: "tpms", label: "Presión de llantas", severity: "caution" },
	{ value: "traction", label: "Control de tracción", severity: "caution" },
	{ value: "steering", label: "Dirección asistida", severity: "caution" },
	{ value: "service", label: "Servicio pendiente", severity: "caution" },
	{ value: "low_fuel", label: "Reserva de combustible", severity: "caution" },
];

export const BELONGINGS: { value: IntakeBelonging; label: string }[] = [
	{ value: "llanta_repuesto", label: "Llanta de repuesto" },
	{ value: "gato", label: "Gato" },
	{ value: "llave_ruedas", label: "Llave de ruedas" },
	{ value: "triangulos", label: "Triángulos" },
	{ value: "tarjeta_circulacion", label: "Tarjeta de circulación" },
	{ value: "extintor", label: "Extintor" },
	{ value: "herramientas", label: "Herramientas" },
	{ value: "cargador", label: "Cargador / cables" },
];

export const EXTERIOR_PHOTO_SLOTS: {
	slot: Exclude<IntakePhotoSlot, "dashboard">;
	label: string;
}[] = [
	{ slot: "front", label: "Frente" },
	{ slot: "rear", label: "Atrás" },
	{ slot: "left", label: "Costado izq." },
	{ slot: "right", label: "Costado der." },
];

export const PHOTO_SLOT_LABELS: Record<IntakePhotoSlot, string> = {
	dashboard: "Tablero",
	front: "Frente",
	rear: "Atrás",
	left: "Costado izq.",
	right: "Costado der.",
};

export function fuelLevelMeta(value: IntakeFuelLevel | null | undefined) {
	if (!value) return undefined;
	return FUEL_LEVELS.find((item) => item.value === value);
}

export function warningLightMeta(value: IntakeWarningLight) {
	return (
		WARNING_LIGHTS.find((item) => item.value === value) ?? {
			value,
			label: value,
			severity: "caution" as const,
		}
	);
}

export function belongingLabel(value: IntakeBelonging) {
	return BELONGINGS.find((item) => item.value === value)?.label ?? value;
}

const maxPhotoBytes = 4 * 1024 * 1024;
const maxPhotoDimension = 1600;
const photoQuality = 0.82;

function dataUrlByteLength(dataUrl: string): number {
	const comma = dataUrl.indexOf(",");
	if (comma === -1) return 0;
	const base64 = dataUrl.slice(comma + 1);
	const padding = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0;
	return Math.floor((base64.length * 3) / 4) - padding;
}

function normalizedPhotoName(filename: string, slot: IntakePhotoSlot): string {
	const base = filename
		.replace(/\.[^.]+$/, "")
		.replace(/[^\w.-]+/g, "-")
		.slice(0, 120);
	return `${base || slot}.jpg`;
}

export async function compressIntakePhoto(
	file: File,
	slot: IntakePhotoSlot,
): Promise<WorkOrderIntakePhotoInput> {
	if (file.size === 0) {
		throw new Error("Elige una imagen que no esté vacía.");
	}
	if (file.type && !file.type.startsWith("image/")) {
		throw new Error("Usa una imagen JPG, PNG o WebP.");
	}
	const bitmap = await createImageBitmap(file);
	try {
		const longestSide = Math.max(bitmap.width, bitmap.height);
		const scale =
			longestSide > 0 ? Math.min(1, maxPhotoDimension / longestSide) : 1;
		const canvas = document.createElement("canvas");
		canvas.width = Math.max(1, Math.round(bitmap.width * scale));
		canvas.height = Math.max(1, Math.round(bitmap.height * scale));
		const context = canvas.getContext("2d");
		if (!context) throw new Error("No se pudo preparar la imagen.");
		context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
		const data = canvas.toDataURL("image/jpeg", photoQuality);
		if (dataUrlByteLength(data) > maxPhotoBytes) {
			throw new Error(
				"La imagen supera 4 MB incluso después de comprimirla. Prueba con otra foto.",
			);
		}
		return {
			slot,
			filename: normalizedPhotoName(file.name, slot),
			data,
		};
	} finally {
		bitmap.close();
	}
}

function apiPath(path: string): string {
	const base = import.meta.env.VITE_API_URL;
	return base ? new URL(path, base).toString() : path;
}

export function workshopIntakePhotoUrl(
	workshopID: string,
	orderID: string,
	photoID: string,
): string {
	return apiPath(
		`/api/v1/workshops/${workshopID}/work-orders/${orderID}/intake/photos/${photoID}`,
	);
}

export function publicIntakePhotoUrl(token: string, photoID: string): string {
	return apiPath(
		`/api/v1/public/order-tracking/${token}/intake/photos/${photoID}`,
	);
}

export type IntakeDraftState = {
	odometerKm: string;
	fuelLevel: IntakeFuelLevel | null;
	warningLights: IntakeWarningLight[];
	belongings: IntakeBelonging[];
	exteriorNotes: string;
	photos: Partial<Record<IntakePhotoSlot, WorkOrderIntakePhotoInput>>;
};

export function emptyIntakeDraft(initialKm = ""): IntakeDraftState {
	return {
		odometerKm: initialKm,
		fuelLevel: null,
		warningLights: [],
		belongings: [],
		exteriorNotes: "",
		photos: {},
	};
}

export function hasIntakeDraftData(draft: IntakeDraftState): boolean {
	return (
		draft.odometerKm.trim() !== "" ||
		draft.fuelLevel !== null ||
		draft.warningLights.length > 0 ||
		draft.belongings.length > 0 ||
		draft.exteriorNotes.trim() !== "" ||
		Object.keys(draft.photos).length > 0
	);
}

export function toIntakeInput(
	draft: IntakeDraftState,
): components["schemas"]["WorkOrderIntakeInput"] {
	const km = draft.odometerKm.trim();
	const parsedKm = km ? Number(km) : null;
	const photos = Object.values(draft.photos).filter(
		(photo): photo is WorkOrderIntakePhotoInput => !!photo,
	);
	return {
		odometer_km:
			parsedKm !== null && Number.isFinite(parsedKm) && parsedKm >= 0
				? Math.round(parsedKm)
				: null,
		fuel_level: draft.fuelLevel,
		warning_lights: draft.warningLights,
		belongings: draft.belongings,
		exterior_notes: draft.exteriorNotes.trim() || null,
		photos,
	};
}
