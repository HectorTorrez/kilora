import type { components } from "@kilora/contracts";
import type { BreakUiMode } from "./mode";

type Schemas = components["schemas"];

const WORKSHOP_ID = "11111111-1111-4111-8111-111111111111";
const BRANCH_PRIMARY_ID = "22222222-2222-4222-8222-222222222221";
const BRANCH_SECONDARY_ID = "22222222-2222-4222-8222-222222222222";
const USER_ID = "33333333-3333-4333-8333-333333333331";

const LONG_WORKSHOP_NAME =
	"Taller Automotriz Especializado Centroamericano & Servicios Integrales de Diagnóstico Electrónico S.A. de C.V.";
const LONG_BRANCH_NAME =
	"Sucursal Benachrichtigungseinstellungen — Zona Industrial Metropolitana Poniente";

const LONG_DESCRIPTION =
	"Diagnóstico completo de tren delantero, suspensión neumática, módulo ABS, sensores de oxígeno banco 1 y banco 2, limpieza de inyectores por ultrasonido y recalibración de cuerpo de aceleración electrónico. ".repeat(
		10,
	);

const WORST_PEOPLE = [
	{
		name: "Aleksandra Wiśniewska-Kowalczyk",
		email: "bartholomew.fitzgerald@northwind-industries-holdings.example.com",
		phone: "+50378901234",
	},
	{
		name: "Christopher Alexander Montgomery III",
		email: "first.last+billing-notifications@example.com",
		phone: "+50371234567",
	},
	{
		name: "J",
		email: "a@b.test",
		phone: null,
	},
	{
		name: "Đặng Thị Ngọc Hân",
		email: "ops@sub.department.region.example.test",
		phone: "+50322456789",
	},
	{
		name: "🦊 Fox",
		email: null,
		phone: "+50370001111",
	},
	{
		name: "👩🏽‍💻 Priya",
		email: "priya.nair@enterprise-fleet-management.example.org",
		phone: null,
	},
	{
		name: "نور الهدى عبد الرحمن",
		email: "noor.alhuda@example.com",
		phone: "+50375554444",
	},
	{
		name: "王秀英",
		email: "xiuying.wang@example.org",
		phone: "+50376665555",
	},
	{
		name: "Seán O'Brien-Ó Súilleabháin",
		email: "sean.obrien@example.test",
		phone: "+50377776666",
	},
	{
		name: "María José de la Cruz y Fernández",
		email: "mj.delacruz@example.com",
		phone: null,
	},
	{
		name: "  Sam   Lee ",
		email: "sam.lee@example.com",
		phone: "+50378889999",
	},
	{
		name: "dana",
		email: "dana@example.test",
		phone: null,
	},
	{
		name: "Ólafur Darri Ólafsson",
		email: "olafur.olafsson@reykjavik-motors.example.org",
		phone: "+50379990000",
	},
	{
		name: "Jo",
		email: "jo@example.com",
		phone: "+50371112222",
	},
	{
		name: "Konstantin Oberhauser-Wettstein",
		email: "konstantin.oberhauser-wettstein@example.com",
		phone: "+50372223333",
	},
] as const;

const VEHICLE_SPECS: ReadonlyArray<{
	plate: string | null;
	make: string;
	model: string;
	year: number | null;
	vin: string | null;
	status: Schemas["VehicleStatus"];
	body_type: Schemas["BodyType"] | null;
	odometer: number | null;
}> = [
	{
		plate: "P99999999999",
		make: "Mercedes-Benz",
		model: "AMG GT 63 S E PERFORMANCE 4-Door Coupé Edition",
		year: 2026,
		vin: "WDDZF8KB9LA742819",
		status: "vinculado",
		body_type: "sedan",
		odometer: 1_284_950,
	},
	{
		plate: null,
		make: "Land Rover",
		model: "Range Rover Autobiography Long Wheelbase Plug-In Hybrid",
		year: null,
		vin: null,
		status: "provisional",
		body_type: "suv",
		odometer: 0,
	},
	{
		plate: "P1A",
		make: "A",
		model: "X",
		year: 1970,
		vin: "1HGCM82633A004352",
		status: "archivado",
		body_type: "hatchback",
		odometer: 1,
	},
	{
		plate: "C1234567890",
		make: "Volkswagen",
		model: "Benachrichtigungseinstellungen Transporter Doppelkabine",
		year: 2025,
		vin: "WV2ZZZ7HZKH012345",
		status: "vinculado",
		body_type: "van",
		odometer: 999_999,
	},
	{
		plate: "MB482190",
		make: "Toyota",
		model: "Hilux GR-Sport Double Cab 4x4 <script>alert(1)</script>",
		year: 2024,
		vin: null,
		status: "provisional",
		body_type: "pickup",
		odometer: null,
	},
	{
		plate: "AB901234",
		make: "Hyundai",
		model: "Mighty EX8 Camión Refrigerado de Carga Pesada",
		year: 2023,
		vin: "KMFLA18KPPU123456",
		status: "vinculado",
		body_type: "camion",
		odometer: 450_120,
	},
];

const WORK_ORDER_STATUSES: Schemas["WorkOrderStatus"][] = [
	"recibido",
	"diagnostico",
	"en_reparacion",
	"listo",
	"cancelado",
];

const QUOTE_OUTCOMES: Schemas["CounterQuoteSummary"]["outcome"][] = [
	"pendiente",
	"acepto",
	"rechazo",
	"no_respondio",
];

const PART_CATEGORIES: Schemas["PartCategory"][] = [
	"aceite",
	"frenos",
	"amortiguadores",
	"bateria",
	"llantas",
	"motor",
	"transmision",
	"refrigeracion",
	"electrico",
	"aire_acondicionado",
	"direccion",
	"escape",
	"carroceria",
	"otro",
];

function makeUuid(prefix: string, index: number): string {
	const hex = index.toString(16).padStart(12, "0").slice(-12);
	return `${prefix}-0000-4000-8000-${hex}`;
}

function daysAgoIso(days: number): string {
	return new Date(Date.now() - days * 86_400_000).toISOString();
}

function daysAgoDate(days: number): string {
	return daysAgoIso(days).slice(0, 10);
}

function buildCustomers(
	mode: Exclude<BreakUiMode, "demo">,
): Schemas["Customer"][] {
	if (mode === "empty") return [];
	const count =
		mode === "one" ? 1 : mode === "huge" ? 1284 : WORST_PEOPLE.length;
	return Array.from({ length: count }, (_, i) => {
		const person = WORST_PEOPLE[i % WORST_PEOPLE.length];
		return {
			id: makeUuid("40000000", i + 1),
			full_name:
				i < WORST_PEOPLE.length ? person.name : `${person.name} #${i + 1}`,
			phone: person.phone,
			email: person.email,
			has_account: i % 2 === 0,
			created_at:
				i === 0
					? "2025-12-31T23:30:00-08:00"
					: i === 1
						? "1970-01-01T00:00:00Z"
						: daysAgoIso(i * 3),
			updated_at: daysAgoIso(i),
			vehicle_count:
				mode === "one"
					? 1
					: i === 0
						? 1284
						: i === 1
							? 1
							: i === 2
								? 0
								: (i % 7) + 1,
		};
	});
}

function buildVehicles(
	mode: Exclude<BreakUiMode, "demo">,
): Schemas["Vehicle"][] {
	if (mode === "empty") return [];
	const count = mode === "one" ? 1 : mode === "huge" ? 1284 : 12;
	return Array.from({ length: count }, (_, i) => {
		const spec = VEHICLE_SPECS[i % VEHICLE_SPECS.length];
		const person = WORST_PEOPLE[i % WORST_PEOPLE.length];
		return {
			id: makeUuid("50000000", i + 1),
			status: spec.status,
			plate:
				spec.plate && i >= VEHICLE_SPECS.length
					? `${spec.plate.slice(0, 4)}${String(i).padStart(4, "0")}`
					: spec.plate,
			make: spec.make,
			model: spec.model,
			year: spec.year,
			vin: spec.vin,
			customer:
				i === 2 && mode !== "one"
					? null
					: {
							id: makeUuid("40000000", (i % WORST_PEOPLE.length) + 1),
							full_name: person.name,
							phone: person.phone,
							email: person.email,
						},
			last_odometer_km: spec.odometer,
			last_activity_at:
				i === 0
					? "2025-12-31T23:30:00-08:00"
					: i === 1
						? "1970-01-01T00:00:00Z"
						: daysAgoIso(i * 4),
			created_at: daysAgoIso(i * 15 + 1),
			owner_linked: spec.status === "vinculado",
			owner_name: spec.status === "vinculado" ? person.name : undefined,
			body_type: spec.body_type,
		};
	});
}

function buildWorkOrderSummaries(
	mode: Exclude<BreakUiMode, "demo">,
): Schemas["WorkOrderSummary"][] {
	if (mode === "empty") return [];
	const count = mode === "one" ? 1 : mode === "huge" ? 1284 : 10;
	const reasons = [
		"Ruido metálico fuerte en tren delantero al frenar en pendiente y vibración en volante arriba de 80 km/h — revisar discos, pastillas, terminales de dirección y bujes",
		"<script>alert(1)</script> &amp; **cambio urgente** de aceite sintético",
		"Línea uno\nLínea dos con salto de línea inesperado en motivo de ingreso",
		"Benachrichtigungseinstellungen — falla intermitente en tablero",
		"https://example.com/workspaces/kilora/orders/9f8e7d6c5b4a?tab=diagnostics&filter=unresolved",
		"A",
		LONG_DESCRIPTION,
	];
	return Array.from({ length: count }, (_, i) => {
		const spec = VEHICLE_SPECS[i % VEHICLE_SPECS.length];
		return {
			id: makeUuid("60000000", i + 1),
			branch_id: i % 2 === 0 ? BRANCH_PRIMARY_ID : BRANCH_SECONDARY_ID,
			vehicle_id: makeUuid("50000000", (i % 6) + 1),
			number: mode === "one" ? 1 : 100000 + count - i,
			status: WORK_ORDER_STATUSES[i % WORK_ORDER_STATUSES.length],
			reason: reasons[i % reasons.length],
			plate: spec.plate,
			make: spec.make,
			model: spec.model,
			received_at:
				i === 0
					? new Date().toISOString()
					: i === 1
						? "2025-12-31T23:30:00-08:00"
						: i === 2
							? "1970-01-01T00:00:00Z"
							: daysAgoIso(i * 5),
		};
	});
}

function buildQuoteItems(
	mode: Exclude<BreakUiMode, "demo">,
): Schemas["QuoteItem"][] {
	if (mode === "empty") return [];
	if (mode === "one") {
		return [
			{
				kind: "repuesto",
				description: "Filtro de aceite OEM",
				brand: "Bosch",
				quantity: "1",
				unit_price: "15.00",
				part: "filtro_aceite",
			},
		];
	}
	const base: Schemas["QuoteItem"][] = [
		{
			kind: "repuesto",
			description:
				"Juego completo de discos perforados cerámicos delanteros de alto rendimiento con sensores de desgaste incluidos y tornillería inoxidable",
			brand: "Brembo Carbon-Ceramic Performance Racing Series International",
			quantity: "1284.50",
			unit_price: "9876.54",
			part: "discos_delanteros",
		},
		{
			kind: "mano_de_obra",
			description:
				"Paramètres de confidentialité et de sécurité — recalibración electrónica completa en banco de pruebas",
			brand: null,
			quantity: "1",
			unit_price: "0.30000000000000004",
			part: "pastillas_delanteras",
		},
		{
			kind: "repuesto",
			description: "<script>alert(1)</script> &amp; **Kit de distribución**",
			brand: "A",
			quantity: "2",
			unit_price: "12345678.90",
			part: "correa_distribucion",
		},
		{
			kind: "mano_de_obra",
			description: "Descuento aplicado por garantía previa",
			brand: null,
			quantity: "1",
			unit_price: "-42.50",
			part: null,
		},
	];
	if (mode === "huge") {
		return Array.from({ length: 120 }, (_, i) => ({
			...base[i % base.length],
			description: `${base[i % base.length].description} (#${i + 1})`,
		}));
	}
	return base;
}

function buildWorkOrderDetail(
	orderId: string,
	mode: Exclude<BreakUiMode, "demo">,
): Schemas["WorkOrderDetail"] {
	const items = buildQuoteItems(mode);
	const jobs: Schemas["JobDetail"][] =
		mode === "empty"
			? []
			: mode === "one"
				? [
						{
							id: makeUuid("61000000", 1),
							work_order_id: orderId,
							position: 1,
							description: "Cambio de aceite",
							category: "aceite",
							labor_price: "25.00",
							internal_cost: "10.00",
							mechanic_notes: null,
							currency: "USD",
							parts: [
								{
									id: makeUuid("62000000", 1),
									job_id: makeUuid("61000000", 1),
									name: "Filtro de aceite",
									brand: "Mann",
									model: "W712",
									quantity: "1",
									unit_price: "12.50",
									internal_cost: "6.00",
									currency: "USD",
								},
							],
						},
					]
				: [
						{
							id: makeUuid("61000000", 1),
							work_order_id: orderId,
							position: 1,
							description:
								"Reconstrucción integral de sistema de frenos delanteros y traseros con purga de líquido DOT 4 LV y rectificación de mazas",
							category: "frenos",
							labor_price: "123456.78",
							internal_cost: "45000.00",
							mechanic_notes: LONG_DESCRIPTION,
							currency: "USD",
							parts: [
								{
									id: makeUuid("62000000", 1),
									job_id: makeUuid("61000000", 1),
									name: "Pastillas cerámicas delanteras Benachrichtigungseinstellungen Pro Max Ultra",
									brand: "Brembo Racing International Holdings",
									model: "P85-165-CERAMIC-2026-EXTREME-EDITION",
									quantity: "1284",
									unit_price: "9876.54",
									internal_cost: "4321.00",
									currency: "USD",
								},
								{
									id: makeUuid("62000000", 2),
									job_id: makeUuid("61000000", 1),
									name: "<script>alert(1)</script> &amp; **Líquido DOT 4**",
									brand: null,
									model: null,
									quantity: "1",
									unit_price: "0.30000000000000004",
									internal_cost: null,
									currency: "USD",
								},
							],
						},
						{
							id: makeUuid("61000000", 2),
							work_order_id: orderId,
							position: 2,
							description: "A",
							category: null,
							labor_price: null,
							internal_cost: null,
							mechanic_notes:
								"Línea uno\nLínea dos con enlace largo https://example.com/workspaces/kilora/projects/diagnostics/9f8e7d6c5b4a?tab=notes&filter=unresolved",
							currency: "USD",
							parts: [],
						},
					];

	return {
		id: orderId,
		workshop_id: WORKSHOP_ID,
		branch_id: BRANCH_PRIMARY_ID,
		vehicle_id: makeUuid("50000000", 1),
		number: mode === "one" ? 1 : 987654,
		status: mode === "one" ? "recibido" : "en_reparacion",
		reason:
			mode === "one"
				? "Mantenimiento preventivo"
				: "Ruido metálico fuerte en tren delantero al frenar y testigo ABS encendido intermitentemente — https://example.com/tickets/9f8e7d6c-5b4a-4c3d-8e2f-1a0b9c8d7e6f",
		odometer_km: mode === "one" ? 1 : 1_284_950,
		internal_notes: mode === "empty" ? null : LONG_DESCRIPTION,
		public_notes:
			mode === "empty"
				? null
				: "Nota pública para Aleksandra Wiśniewska-Kowalczyk.\nSegunda línea con <script>alert(1)</script> &amp; **texto**.",
		received_at: "2025-12-31T23:30:00-08:00",
		completed_at: null,
		cancelled_at: null,
		cancel_reason: null,
		created_by: USER_ID,
		jobs,
		quote:
			mode === "empty"
				? undefined
				: {
						items,
						total: mode === "one" ? "15.00" : "12345678.90",
						currency: "USD",
						outcome: mode === "one" ? "pendiente" : "acepto",
						outcome_at: daysAgoIso(1),
						outcome_by: USER_ID,
						shared_at: daysAgoIso(2),
						share_expires_at: daysAgoIso(-10),
					},
		quote_comparison:
			mode === "empty"
				? undefined
				: {
						quote_total: "12345678.90",
						charged_total: "12345636.40",
						difference: "-42.50",
					},
	};
}

function buildHistoryRecords(
	mode: Exclude<BreakUiMode, "demo">,
): Schemas["HistoryRecord"][] {
	if (mode === "empty") return [];
	const count = mode === "one" ? 1 : mode === "huge" ? 1284 : 8;
	const summaries = [
		"Mantenimiento mayor de 100,000 km — cambio de correa de distribución, bomba de agua, tensor hidráulico, refrigerante OEM y recalibración completa",
		"<script>alert(1)</script> &amp; **Cambio de aceite y filtro**",
		"A",
		"Línea uno\nLínea dos en el resumen del servicio para probar altura de tarjeta",
		"Servicio de frenos en https://example.com/talleres/centroamericano/servicio/9f8e7d6c5b4a?ref=factura",
	];
	return Array.from({ length: count }, (_, i) => {
		const isWorkshop = i % 2 === 0;
		return {
			id: makeUuid("70000000", i + 1),
			performed_on:
				i === 0
					? daysAgoDate(0)
					: i === 1
						? "1970-01-01"
						: i === 2
							? "2025-12-31"
							: daysAgoDate(i * 14),
			odometer_km:
				i === 2 && mode !== "one"
					? undefined
					: i === 1
						? 0
						: i === 0
							? 1_284_950
							: Math.max(1, 150_000 - i * 100),
			source: isWorkshop ? "taller" : "propietario",
			summary: summaries[i % summaries.length],
			items:
				i === 2 && mode !== "one"
					? []
					: [
							{
								kind: "trabajo",
								description:
									"Diagnóstico computarizado multipunto y calibración de módulos electrónicos de tracción",
								category: PART_CATEGORIES[i % PART_CATEGORIES.length],
								part: "pastillas_delanteras",
								price: i === 0 ? "12345678.90" : "85.00",
								internal_cost: "40.00",
								mechanic_notes:
									i === 0 ? LONG_DESCRIPTION : "Revisión sin novedades.",
							},
							{
								kind: "pieza",
								description:
									"Juego de pastillas cerámicas Benachrichtigungseinstellungen",
								name: "Pastillas cerámicas",
								category: "frenos",
								part: "discos_delanteros",
								brand: "Brembo International Holdings",
								model: "BRM-9999-PRO-EXTREME",
								quantity: i === 0 ? 1284 : 1,
								price: i === 0 ? "0.30000000000000004" : "120.00",
							},
						],
			total:
				i === 2 && mode !== "one"
					? undefined
					: i === 0
						? "12345678.90"
						: i === 1
							? "-42.50"
							: "205.00",
			currency: "USD",
			workshop_id: isWorkshop ? WORKSHOP_ID : undefined,
			workshop_name: isWorkshop
				? i === 0
					? LONG_WORKSHOP_NAME
					: i === 2
						? "Đặng Thị Ngọc Hân Motors"
						: "Taller نور الهدى Automotriz"
				: i === 1
					? "Servicio Independiente Seán O'Brien-Ó Súilleabháin"
					: undefined,
			workshop_notes: i === 0 ? LONG_DESCRIPTION : undefined,
			internal_cost: isWorkshop ? "543210.00" : undefined,
			internal_notes:
				isWorkshop && i === 0 ? "Nota interna confidencial larga." : undefined,
			workshop_verified_at:
				isWorkshop && i % 4 === 0 ? daysAgoIso(300) : undefined,
			receipt:
				i === 0
					? {
							filename:
								"Q3 Board Deck — FINAL (revised) v12 [approved by legal].pdf",
							content_type: "application/pdf",
							size_bytes: 4_194_304,
						}
					: i === 1
						? {
								filename: "IMG_20250914_183022_HDR_portrait_edited_edited.HEIC",
								content_type: "image/jpeg",
								size_bytes: 1_284_000,
							}
						: undefined,
			corrections:
				i === 0
					? [
							{
								id: makeUuid("71000000", 1),
								changes: { odometer_km: 1_284_950 },
								created_at: daysAgoIso(1),
								reason:
									"Corrección de lectura de odómetro reportada por bartholomew.fitzgerald@northwind-industries-holdings.example.com",
							},
						]
					: undefined,
		};
	});
}

function buildQuotes(
	mode: Exclude<BreakUiMode, "demo">,
): Schemas["CounterQuoteSummary"][] {
	if (mode === "empty") return [];
	const count = mode === "one" ? 1 : mode === "huge" ? 1284 : 10;
	return Array.from({ length: count }, (_, i) => {
		const person = WORST_PEOPLE[i % WORST_PEOPLE.length];
		const spec = VEHICLE_SPECS[i % VEHICLE_SPECS.length];
		return {
			id: makeUuid("80000000", i + 1),
			number: mode === "one" ? 1 : 98000 + count - i,
			customer_name: i === 2 && mode !== "one" ? null : person.name,
			customer_phone: person.phone,
			vehicle_make: spec.make,
			vehicle_model: spec.model,
			vehicle_year: spec.year,
			vehicle_plate: spec.plate,
			total:
				i === 0
					? "12345678.90"
					: i === 1
						? "0.00"
						: i === 2
							? "-42.50"
							: "1284.75",
			currency: "USD",
			outcome: QUOTE_OUTCOMES[i % QUOTE_OUTCOMES.length],
			created_at: i === 0 ? "2025-12-31T23:30:00-08:00" : daysAgoIso(i * 3),
			valid_until: i === 2 ? null : daysAgoDate(-15 + i * 4),
			converted_order_id: i === 1 ? makeUuid("60000000", 1) : null,
			converted_order_number: i === 1 ? 100001 : null,
		};
	});
}

function buildRecommendations(
	mode: Exclude<BreakUiMode, "demo">,
): Schemas["Recommendation"][] {
	if (mode === "empty") return [];
	const count = mode === "one" ? 1 : mode === "huge" ? 1284 : 9;
	const statuses: Schemas["RecommendationStatus"][] = [
		"pendiente",
		"hecha",
		"descartada",
	];
	return Array.from({ length: count }, (_, i) => {
		const spec = VEHICLE_SPECS[i % VEHICLE_SPECS.length];
		return {
			id: makeUuid("90000000", i + 1),
			vehicle_id: makeUuid("50000000", (i % 6) + 1),
			work_order_id: i % 2 === 0 ? makeUuid("60000000", 1) : null,
			description:
				i === 0
					? LONG_DESCRIPTION
					: i === 1
						? "<script>alert(1)</script> &amp; **Cambiar amortiguadores**"
						: i === 2
							? "Benachrichtigungseinstellungen — revisar fuga de refrigerante"
							: `Revisión programada de ${PART_CATEGORIES[i % PART_CATEGORIES.length]} #${i + 1}`,
			category: i === 2 ? null : PART_CATEGORIES[i % PART_CATEGORIES.length],
			due_date:
				i === 0
					? daysAgoDate(45)
					: i === 1
						? daysAgoDate(-3)
						: i === 2
							? null
							: daysAgoDate(-30),
			due_km: i === 0 ? 1_284_950 : i === 1 ? 1 : i === 2 ? null : 120_000,
			status: statuses[i % statuses.length],
			resolved_at: i % 3 !== 0 ? daysAgoIso(2) : null,
			created_at: daysAgoIso(i * 6),
			plate: spec.plate,
			make: spec.make,
			model: spec.model,
		};
	});
}

function buildMembers(mode: Exclude<BreakUiMode, "demo">): Schemas["Member"][] {
	if (mode === "empty") return [];
	const roles: Schemas["Member"]["role"][] = ["admin", "recepcion", "mecanico"];
	const count =
		mode === "one" ? 1 : mode === "huge" ? 1284 : WORST_PEOPLE.length;
	return Array.from({ length: count }, (_, i) => {
		const person = WORST_PEOPLE[i % WORST_PEOPLE.length];
		return {
			id: makeUuid("a0000000", i + 1),
			user_id: i === 0 ? USER_ID : makeUuid("33333333", i + 10),
			full_name:
				i < WORST_PEOPLE.length ? person.name : `${person.name} #${i + 1}`,
			email:
				person.email ??
				`member-${i + 1}@northwind-industries-holdings.example.com`,
			branch_id: i % 2 === 0 ? BRANCH_PRIMARY_ID : BRANCH_SECONDARY_ID,
			branch_name: i % 2 === 0 ? LONG_BRANCH_NAME : "S",
			role: roles[i % roles.length],
			created_at: i === 1 ? "1970-01-01T00:00:00Z" : daysAgoIso(i * 10),
		};
	});
}

function buildAuditEvents(
	mode: Exclude<BreakUiMode, "demo">,
): Schemas["AuditEvent"][] {
	if (mode === "empty") return [];
	const count = mode === "one" ? 1 : mode === "huge" ? 1284 : 12;
	const actions = [
		"work_order.created",
		"work_order.status_changed",
		"quote.shared",
		"customer.updated",
		"vehicle.created",
		"member.added",
	];
	return Array.from({ length: count }, (_, i) => ({
		id: count - i,
		entity: i % 2 === 0 ? "work_order" : "vehicle",
		entity_id: makeUuid("60000000", (i % 5) + 1),
		action: actions[i % actions.length],
		actor_name:
			i === 2 && mode !== "one"
				? null
				: WORST_PEOPLE[i % WORST_PEOPLE.length].name,
		created_at:
			i === 0
				? new Date().toISOString()
				: i === 1
					? "2025-12-31T23:30:00-08:00"
					: daysAgoIso(i * 2),
	}));
}

function buildQuoteTemplates(
	mode: Exclude<BreakUiMode, "demo">,
): Schemas["QuoteTemplate"][] {
	if (mode === "empty") return [];
	const count = mode === "one" ? 1 : mode === "huge" ? 1050 : 6;
	const names = [
		"Servicio mayor de mantenimiento preventivo 100,000 km — vehículos turbo diésel e híbridos enchufables",
		"Benachrichtigungseinstellungen",
		"A",
		"<script>alert(1)</script> &amp; **Frenos completos**",
		"Paquete suspensión delantera + alineación + balanceo computarizado 4 ruedas",
		"Revisión pre-compra multipunto 120 puntos con escáner OEM",
	];
	return Array.from({ length: count }, (_, i) => ({
		id: makeUuid("b0000000", i + 1),
		name: i < names.length ? names[i] : `${names[i % names.length]} #${i + 1}`,
		items: buildQuoteItems(mode === "huge" ? "one" : mode),
		updated_at: daysAgoIso(i * 3),
	}));
}

function buildOwnerVehicles(
	mode: Exclude<BreakUiMode, "demo">,
): Schemas["OwnerVehicle"][] {
	if (mode === "empty") return [];
	const count = mode === "one" ? 1 : mode === "huge" ? 1020 : 6;
	return Array.from({ length: count }, (_, i) => {
		const spec = VEHICLE_SPECS[i % VEHICLE_SPECS.length];
		return {
			id: makeUuid("50000000", i + 1),
			plate: spec.plate,
			make: spec.make,
			model: spec.model,
			year: spec.year,
			status: spec.status,
			last_odometer_km: spec.odometer,
			history_count:
				mode === "one" ? 1 : i === 0 ? 1284 : i === 1 ? 0 : i === 2 ? 1 : 24,
			last_service:
				i === 1 && mode !== "one"
					? null
					: {
							performed_on: daysAgoDate(i * 12),
							summary:
								i === 0
									? "Cambio de aceite sintético 5W-30, filtros OEM y revisión integral de frenos delanteros y traseros"
									: "<script>alert(1)</script> &amp; **Alineación**",
						},
			odometer_readings:
				mode === "one"
					? [{ km: 1, read_at: daysAgoIso(1), source: "propietario" }]
					: [
							{ km: 1_284_950, read_at: daysAgoIso(0), source: "taller" },
							{ km: 1_250_000, read_at: daysAgoIso(90), source: "propietario" },
						],
			workshops:
				i === 1 && mode !== "one"
					? []
					: [
							{ name: LONG_WORKSHOP_NAME, verified_at: daysAgoIso(200) },
							{ name: "Đặng Thị Ngọc Hân Motors", verified_at: null },
						],
			body_type: spec.body_type,
			spending: {
				year: 2026,
				year_total: mode === "one" ? "1.00" : i === 0 ? "12345678.90" : "0.00",
				all_total: mode === "one" ? "1.00" : i === 0 ? "98765432.10" : "0.00",
				priced_count: mode === "one" ? 1 : i === 0 ? 1284 : 0,
			},
			removal: i % 2 === 0 ? "unlink" : "delete",
		};
	});
}

function buildMaintenancePlan(
	mode: Exclude<BreakUiMode, "demo">,
): Schemas["OwnerMaintenancePlan"] {
	const statuses: Schemas["OwnerMaintenanceItem"]["status"][] = [
		"vencido",
		"proximo",
		"programado",
		"sin_kilometraje",
		"sin_historial",
	];
	if (mode === "empty") {
		return {
			items: [],
			email_reminders: false,
			current_odometer_km: null,
			last_odometer_at: null,
			odometer_stale: false,
		};
	}
	const count = mode === "one" ? 1 : mode === "huge" ? 200 : statuses.length;
	const labels = [
		"Cambio de aceite sintético de motor y filtro OEM de alta eficiencia",
		"Pastillas y discos de freno delanteros — Benachrichtigungseinstellungen",
		"A",
		"Rotación, alineación y balanceo de llantas",
		"Reemplazo de líquido refrigerante y revisión de mangueras",
	];
	return {
		items: Array.from({ length: count }, (_, i) => ({
			category: PART_CATEGORIES[i % PART_CATEGORIES.length],
			label:
				i < labels.length
					? labels[i]
					: `${labels[i % labels.length]} #${i + 1}`,
			interval_km: mode === "one" ? 1 : 10_000,
			interval_months: mode === "one" ? 1 : 6,
			custom_interval: i % 2 === 0,
			status: statuses[i % statuses.length],
			last_performed_on: i === 4 ? null : daysAgoDate(120 + i * 30),
			last_summary:
				i === 4
					? null
					: "Servicio anterior registrado en Taller Automotriz Especializado Centroamericano",
			last_odometer_km: i === 4 ? null : 1_275_000,
			due_date: i === 4 ? null : daysAgoDate(i === 0 ? 12 : -20),
			due_km: i === 4 ? null : 1_285_000,
		})),
		email_reminders: true,
		current_odometer_km: mode === "one" ? 1 : 1_284_950,
		last_odometer_at: daysAgoIso(190),
		odometer_stale: mode !== "one",
	};
}

function paginate<T>(items: T[], searchParams: URLSearchParams) {
	const limitRaw = Number(
		searchParams.get("limit") ?? searchParams.get("page_size") ?? 25,
	);
	const limit = Number.isFinite(limitRaw) && limitRaw > 0 ? limitRaw : 25;
	const offsetParam = searchParams.get("offset");
	const pageParam = searchParams.get("page");
	const offset =
		offsetParam !== null
			? Math.max(0, Number(offsetParam) || 0)
			: pageParam !== null
				? Math.max(0, (Number(pageParam) - 1) * limit)
				: 0;
	return {
		items: items.slice(offset, offset + limit),
		total: items.length,
	};
}

function countBy<T extends Record<string, unknown>>(
	items: T[],
	key: keyof T,
): Record<string, number> {
	const counts: Record<string, number> = { "": items.length };
	for (const item of items) {
		const value = String(item[key] ?? "");
		counts[value] = (counts[value] ?? 0) + 1;
	}
	return counts;
}

export function resolveBreakUiGet(
	pathname: string,
	searchParams: URLSearchParams,
	mode: Exclude<BreakUiMode, "demo">,
): unknown | undefined {
	if (pathname === "/api/v1/auth/me") {
		const person = WORST_PEOPLE[0];
		const response: Schemas["Me"] = {
			user: {
				id: USER_ID,
				email: person.email,
				full_name: mode === "one" ? "J" : person.name,
				email_verified_at: daysAgoIso(10),
				phone: person.phone,
				maintenance_emails_enabled: true,
			},
			memberships: [
				{
					workshop_id: WORKSHOP_ID,
					workshop_name: mode === "one" ? "A" : LONG_WORKSHOP_NAME,
					branch_id: BRANCH_PRIMARY_ID,
					branch_name: mode === "one" ? "B" : LONG_BRANCH_NAME,
					role: "admin",
				},
			],
		};
		return response;
	}

	if (pathname === "/api/v1/public/demo") {
		const response: Schemas["DemoInfo"] = {
			enabled: true,
			accounts: [
				{
					role: "taller",
					label: LONG_WORKSHOP_NAME,
					email:
						"bartholomew.fitzgerald@northwind-industries-holdings.example.com",
					password: "demo",
					description: "Cuenta demo en modo break-ui",
				},
				{
					role: "propietario",
					label: "Aleksandra Wiśniewska-Kowalczyk",
					email: "first.last+billing-notifications@example.com",
					password: "demo",
					description: "Propietaria en modo break-ui",
				},
			],
		};
		return response;
	}

	if (/^\/api\/v1\/workshops\/[^/]+\/?$/.test(pathname)) {
		const response: Schemas["WorkshopResult"] = {
			workshop: {
				id: WORKSHOP_ID,
				name: mode === "one" ? "A" : LONG_WORKSHOP_NAME,
				nit: "0614-290185-101-2",
				verified_at: daysAgoIso(400),
				verified_by: "Kilora",
			},
			branches:
				mode === "empty"
					? []
					: mode === "one"
						? [{ id: BRANCH_PRIMARY_ID, name: "Matriz" }]
						: [
								{ id: BRANCH_PRIMARY_ID, name: LONG_BRANCH_NAME },
								{ id: BRANCH_SECONDARY_ID, name: "S" },
							],
			role: "admin",
		};
		return response;
	}

	if (/^\/api\/v1\/workshops\/[^/]+\/vehicles\/page$/.test(pathname)) {
		const all = buildVehicles(mode);
		const counts = countBy(all, "status");
		const statusFilter = searchParams.get("status");
		const filtered = statusFilter
			? all.filter((v) => v.status === statusFilter)
			: all;
		const page = paginate(filtered, searchParams);
		const response: Schemas["VehiclePage"] = { ...page, counts };
		return response;
	}

	if (/^\/api\/v1\/workshops\/[^/]+\/vehicles$/.test(pathname)) {
		return buildVehicles(mode);
	}

	if (
		/^\/api\/v1\/workshops\/[^/]+\/vehicles\/[^/]+\/history$/.test(pathname)
	) {
		const vehicles = buildVehicles(mode === "empty" ? "one" : mode);
		const v = vehicles[0];
		const records = buildHistoryRecords(mode);
		const response: Schemas["History"] = {
			vehicle: {
				id: v.id,
				plate: v.plate,
				make: v.make,
				model: v.model,
				year: v.year,
			},
			records,
			total: records.length,
		};
		return response;
	}

	if (
		/^\/api\/v1\/workshops\/[^/]+\/vehicles\/[^/]+\/invitations$/.test(pathname)
	) {
		if (mode === "empty") return [];
		const statuses: Schemas["Invitation"]["status"][] = [
			"pendiente",
			"aceptada",
			"expirada",
			"revocada",
		];
		const count = mode === "one" ? 1 : statuses.length;
		const response: Schemas["Invitation"][] = Array.from(
			{ length: count },
			(_, i) => ({
				id: makeUuid("c0000000", i + 1),
				email:
					WORST_PEOPLE[i % WORST_PEOPLE.length].email ??
					"bartholomew.fitzgerald@northwind-industries-holdings.example.com",
				status: statuses[i % statuses.length],
				created_at: daysAgoIso(i * 5),
				expires_at: daysAgoIso(-10 + i * 5),
			}),
		);
		return response;
	}

	if (
		/^\/api\/v1\/workshops\/[^/]+\/vehicles\/[^/]+\/recommendations$/.test(
			pathname,
		)
	) {
		return buildRecommendations(mode);
	}

	if (/^\/api\/v1\/workshops\/[^/]+\/vehicles\/[^/]+$/.test(pathname)) {
		const vehicles = buildVehicles(mode === "empty" ? "one" : mode);
		return vehicles[0];
	}

	if (/^\/api\/v1\/workshops\/[^/]+\/work-orders\/page$/.test(pathname)) {
		const all = buildWorkOrderSummaries(mode);
		const counts = countBy(all, "status");
		const statusFilter = searchParams.get("status");
		const filtered = statusFilter
			? all.filter((o) => o.status === statusFilter)
			: all;
		const page = paginate(filtered, searchParams);
		const response: Schemas["WorkOrderPage"] = { ...page, counts };
		return response;
	}

	if (/^\/api\/v1\/workshops\/[^/]+\/work-orders$/.test(pathname)) {
		return buildWorkOrderSummaries(mode);
	}

	if (
		/^\/api\/v1\/workshops\/[^/]+\/work-orders\/[^/]+\/tracking$/.test(pathname)
	) {
		const response: Schemas["OrderTrackingSettings"] = {
			customer_update:
				mode === "empty"
					? null
					: "Vehículo en prueba de ruta después de cambio de discos cerámicos. Enlace de referencia: https://example.com/workspaces/kilora/tracking/9f8e7d6c5b4a?view=full",
			estimated_ready_at: mode === "empty" ? null : daysAgoIso(-2),
			updated_at: daysAgoIso(0),
			share:
				mode === "empty"
					? null
					: {
							shared_at: daysAgoIso(1),
							expires_at: daysAgoIso(-14),
						},
		};
		return response;
	}

	const orderMatch = pathname.match(
		/^\/api\/v1\/workshops\/[^/]+\/work-orders\/([^/]+)$/,
	);
	if (orderMatch) {
		return buildWorkOrderDetail(orderMatch[1], mode);
	}

	if (/^\/api\/v1\/workshops\/[^/]+\/customers\/page$/.test(pathname)) {
		const all = buildCustomers(mode);
		const page = paginate(all, searchParams);
		const response: Schemas["CustomerPage"] = page;
		return response;
	}

	if (/^\/api\/v1\/workshops\/[^/]+\/customers$/.test(pathname)) {
		return buildCustomers(mode);
	}

	const customerMatch = pathname.match(
		/^\/api\/v1\/workshops\/[^/]+\/customers\/([^/]+)$/,
	);
	if (customerMatch) {
		const customer = buildCustomers(mode === "empty" ? "one" : mode)[0];
		const response: Schemas["CustomerDetail"] = {
			...customer,
			id: customerMatch[1],
			vehicles: buildVehicles(mode),
		};
		return response;
	}

	if (/^\/api\/v1\/workshops\/[^/]+\/quotes$/.test(pathname)) {
		const all = buildQuotes(mode);
		const counts = countBy(all, "outcome");
		const outcomeFilter = searchParams.get("outcome");
		const filtered = outcomeFilter
			? all.filter((q) => q.outcome === outcomeFilter)
			: all;
		const response: Schemas["CounterQuoteList"] = {
			items: filtered,
			total: filtered.length,
			counts,
		};
		return response;
	}

	const quoteMatch = pathname.match(
		/^\/api\/v1\/workshops\/[^/]+\/quotes\/([^/]+)$/,
	);
	if (quoteMatch) {
		const person = WORST_PEOPLE[0];
		const spec = VEHICLE_SPECS[0];
		const response: Schemas["CounterQuote"] = {
			id: quoteMatch[1],
			customer_id: makeUuid("40000000", 1),
			number: mode === "one" ? 1 : 987654,
			branch_id: BRANCH_PRIMARY_ID,
			branch_name: mode === "one" ? "Matriz" : LONG_BRANCH_NAME,
			workshop_name: mode === "one" ? "A" : LONG_WORKSHOP_NAME,
			workshop_nit: "0614-290185-101-2",
			verified_at: daysAgoIso(300),
			customer_name: mode === "one" ? "J" : person.name,
			customer_phone: person.phone,
			vehicle_id: makeUuid("50000000", 1),
			vehicle_make: spec.make,
			vehicle_model: spec.model,
			vehicle_year: spec.year,
			vehicle_plate: spec.plate,
			notes: mode === "empty" ? null : LONG_DESCRIPTION,
			valid_until: daysAgoDate(-15),
			items: buildQuoteItems(mode),
			total: mode === "one" ? "15.00" : "12345678.90",
			currency: "USD",
			outcome: "pendiente",
			outcome_at: null,
			outcome_by: null,
			shared_at: daysAgoIso(1),
			share_expires_at: daysAgoIso(-14),
			created_at: "2025-12-31T23:30:00-08:00",
			converted_order_id: null,
			converted_order_number: null,
		};
		return response;
	}

	if (/^\/api\/v1\/workshops\/[^/]+\/quote-templates$/.test(pathname)) {
		const response: Schemas["QuoteTemplateList"] = {
			items: buildQuoteTemplates(mode),
		};
		return response;
	}

	if (/^\/api\/v1\/workshops\/[^/]+\/recommendations$/.test(pathname)) {
		return buildRecommendations(mode);
	}

	if (/^\/api\/v1\/workshops\/[^/]+\/members$/.test(pathname)) {
		return buildMembers(mode);
	}

	if (/^\/api\/v1\/workshops\/[^/]+\/audit\/page$/.test(pathname)) {
		const all = buildAuditEvents(mode);
		const page = paginate(all, searchParams);
		const response: Schemas["AuditEventPage"] = page;
		return response;
	}

	if (/^\/api\/v1\/workshops\/[^/]+\/audit$/.test(pathname)) {
		return buildAuditEvents(mode);
	}

	if (
		/^\/api\/v1\/workshops\/[^/]+\/whatsapp-notifications\/config$/.test(
			pathname,
		)
	) {
		const response: Schemas["WhatsAppConfig"] = {
			quote: true,
			tracking: true,
			invitation: true,
		};
		return response;
	}

	if (
		/^\/api\/v1\/workshops\/[^/]+\/whatsapp-notifications\/[^/]+$/.test(
			pathname,
		)
	) {
		const response: Schemas["WhatsAppNotification"] = {
			id: makeUuid("d0000000", 1),
			status: mode === "worst" ? "failed" : "accepted",
			error_code:
				mode === "worst" ? "131047_REENGAGEMENT_WINDOW_EXPIRED" : null,
		};
		return response;
	}

	if (pathname === "/api/v1/me/vehicles") {
		return buildOwnerVehicles(mode);
	}

	if (/^\/api\/v1\/me\/vehicles\/[^/]+\/history$/.test(pathname)) {
		const vehicle = buildOwnerVehicles(mode === "empty" ? "one" : mode)[0];
		const all = buildHistoryRecords(mode);
		const page = paginate(all, searchParams);
		const response: Schemas["OwnerHistory"] = {
			vehicle: {
				id: vehicle.id,
				plate: vehicle.plate,
				make: vehicle.make,
				model: vehicle.model,
				year: vehicle.year,
			},
			records: page.items,
			total: page.total,
			unfiltered_total: all.length,
			workshops:
				mode === "empty"
					? []
					: [
							LONG_WORKSHOP_NAME,
							"Đặng Thị Ngọc Hân Motors",
							"Taller نور الهدى Automotriz",
						],
		};
		return response;
	}

	if (/^\/api\/v1\/me\/vehicles\/[^/]+\/maintenance$/.test(pathname)) {
		return buildMaintenancePlan(mode);
	}

	if (/^\/api\/v1\/me\/vehicles\/[^/]+\/report$/.test(pathname)) {
		const response: Schemas["VehicleReportState"] = {
			active:
				mode === "empty"
					? null
					: {
							created_at: daysAgoIso(2),
							expires_at: daysAgoIso(-28),
							summary: LONG_DESCRIPTION,
						},
		};
		return response;
	}

	if (/^\/api\/v1\/me\/vehicles\/[^/]+\/mechanic-share$/.test(pathname)) {
		const response: Schemas["MechanicShareState"] = {
			active:
				mode === "empty"
					? null
					: {
							created_at: daysAgoIso(1),
							expires_at: daysAgoIso(-6),
							record_ids: [makeUuid("70000000", 1)],
							include_maintenance: true,
						},
		};
		return response;
	}

	if (/^\/api\/v1\/me\/vehicles\/[^/]+$/.test(pathname)) {
		return buildOwnerVehicles(mode === "empty" ? "one" : mode)[0];
	}

	if (/^\/api\/v1\/public\/quotes\/[^/]+$/.test(pathname)) {
		const spec = VEHICLE_SPECS[0];
		const response: Schemas["PublicQuote"] = {
			workshop_name: mode === "one" ? "A" : LONG_WORKSHOP_NAME,
			verified_at: daysAgoIso(200),
			plate: spec.plate,
			make: spec.make,
			model: spec.model,
			year: spec.year,
			body_type: spec.body_type,
			order_number: mode === "one" ? 1 : 987654,
			quote_number: mode === "one" ? 1 : 987654,
			customer_name: mode === "one" ? "J" : WORST_PEOPLE[0].name,
			notes: mode === "empty" ? null : LONG_DESCRIPTION,
			valid_until: daysAgoDate(-15),
			items: buildQuoteItems(mode),
			total: mode === "one" ? "15.00" : "12345678.90",
			currency: "USD",
			shared_at: daysAgoIso(1),
			share_expires_at: daysAgoIso(-14),
		};
		return response;
	}

	if (/^\/api\/v1\/public\/order-tracking\/[^/]+$/.test(pathname)) {
		const spec = VEHICLE_SPECS[0];
		const response: Schemas["PublicOrderTracking"] = {
			number: mode === "one" ? 1 : 987654,
			status: mode === "one" ? "recibido" : "en_reparacion",
			customer_update: mode === "empty" ? null : LONG_DESCRIPTION,
			estimated_ready_at: mode === "empty" ? null : daysAgoIso(-2),
			updated_at: daysAgoIso(0),
			received_at: "2025-12-31T23:30:00-08:00",
			completed_at: null,
			cancelled_at: null,
			workshop_name: mode === "one" ? "A" : LONG_WORKSHOP_NAME,
			branch_name: mode === "one" ? "Matriz" : LONG_BRANCH_NAME,
			vehicle: {
				make: spec.make,
				model: spec.model,
				year: spec.year,
			},
			expires_at: daysAgoIso(-14),
			intake: null,
		};
		return response;
	}

	if (/^\/api\/v1\/public\/reports\/[^/]+$/.test(pathname)) {
		const spec = VEHICLE_SPECS[0];
		const records = buildHistoryRecords(mode);
		const response: Schemas["PublicVehicleReport"] = {
			vehicle: {
				make: spec.make,
				model: spec.model,
				year: spec.year,
				plate: spec.plate,
				body_type: spec.body_type,
			},
			summary: mode === "empty" ? null : LONG_DESCRIPTION,
			stats: {
				services: records.length,
				workshop_records: mode === "one" ? 1 : Math.ceil(records.length / 2),
				verified_records: mode === "one" ? 1 : Math.floor(records.length / 3),
				owner_records: mode === "one" ? 0 : Math.floor(records.length / 2),
				workshops: mode === "empty" ? 0 : mode === "one" ? 1 : 1284,
				first_performed_on: mode === "empty" ? null : "1970-01-01",
				last_performed_on: mode === "empty" ? null : daysAgoDate(0),
				latest_odometer_km: mode === "empty" ? null : 1_284_950,
			},
			records,
			odometer_readings:
				mode === "empty"
					? []
					: [
							{ km: 1_284_950, read_at: daysAgoIso(0) },
							{ km: 1_200_000, read_at: daysAgoIso(180) },
						],
			created_at: daysAgoIso(2),
			expires_at: daysAgoIso(-28),
		};
		return response;
	}

	if (/^\/api\/v1\/public\/mechanic-shares\/[^/]+$/.test(pathname)) {
		const spec = VEHICLE_SPECS[0];
		const response: Schemas["PublicMechanicShare"] = {
			vehicle: {
				make: spec.make,
				model: spec.model,
				year: spec.year,
				plate: spec.plate,
				body_type: spec.body_type,
			},
			records: buildHistoryRecords(mode),
			maintenance: buildMaintenancePlan(mode).items,
			current_odometer_km: mode === "empty" ? null : 1_284_950,
			created_at: daysAgoIso(1),
			expires_at: daysAgoIso(-6),
		};
		return response;
	}

	if (/^\/api\/v1\/public\/invitations\/[^/]+$/.test(pathname)) {
		const spec = VEHICLE_SPECS[0];
		const response: Schemas["PublicInvitation"] = {
			workshop_name: mode === "one" ? "A" : LONG_WORKSHOP_NAME,
			workshop_verified_at: daysAgoIso(200),
			vehicle: {
				plate: spec.plate,
				make: spec.make,
				model: spec.model,
				year: spec.year,
			},
			email_hint:
				mode === "one"
					? "a@b.test"
					: "bartholomew.fitzgerald@northwind-industries-holdings.example.com",
			expires_at: daysAgoIso(-7),
		};
		return response;
	}

	return undefined;
}
