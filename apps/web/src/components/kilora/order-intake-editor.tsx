import {
	AlertTriangle,
	Camera,
	Check,
	Fuel,
	LoaderCircle,
	Sparkles,
	Trash2,
	Upload,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { readDashboardPhoto } from "@/features/taller/order-intake";
import { errorMessage } from "@/lib/api";
import { km as formatKm } from "@/lib/format";
import {
	BELONGINGS,
	compressIntakePhoto,
	type DashboardReading,
	EXTERIOR_PHOTO_SLOTS,
	FUEL_LEVELS,
	fuelLevelMeta,
	type IntakeBelonging,
	type IntakeDraftState,
	type IntakeFuelLevel,
	type IntakePhotoSlot,
	type IntakeWarningLight,
	WARNING_LIGHTS,
	type WorkOrderIntakePhotoInput,
} from "@/lib/intake";
import { cn } from "@/lib/utils";

type AiFeedback = {
	tone: "success" | "info" | "error";
	message: string;
};

function formatReadingFeedback(reading: DashboardReading): string {
	const summaryParts: string[] = [];
	if (reading.odometer_km != null) {
		summaryParts.push(formatKm(reading.odometer_km));
	}
	if (reading.fuel_level) {
		const fuelLabel = fuelLevelMeta(reading.fuel_level)?.shortLabel;
		if (fuelLabel) summaryParts.push(`combustible ${fuelLabel}`);
	}
	if (reading.warning_lights.length > 0) {
		summaryParts.push(
			reading.warning_lights.length === 1
				? "1 testigo encendido"
				: `${reading.warning_lights.length} testigos encendidos`,
		);
	}
	return summaryParts.length > 0
		? `IA leyó el tablero: ${summaryParts.join(" · ")}. Revisá y ajustá si hace falta.`
		: "Foto del tablero adjunta. Revisá los valores y completá lo que falte.";
}

function applyDashboardReading(
	base: IntakeDraftState,
	reading: DashboardReading,
): IntakeDraftState {
	const mergedLights = Array.from(
		new Set([...base.warningLights, ...reading.warning_lights]),
	);
	const nextNotes =
		reading.notes && !base.exteriorNotes.includes(reading.notes)
			? [base.exteriorNotes.trim(), `Tablero: ${reading.notes}`]
					.filter(Boolean)
					.join("\n")
			: base.exteriorNotes;
	return {
		...base,
		odometerKm:
			reading.odometer_km != null
				? String(reading.odometer_km)
				: base.odometerKm,
		fuelLevel: reading.fuel_level ?? base.fuelLevel,
		warningLights: mergedLights,
		exteriorNotes: nextNotes,
	};
}

export function OrderIntakeEditor({
	workshopID,
	value,
	onChange,
	showOdometerInput = true,
	onDashboardOdometerDetected,
	disabled = false,
}: {
	workshopID: string;
	value: IntakeDraftState;
	onChange: (next: IntakeDraftState) => void;
	showOdometerInput?: boolean;
	onDashboardOdometerDetected?: (km: number) => void;
	disabled?: boolean;
}) {
	const [photoError, setPhotoError] = useState<string | null>(null);

	function removePhoto(slot: IntakePhotoSlot) {
		const nextPhotos = { ...value.photos };
		delete nextPhotos[slot];
		onChange({ ...value, photos: nextPhotos });
	}

	async function handleExteriorFile(
		slot: Exclude<IntakePhotoSlot, "dashboard">,
		file?: File,
	) {
		if (!file) return;
		setPhotoError(null);
		try {
			const compressed = await compressIntakePhoto(file, slot);
			onChange({
				...value,
				photos: { ...value.photos, [slot]: compressed },
			});
		} catch (err) {
			setPhotoError(errorMessage(err));
		}
	}

	function toggleLight(light: IntakeWarningLight) {
		const exists = value.warningLights.includes(light);
		onChange({
			...value,
			warningLights: exists
				? value.warningLights.filter((item) => item !== light)
				: [...value.warningLights, light],
		});
	}

	function toggleBelonging(item: IntakeBelonging) {
		const exists = value.belongings.includes(item);
		onChange({
			...value,
			belongings: exists
				? value.belongings.filter((current) => current !== item)
				: [...value.belongings, item],
		});
	}

	return (
		<div className="space-y-5">
			<DashboardScanSection
				workshopID={workshopID}
				value={value}
				onChange={onChange}
				onDashboardOdometerDetected={onDashboardOdometerDetected}
				onError={setPhotoError}
				onRemovePhoto={() => removePhoto("dashboard")}
				disabled={disabled}
			/>

			{photoError && (
				<Alert variant="destructive">
					<AlertDescription className="text-xs">{photoError}</AlertDescription>
				</Alert>
			)}

			{showOdometerInput && (
				<div className="space-y-1.5">
					<Label htmlFor="intake-odometer">Kilometraje al ingreso</Label>
					<Input
						id="intake-odometer"
						type="number"
						inputMode="numeric"
						min={0}
						placeholder="Ej. 84320"
						disabled={disabled}
						value={value.odometerKm}
						onChange={(e) => onChange({ ...value, odometerKm: e.target.value })}
					/>
				</div>
			)}

			<FuelLevelSelector
				value={value.fuelLevel}
				disabled={disabled}
				onSelect={(fuelLevel) => onChange({ ...value, fuelLevel })}
			/>

			<WarningLightsSelector
				selected={value.warningLights}
				disabled={disabled}
				onToggle={toggleLight}
			/>

			<ExteriorPhotosGrid
				photos={value.photos}
				disabled={disabled}
				onSelect={(slot, file) => void handleExteriorFile(slot, file)}
				onRemove={removePhoto}
			/>

			<BelongingsSelector
				selected={value.belongings}
				disabled={disabled}
				onToggle={toggleBelonging}
			/>

			<div className="space-y-1.5">
				<Label htmlFor="intake-exterior-notes">
					Rayones, golpes o detalles previos
				</Label>
				<Textarea
					id="intake-exterior-notes"
					rows={2}
					maxLength={1000}
					disabled={disabled}
					placeholder="Ej. Rayón en bumper delantero derecho, tapa de gasolina floja…"
					value={value.exteriorNotes}
					onChange={(e) =>
						onChange({ ...value, exteriorNotes: e.target.value })
					}
				/>
			</div>
		</div>
	);
}

function DashboardScanSection({
	workshopID,
	value,
	onChange,
	onDashboardOdometerDetected,
	onError,
	onRemovePhoto,
	disabled,
}: {
	workshopID: string;
	value: IntakeDraftState;
	onChange: (next: IntakeDraftState) => void;
	onDashboardOdometerDetected?: (km: number) => void;
	onError: (msg: string | null) => void;
	onRemovePhoto: () => void;
	disabled: boolean;
}) {
	const cameraRef = useRef<HTMLInputElement>(null);
	const uploadRef = useRef<HTMLInputElement>(null);
	const abortRef = useRef<AbortController | null>(null);
	const [readingDashboard, setReadingDashboard] = useState(false);
	const [aiFeedback, setAiFeedback] = useState<AiFeedback | null>(null);
	const dashboardPhoto = value.photos.dashboard;

	useEffect(() => {
		return () => {
			abortRef.current?.abort();
		};
	}, []);

	async function handleDashboardFile(file?: File) {
		if (!file) return;
		abortRef.current?.abort();
		onError(null);
		setAiFeedback(null);
		let compressed: WorkOrderIntakePhotoInput;
		try {
			compressed = await compressIntakePhoto(file, "dashboard");
		} catch (err) {
			onError(errorMessage(err));
			return;
		}
		const withPhoto: IntakeDraftState = {
			...value,
			photos: { ...value.photos, dashboard: compressed },
		};
		onChange(withPhoto);
		const controller = new AbortController();
		abortRef.current = controller;
		setReadingDashboard(true);
		try {
			const reading = await readDashboardPhoto(
				workshopID,
				compressed.data,
				controller.signal,
			);
			if (controller.signal.aborted) return;
			if (!reading.readable) {
				setAiFeedback({
					tone: "info",
					message:
						"La foto quedó adjunta, pero la IA no pudo distinguir el tablero con claridad. Podés completar los datos a mano.",
				});
				return;
			}
			onChange(applyDashboardReading(withPhoto, reading));
			if (reading.odometer_km != null) {
				onDashboardOdometerDetected?.(reading.odometer_km);
			}
			setAiFeedback({
				tone: "success",
				message: formatReadingFeedback(reading),
			});
		} catch (err) {
			if (controller.signal.aborted) return;
			setAiFeedback({
				tone: "error",
				message: `${errorMessage(err)} La foto del tablero quedó adjunta; podés marcar los datos manualmente.`,
			});
		} finally {
			if (abortRef.current === controller) {
				setReadingDashboard(false);
			}
		}
	}

	function handleRemove() {
		abortRef.current?.abort();
		setReadingDashboard(false);
		setAiFeedback(null);
		onRemovePhoto();
	}

	return (
		<div className="rounded-lg border border-seal/30 bg-seal-soft/35 p-4">
			<div className="flex flex-wrap items-start justify-between gap-3">
				<div className="min-w-0 flex-1 space-y-1">
					<p className="flex items-center gap-1.5 text-sm font-semibold">
						<Sparkles className="size-4 text-seal" aria-hidden />
						Foto del tablero con lectura IA
					</p>
					<p className="text-xs text-ink-3">
						Tomá una foto clara del tablero encendido. La IA lee kilometraje,
						combustible y testigos activos para ahorrarte escribirlos.
					</p>
				</div>
				<div className="flex flex-wrap gap-2">
					<Button
						type="button"
						size="sm"
						className="bg-seal text-white hover:bg-seal/90"
						disabled={disabled || readingDashboard}
						onClick={() => cameraRef.current?.click()}
					>
						{readingDashboard ? (
							<LoaderCircle className="size-4 animate-spin" aria-hidden />
						) : (
							<Camera className="size-4" aria-hidden />
						)}
						{readingDashboard
							? "Leyendo tablero…"
							: dashboardPhoto
								? "Cambiar foto"
								: "Tomar foto"}
					</Button>
					<Button
						type="button"
						size="sm"
						variant="outline"
						disabled={disabled || readingDashboard}
						onClick={() => uploadRef.current?.click()}
					>
						<Upload className="size-4" aria-hidden />
						Subir imagen
					</Button>
				</div>
				<input
					ref={cameraRef}
					type="file"
					accept="image/jpeg,image/png,image/webp"
					capture="environment"
					className="hidden"
					onChange={(e) => {
						void handleDashboardFile(e.target.files?.[0]);
						e.target.value = "";
					}}
				/>
				<input
					ref={uploadRef}
					type="file"
					accept="image/jpeg,image/png,image/webp"
					className="hidden"
					onChange={(e) => {
						void handleDashboardFile(e.target.files?.[0]);
						e.target.value = "";
					}}
				/>
			</div>

			{dashboardPhoto && (
				<div className="mt-3 flex items-center gap-3 rounded-md border bg-card p-2">
					<img
						src={dashboardPhoto.data}
						alt="Vista previa del tablero"
						decoding="async"
						className="h-16 w-24 shrink-0 rounded object-cover"
					/>
					<div className="min-w-0 flex-1">
						<p className="truncate text-xs font-medium">
							{dashboardPhoto.filename}
						</p>
						<p className="text-[11px] text-ink-3">
							Se guarda en el acta inmutable de recepción.
						</p>
					</div>
					<Button
						type="button"
						variant="ghost"
						size="icon"
						className="size-8 shrink-0 text-ink-3 hover:text-destructive"
						aria-label="Quitar foto del tablero"
						disabled={disabled || readingDashboard}
						onClick={handleRemove}
					>
						<Trash2 className="size-4" />
					</Button>
				</div>
			)}

			{aiFeedback && (
				<Alert
					variant={aiFeedback.tone === "error" ? "destructive" : "default"}
					className="mt-3"
				>
					<AlertDescription className="text-xs">
						{aiFeedback.message}
					</AlertDescription>
				</Alert>
			)}
		</div>
	);
}

function FuelLevelSelector({
	value,
	disabled,
	onSelect,
}: {
	value: IntakeFuelLevel | null;
	disabled: boolean;
	onSelect: (next: IntakeFuelLevel | null) => void;
}) {
	return (
		<div className="space-y-2">
			<Label className="flex items-center gap-1.5">
				<Fuel className="size-3.5 text-ink-3" aria-hidden />
				Nivel de combustible
			</Label>
			<div className="grid grid-cols-5 gap-1.5">
				{FUEL_LEVELS.map((level) => {
					const active = value === level.value;
					return (
						<button
							key={level.value}
							type="button"
							disabled={disabled}
							aria-pressed={active}
							onClick={() => onSelect(active ? null : level.value)}
							className={cn(
								"pressable rounded-md border px-2 py-2 text-center text-xs font-medium transition-colors",
								active
									? "border-seal bg-seal text-white"
									: "bg-card text-ink-2 hover:border-seal/40 hover:bg-seal-soft/40",
							)}
						>
							{level.shortLabel}
						</button>
					);
				})}
			</div>
		</div>
	);
}

function WarningLightsSelector({
	selected,
	disabled,
	onToggle,
}: {
	selected: IntakeWarningLight[];
	disabled: boolean;
	onToggle: (light: IntakeWarningLight) => void;
}) {
	return (
		<div className="space-y-2">
			<Label className="flex items-center gap-1.5">
				<AlertTriangle className="size-3.5 text-ink-3" aria-hidden />
				Testigos encendidos al ingreso
			</Label>
			<div className="flex flex-wrap gap-1.5">
				{WARNING_LIGHTS.map((light) => {
					const active = selected.includes(light.value);
					return (
						<button
							key={light.value}
							type="button"
							disabled={disabled}
							aria-pressed={active}
							onClick={() => onToggle(light.value)}
							className={cn(
								"pressable inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
								active
									? light.severity === "critical"
										? "border-destructive bg-destructive text-white"
										: "border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-300"
									: "bg-card text-ink-2 hover:border-ink-3/40",
							)}
						>
							{active && <AlertTriangle className="size-3" aria-hidden />}
							{light.label}
						</button>
					);
				})}
			</div>
		</div>
	);
}

function ExteriorPhotosGrid({
	photos,
	disabled,
	onSelect,
	onRemove,
}: {
	photos: Partial<Record<IntakePhotoSlot, WorkOrderIntakePhotoInput>>;
	disabled: boolean;
	onSelect: (slot: Exclude<IntakePhotoSlot, "dashboard">, file?: File) => void;
	onRemove: (slot: IntakePhotoSlot) => void;
}) {
	return (
		<div className="space-y-2">
			<Label>Fotos exteriores (opcional, hasta 4 ángulos)</Label>
			<div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
				{EXTERIOR_PHOTO_SLOTS.map(({ slot, label }) => (
					<ExteriorPhotoSlotTile
						key={slot}
						label={label}
						photo={photos[slot]}
						disabled={disabled}
						onSelect={(file) => onSelect(slot, file)}
						onRemove={() => onRemove(slot)}
					/>
				))}
			</div>
		</div>
	);
}

function BelongingsSelector({
	selected,
	disabled,
	onToggle,
}: {
	selected: IntakeBelonging[];
	disabled: boolean;
	onToggle: (item: IntakeBelonging) => void;
}) {
	return (
		<div className="space-y-2">
			<Label>Pertenencias y accesorios recibidos</Label>
			<div className="flex flex-wrap gap-1.5">
				{BELONGINGS.map((item) => {
					const active = selected.includes(item.value);
					return (
						<button
							key={item.value}
							type="button"
							disabled={disabled}
							aria-pressed={active}
							onClick={() => onToggle(item.value)}
							className={cn(
								"pressable inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
								active
									? "border-seal bg-seal-soft text-seal"
									: "bg-card text-ink-2 hover:border-ink-3/40",
							)}
						>
							{active && <Check className="size-3" aria-hidden />}
							{item.label}
						</button>
					);
				})}
			</div>
		</div>
	);
}

function ExteriorPhotoSlotTile({
	label,
	photo,
	disabled,
	onSelect,
	onRemove,
}: {
	label: string;
	photo?: WorkOrderIntakePhotoInput;
	disabled: boolean;
	onSelect: (file?: File) => void;
	onRemove: () => void;
}) {
	const inputRef = useRef<HTMLInputElement>(null);
	return (
		<div className="relative overflow-hidden rounded-md border bg-card">
			<input
				ref={inputRef}
				type="file"
				accept="image/jpeg,image/png,image/webp"
				capture="environment"
				className="hidden"
				onChange={(e) => {
					onSelect(e.target.files?.[0]);
					e.target.value = "";
				}}
			/>
			{photo ? (
				<div className="group relative aspect-[4/3]">
					<img
						src={photo.data}
						alt={label}
						decoding="async"
						className="size-full object-cover"
					/>
					<span className="absolute inset-x-0 bottom-0 bg-black/60 px-2 py-1 text-[11px] font-medium text-white">
						{label}
					</span>
					<button
						type="button"
						disabled={disabled}
						aria-label={`Quitar foto de ${label}`}
						onClick={onRemove}
						className="absolute top-1.5 right-1.5 rounded-full bg-black/70 p-1 text-white hover:bg-destructive"
					>
						<Trash2 className="size-3.5" />
					</button>
				</div>
			) : (
				<button
					type="button"
					disabled={disabled}
					onClick={() => inputRef.current?.click()}
					className="pressable flex aspect-[4/3] w-full flex-col items-center justify-center gap-1.5 p-2 text-center text-xs text-ink-3 hover:bg-seal-soft/35 hover:text-seal"
				>
					<Camera className="size-4" aria-hidden />
					<span className="font-medium">{label}</span>
				</button>
			)}
		</div>
	);
}
