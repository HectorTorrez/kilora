import type { components } from "@kilora/contracts";

type BodyType = components["schemas"]["BodyType"];

export type VehicleModelEntry = {
	name: string;
	bodyType?: BodyType;
};

export type VehicleMakeEntry = {
	make: string;
	models: VehicleModelEntry[];
};

const m = (name: string, bodyType?: BodyType): VehicleModelEntry => ({
	name,
	bodyType,
});

/**
 * Catálogo de marcas y modelos frecuentes en El Salvador y Centroamérica.
 * Permite selección rápida desde lista con tipo de carrocería sugerido, sin
 * impedir ingresar una marca o modelo distinto si no aparece aquí.
 */
export const VEHICLE_CATALOG: VehicleMakeEntry[] = [
	{
		make: "Acura",
		models: [
			m("ILX", "sedan"),
			m("Integra", "sedan"),
			m("MDX", "suv"),
			m("RDX", "suv"),
			m("TLX", "sedan"),
			m("TSX", "sedan"),
		],
	},
	{
		make: "Audi",
		models: [
			m("A1", "hatchback"),
			m("A3", "sedan"),
			m("A4", "sedan"),
			m("A5", "sedan"),
			m("A6", "sedan"),
			m("Q2", "suv"),
			m("Q3", "suv"),
			m("Q5", "suv"),
			m("Q7", "suv"),
			m("Q8", "suv"),
		],
	},
	{
		make: "BMW",
		models: [
			m("Serie 1", "hatchback"),
			m("Serie 2", "sedan"),
			m("Serie 3", "sedan"),
			m("Serie 4", "sedan"),
			m("Serie 5", "sedan"),
			m("X1", "suv"),
			m("X3", "suv"),
			m("X4", "suv"),
			m("X5", "suv"),
			m("X6", "suv"),
		],
	},
	{
		make: "BYD",
		models: [
			m("Atto 3", "suv"),
			m("Dolphin", "hatchback"),
			m("Dolphin Mini", "hatchback"),
			m("Han", "sedan"),
			m("Seal", "sedan"),
			m("Shark", "pickup"),
			m("Song Plus", "suv"),
			m("Tang", "suv"),
			m("Yuan Plus", "suv"),
			m("Yuan Pro", "suv"),
		],
	},
	{
		make: "Changan",
		models: [
			m("Alsvin", "sedan"),
			m("CS15", "suv"),
			m("CS35 Plus", "suv"),
			m("CS55 Plus", "suv"),
			m("CS75 Plus", "suv"),
			m("Hunter", "pickup"),
			m("UNI-K", "suv"),
			m("UNI-T", "suv"),
		],
	},
	{
		make: "Chery",
		models: [
			m("Arrizo 5", "sedan"),
			m("Omoda 5", "suv"),
			m("Tiggo 2", "suv"),
			m("Tiggo 2 Pro", "suv"),
			m("Tiggo 4 Pro", "suv"),
			m("Tiggo 7 Pro", "suv"),
			m("Tiggo 8 Pro", "suv"),
		],
	},
	{
		make: "Chevrolet",
		models: [
			m("Aveo", "sedan"),
			m("Beat", "hatchback"),
			m("Blazer", "suv"),
			m("Captiva", "suv"),
			m("Cavalier", "sedan"),
			m("Colorado", "pickup"),
			m("Cruze", "sedan"),
			m("Equinox", "suv"),
			m("Groove", "suv"),
			m("Malibu", "sedan"),
			m("Montana", "pickup"),
			m("N400", "van"),
			m("Onix", "sedan"),
			m("S10", "pickup"),
			m("Silverado", "pickup"),
			m("Sonic", "hatchback"),
			m("Spark", "hatchback"),
			m("Suburban", "suv"),
			m("Tahoe", "suv"),
			m("Tracker", "suv"),
			m("Trailblazer", "suv"),
			m("Traverse", "suv"),
			m("Trax", "suv"),
		],
	},
	{
		make: "Chrysler",
		models: [m("200", "sedan"), m("300", "sedan"), m("Pacifica", "van")],
	},
	{
		make: "Citroën",
		models: [
			m("Berlingo", "van"),
			m("C3", "hatchback"),
			m("C3 Aircross", "suv"),
			m("C4", "hatchback"),
			m("C5 Aircross", "suv"),
		],
	},
	{
		make: "Daihatsu",
		models: [
			m("Gran Max", "van"),
			m("Sirion", "hatchback"),
			m("Terios", "suv"),
		],
	},
	{
		make: "Dodge",
		models: [
			m("Attitude", "sedan"),
			m("Caliber", "hatchback"),
			m("Challenger", "sedan"),
			m("Charger", "sedan"),
			m("Dakota", "pickup"),
			m("Dart", "sedan"),
			m("Durango", "suv"),
			m("Grand Caravan", "van"),
			m("Journey", "suv"),
			m("Nitro", "suv"),
		],
	},
	{
		make: "Fiat",
		models: [
			m("500", "hatchback"),
			m("Argo", "hatchback"),
			m("Ducato", "van"),
			m("Fiorino", "van"),
			m("Mobi", "hatchback"),
			m("Pulse", "suv"),
			m("Strada", "pickup"),
			m("Toro", "pickup"),
		],
	},
	{
		make: "Ford",
		models: [
			m("Bronco", "suv"),
			m("Bronco Sport", "suv"),
			m("EcoSport", "suv"),
			m("Edge", "suv"),
			m("Escape", "suv"),
			m("Everest", "suv"),
			m("Expedition", "suv"),
			m("Explorer", "suv"),
			m("F-150", "pickup"),
			m("F-250", "pickup"),
			m("F-350", "camion"),
			m("Fiesta", "hatchback"),
			m("Figo", "sedan"),
			m("Focus", "hatchback"),
			m("Fusion", "sedan"),
			m("Maverick", "pickup"),
			m("Mustang", "sedan"),
			m("Ranger", "pickup"),
			m("Territory", "suv"),
			m("Transit", "van"),
		],
	},
	{
		make: "Freightliner",
		models: [m("Cascadia", "camion"), m("M2 106", "camion")],
	},
	{
		make: "Geely",
		models: [
			m("Azkarra", "suv"),
			m("Coolray", "suv"),
			m("Emgrand", "sedan"),
			m("Geometry C", "hatchback"),
			m("GX3 Pro", "suv"),
			m("Okavango", "suv"),
			m("Starray", "suv"),
			m("Tugella", "suv"),
		],
	},
	{
		make: "GMC",
		models: [
			m("Acadia", "suv"),
			m("Canyon", "pickup"),
			m("Sierra", "pickup"),
			m("Terrain", "suv"),
			m("Yukon", "suv"),
		],
	},
	{
		make: "Great Wall",
		models: [
			m("Poer", "pickup"),
			m("Wingle 5", "pickup"),
			m("Wingle 7", "pickup"),
		],
	},
	{
		make: "Haval",
		models: [
			m("Dargo", "suv"),
			m("H6", "suv"),
			m("Jolion", "suv"),
			m("M6 Plus", "suv"),
		],
	},
	{
		make: "Hino",
		models: [
			m("Serie 300", "camion"),
			m("Serie 500", "camion"),
			m("Dutro", "camion"),
		],
	},
	{
		make: "Honda",
		models: [
			m("Accord", "sedan"),
			m("BR-V", "suv"),
			m("City", "sedan"),
			m("Civic", "sedan"),
			m("CR-V", "suv"),
			m("Element", "suv"),
			m("Fit", "hatchback"),
			m("HR-V", "suv"),
			m("Insight", "sedan"),
			m("Odyssey", "van"),
			m("Passport", "suv"),
			m("Pilot", "suv"),
			m("Ridgeline", "pickup"),
			m("WR-V", "suv"),
			m("ZR-V", "suv"),
		],
	},
	{
		make: "Hyundai",
		models: [
			m("Accent", "sedan"),
			m("Atos", "hatchback"),
			m("Creta", "suv"),
			m("Elantra", "sedan"),
			m("Grand i10", "hatchback"),
			m("H-1", "van"),
			m("H100", "camion"),
			m("HD65", "camion"),
			m("HD78", "camion"),
			m("i10", "hatchback"),
			m("i20", "hatchback"),
			m("Ioniq", "hatchback"),
			m("Ioniq 5", "suv"),
			m("Kona", "suv"),
			m("Palisade", "suv"),
			m("Porter", "camion"),
			m("Santa Fe", "suv"),
			m("Sonata", "sedan"),
			m("Stargazer", "van"),
			m("Staria", "van"),
			m("Tucson", "suv"),
			m("Veloster", "hatchback"),
			m("Venue", "suv"),
			m("Verna", "sedan"),
		],
	},
	{
		make: "Infiniti",
		models: [
			m("Q50", "sedan"),
			m("QX50", "suv"),
			m("QX60", "suv"),
			m("QX80", "suv"),
		],
	},
	{
		make: "Isuzu",
		models: [
			m("D-Max", "pickup"),
			m("ELF", "camion"),
			m("FTR", "camion"),
			m("MU-X", "suv"),
			m("NHR", "camion"),
			m("NKR", "camion"),
			m("NLR", "camion"),
			m("NMR", "camion"),
			m("NPR", "camion"),
			m("NQR", "camion"),
		],
	},
	{
		make: "JAC",
		models: [
			m("Frison T6", "pickup"),
			m("Frison T8", "pickup"),
			m("JS2", "suv"),
			m("JS3", "suv"),
			m("JS4", "suv"),
			m("JS6", "suv"),
			m("T6", "pickup"),
			m("T8", "pickup"),
			m("X200", "camion"),
		],
	},
	{
		make: "Jeep",
		models: [
			m("Cherokee", "suv"),
			m("Commander", "suv"),
			m("Compass", "suv"),
			m("Gladiator", "pickup"),
			m("Grand Cherokee", "suv"),
			m("Liberty", "suv"),
			m("Patriot", "suv"),
			m("Renegade", "suv"),
			m("Wrangler", "suv"),
		],
	},
	{
		make: "Kia",
		models: [
			m("Bongo", "camion"),
			m("Carens", "van"),
			m("Carnival", "van"),
			m("Cerato", "sedan"),
			m("EV6", "suv"),
			m("Forte", "sedan"),
			m("K2500", "camion"),
			m("K2700", "camion"),
			m("K3", "sedan"),
			m("K5", "sedan"),
			m("Morning", "hatchback"),
			m("Niro", "suv"),
			m("Optima", "sedan"),
			m("Picanto", "hatchback"),
			m("Rio", "sedan"),
			m("Sedona", "van"),
			m("Seltos", "suv"),
			m("Soluto", "sedan"),
			m("Sonet", "suv"),
			m("Sorento", "suv"),
			m("Soul", "hatchback"),
			m("Sportage", "suv"),
			m("Stonic", "suv"),
			m("Telluride", "suv"),
		],
	},
	{
		make: "Land Rover",
		models: [
			m("Defender", "suv"),
			m("Discovery", "suv"),
			m("Discovery Sport", "suv"),
			m("Range Rover", "suv"),
			m("Range Rover Evoque", "suv"),
			m("Range Rover Sport", "suv"),
			m("Range Rover Velar", "suv"),
		],
	},
	{
		make: "Lexus",
		models: [
			m("ES", "sedan"),
			m("GX", "suv"),
			m("IS", "sedan"),
			m("LX", "suv"),
			m("NX", "suv"),
			m("RX", "suv"),
			m("UX", "suv"),
		],
	},
	{
		make: "Mazda",
		models: [
			m("BT-50", "pickup"),
			m("CX-3", "suv"),
			m("CX-30", "suv"),
			m("CX-5", "suv"),
			m("CX-50", "suv"),
			m("CX-60", "suv"),
			m("CX-7", "suv"),
			m("CX-9", "suv"),
			m("CX-90", "suv"),
			m("Mazda 2", "hatchback"),
			m("Mazda 3", "sedan"),
			m("Mazda 5", "van"),
			m("Mazda 6", "sedan"),
			m("MX-5", "sedan"),
			m("Protegé", "sedan"),
		],
	},
	{
		make: "Mercedes-Benz",
		models: [
			m("Clase A", "hatchback"),
			m("Clase B", "hatchback"),
			m("Clase C", "sedan"),
			m("Clase E", "sedan"),
			m("CLA", "sedan"),
			m("GLA", "suv"),
			m("GLB", "suv"),
			m("GLC", "suv"),
			m("GLE", "suv"),
			m("GLS", "suv"),
			m("Sprinter", "van"),
			m("Vito", "van"),
		],
	},
	{
		make: "MG",
		models: [
			m("GT", "sedan"),
			m("HS", "suv"),
			m("MG3", "hatchback"),
			m("MG4", "hatchback"),
			m("MG5", "sedan"),
			m("One", "suv"),
			m("RX5", "suv"),
			m("RX8", "suv"),
			m("ZS", "suv"),
		],
	},
	{
		make: "MINI",
		models: [
			m("Clubman", "hatchback"),
			m("Cooper", "hatchback"),
			m("Countryman", "suv"),
		],
	},
	{
		make: "Mitsubishi",
		models: [
			m("ASX", "suv"),
			m("Canter", "camion"),
			m("Eclipse Cross", "suv"),
			m("Fuso", "camion"),
			m("Galant", "sedan"),
			m("L200", "pickup"),
			m("L300", "van"),
			m("Lancer", "sedan"),
			m("Mirage", "hatchback"),
			m("Mirage G4", "sedan"),
			m("Montero", "suv"),
			m("Montero Sport", "suv"),
			m("Nativa", "suv"),
			m("Outlander", "suv"),
			m("Outlander Sport", "suv"),
			m("Xpander", "van"),
			m("Xpander Cross", "suv"),
		],
	},
	{
		make: "Nissan",
		models: [
			m("Altima", "sedan"),
			m("Armada", "suv"),
			m("Frontier", "pickup"),
			m("Juke", "suv"),
			m("Kicks", "suv"),
			m("Leaf", "hatchback"),
			m("March", "hatchback"),
			m("Maxima", "sedan"),
			m("Murano", "suv"),
			m("Navara", "pickup"),
			m("Note", "hatchback"),
			m("NP300", "pickup"),
			m("NV350 Urvan", "van"),
			m("Pathfinder", "suv"),
			m("Patrol", "suv"),
			m("Qashqai", "suv"),
			m("Rogue", "suv"),
			m("Sentra", "sedan"),
			m("Tiida", "hatchback"),
			m("Titan", "pickup"),
			m("Urvan", "van"),
			m("Versa", "sedan"),
			m("X-Trail", "suv"),
			m("Xterra", "suv"),
		],
	},
	{
		make: "Peugeot",
		models: [
			m("2008", "suv"),
			m("208", "hatchback"),
			m("3008", "suv"),
			m("301", "sedan"),
			m("308", "hatchback"),
			m("5008", "suv"),
			m("Boxer", "van"),
			m("Expert", "van"),
			m("Landtrek", "pickup"),
			m("Partner", "van"),
			m("Rifter", "van"),
		],
	},
	{
		make: "Porsche",
		models: [
			m("911", "sedan"),
			m("Cayenne", "suv"),
			m("Macan", "suv"),
			m("Panamera", "sedan"),
			m("Taycan", "sedan"),
		],
	},
	{
		make: "RAM",
		models: [
			m("700", "pickup"),
			m("1200", "pickup"),
			m("1500", "pickup"),
			m("2500", "pickup"),
			m("ProMaster", "van"),
			m("ProMaster Rapid", "van"),
			m("V700 Rapid", "van"),
		],
	},
	{
		make: "Renault",
		models: [
			m("Captur", "suv"),
			m("Duster", "suv"),
			m("Kangoo", "van"),
			m("Koleos", "suv"),
			m("Kwid", "hatchback"),
			m("Logan", "sedan"),
			m("Master", "van"),
			m("Oroch", "pickup"),
			m("Sandero", "hatchback"),
			m("Stepway", "hatchback"),
		],
	},
	{
		make: "Scion",
		models: [
			m("iA", "sedan"),
			m("iM", "hatchback"),
			m("tC", "sedan"),
			m("xB", "hatchback"),
			m("xD", "hatchback"),
		],
	},
	{
		make: "Seat",
		models: [
			m("Arona", "suv"),
			m("Ateca", "suv"),
			m("Ibiza", "hatchback"),
			m("León", "hatchback"),
			m("Tarraco", "suv"),
		],
	},
	{
		make: "Subaru",
		models: [
			m("Ascent", "suv"),
			m("Crosstrek", "suv"),
			m("Forester", "suv"),
			m("Impreza", "hatchback"),
			m("Legacy", "sedan"),
			m("Outback", "suv"),
			m("WRX", "sedan"),
			m("XV", "suv"),
		],
	},
	{
		make: "Suzuki",
		models: [
			m("Alto", "hatchback"),
			m("APV", "van"),
			m("Baleno", "hatchback"),
			m("Carry", "camion"),
			m("Celerio", "hatchback"),
			m("Ciaz", "sedan"),
			m("Dzire", "sedan"),
			m("Ertiga", "van"),
			m("Fronx", "suv"),
			m("Grand Vitara", "suv"),
			m("Ignis", "hatchback"),
			m("Jimny", "suv"),
			m("S-Cross", "suv"),
			m("S-Presso", "hatchback"),
			m("Swift", "hatchback"),
			m("SX4", "hatchback"),
			m("Vitara", "suv"),
			m("XL7", "suv"),
		],
	},
	{
		make: "Tesla",
		models: [
			m("Model 3", "sedan"),
			m("Model S", "sedan"),
			m("Model X", "suv"),
			m("Model Y", "suv"),
		],
	},
	{
		make: "Toyota",
		models: [
			m("4Runner", "suv"),
			m("Agya", "hatchback"),
			m("Avanza", "van"),
			m("C-HR", "suv"),
			m("Camry", "sedan"),
			m("Coaster", "van"),
			m("Corolla", "sedan"),
			m("Corolla Cross", "suv"),
			m("Dyna", "camion"),
			m("Echo", "sedan"),
			m("FJ Cruiser", "suv"),
			m("Fortuner", "suv"),
			m("HiAce", "van"),
			m("Highlander", "suv"),
			m("Hilux", "pickup"),
			m("Land Cruiser", "suv"),
			m("Land Cruiser Prado", "suv"),
			m("Matrix", "hatchback"),
			m("Prius", "hatchback"),
			m("Prius C", "hatchback"),
			m("Raize", "suv"),
			m("RAV4", "suv"),
			m("Rush", "suv"),
			m("Sequoia", "suv"),
			m("Sienna", "van"),
			m("Starlet", "hatchback"),
			m("Tacoma", "pickup"),
			m("Tercel", "sedan"),
			m("Tundra", "pickup"),
			m("Venza", "suv"),
			m("Yaris", "sedan"),
			m("Yaris Cross", "suv"),
		],
	},
	{
		make: "Volkswagen",
		models: [
			m("Amarok", "pickup"),
			m("Atlas", "suv"),
			m("Beetle", "hatchback"),
			m("Caddy", "van"),
			m("Crafter", "van"),
			m("CrossFox", "hatchback"),
			m("Gol", "hatchback"),
			m("Golf", "hatchback"),
			m("Jetta", "sedan"),
			m("Nivus", "suv"),
			m("Passat", "sedan"),
			m("Polo", "hatchback"),
			m("Saveiro", "pickup"),
			m("T-Cross", "suv"),
			m("Taos", "suv"),
			m("Teramont", "suv"),
			m("Tiguan", "suv"),
			m("Touareg", "suv"),
			m("Transporter", "van"),
			m("Virtus", "sedan"),
		],
	},
	{
		make: "Volvo",
		models: [
			m("C40", "suv"),
			m("EX30", "suv"),
			m("S60", "sedan"),
			m("S90", "sedan"),
			m("V60", "sedan"),
			m("XC40", "suv"),
			m("XC60", "suv"),
			m("XC90", "suv"),
		],
	},
];

export const VEHICLE_MAKES = VEHICLE_CATALOG.map((entry) => entry.make);

function norm(value: string) {
	return value
		.trim()
		.toLowerCase()
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "");
}

export function findMakeEntry(make: string): VehicleMakeEntry | undefined {
	const key = norm(make);
	if (!key) return undefined;
	return VEHICLE_CATALOG.find((entry) => norm(entry.make) === key);
}

export function modelsForMake(make: string): VehicleModelEntry[] {
	return findMakeEntry(make)?.models ?? [];
}

export function inferBodyType(
	make: string,
	model: string,
): BodyType | undefined {
	const modelKey = norm(model);
	if (!modelKey) return undefined;
	const found = modelsForMake(make).find(
		(entry) => norm(entry.name) === modelKey,
	);
	return found?.bodyType;
}

export function vehicleYearList(): string[] {
	const max = new Date().getFullYear() + 1;
	const min = 1960;
	const years: string[] = [];
	for (let y = max; y >= min; y--) {
		years.push(String(y));
	}
	return years;
}
