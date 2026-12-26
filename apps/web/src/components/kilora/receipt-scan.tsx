import type { components } from "@kilora/contracts";
import {
	Camera,
	CheckCircle2,
	FileText,
	LoaderCircle,
	Upload,
	X,
} from "lucide-react";
import {
	useCallback,
	useEffect,
	useEffectEvent,
	useRef,
	useState,
} from "react";
import { Button } from "@/components/ui/button";
import { api, errorMessage, unwrap } from "@/lib/api";
import { cn } from "@/lib/utils";

export type ReceiptDraft = components["schemas"]["ReceiptDraft"];
export type ReceiptFile = components["schemas"]["ReceiptFileInput"];
const maxBytes = 4 * 1024 * 1024;
const maxImageDimension = 1800;
const imageQuality = 0.84;
const acceptedTypes = [
	"image/jpeg",
	"image/png",
	"image/webp",
	"application/pdf",
];

function dataUrlByteLength(dataUrl: string): number {
	const comma = dataUrl.indexOf(",");
	if (comma === -1) return 0;
	const base64 = dataUrl.slice(comma + 1);
	const padding = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0;
	return Math.floor((base64.length * 3) / 4) - padding;
}

function normalizedJpegFilename(filename: string): string {
	if (/\.(jpe?g)$/i.test(filename)) return filename;
	const base = filename.replace(/\.[^.]+$/, "");
	return `${base || "recibo"}.jpg`;
}

async function compressImageToDataUrl(
	file: File,
	maxDimension = maxImageDimension,
	quality = imageQuality,
): Promise<string> {
	const bitmap = await createImageBitmap(file);
	try {
		const longestSide = Math.max(bitmap.width, bitmap.height);
		const scale = longestSide > 0 ? Math.min(1, maxDimension / longestSide) : 1;
		const canvas = document.createElement("canvas");
		canvas.width = Math.max(1, Math.round(bitmap.width * scale));
		canvas.height = Math.max(1, Math.round(bitmap.height * scale));
		const context = canvas.getContext("2d");
		if (!context) throw new Error("No se pudo preparar la imagen.");
		context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
		return canvas.toDataURL("image/jpeg", quality);
	} finally {
		bitmap.close();
	}
}

async function readFile(file: File): Promise<ReceiptFile> {
	if (file.size === 0) {
		throw new Error("Elige un archivo que no esté vacío.");
	}
	const extensionTypes: Record<string, string> = {
		jpg: "image/jpeg",
		jpeg: "image/jpeg",
		png: "image/png",
		webp: "image/webp",
		pdf: "application/pdf",
	};
	const type =
		file.type ||
		extensionTypes[file.name.split(".").pop()?.toLowerCase() ?? ""];
	const isImage = type.startsWith("image/");
	if (!isImage && !acceptedTypes.includes(type)) {
		throw new Error("Usa una imagen JPG, PNG o WebP, o un documento PDF.");
	}
	if (file.name.length > 180)
		throw new Error("Acorta el nombre del archivo a 180 caracteres.");

	if (isImage) {
		const data = await compressImageToDataUrl(file);
		if (dataUrlByteLength(data) > maxBytes) {
			throw new Error(
				"La imagen supera 4 MB incluso después de comprimirla. Prueba con otra foto.",
			);
		}
		return { filename: normalizedJpegFilename(file.name), data };
	}

	if (file.size > maxBytes) {
		throw new Error("Elige un PDF de hasta 4 MB que no esté vacío.");
	}
	const data = await new Promise<string>((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = () =>
			typeof reader.result === "string"
				? resolve(reader.result)
				: reject(new Error("No se pudo abrir el archivo."));
		reader.onerror = () => reject(new Error("No se pudo abrir el archivo."));
		reader.readAsDataURL(new Blob([file], { type }));
	});
	return { filename: file.name, data };
}

async function requestReceiptDraft(
	vehicleID: string,
	receipt: ReceiptFile,
	signal: AbortSignal,
): Promise<ReceiptDraft> {
	const body = receipt.data.startsWith("data:application/pdf;")
		? { file: receipt }
		: { image: receipt.data };
	const draft = unwrap(
		await api.POST("/api/v1/me/vehicles/{vehicleID}/ai/receipt", {
			params: { path: { vehicleID } },
			body,
			signal,
		}),
	);
	if (!draft.readable) {
		throw new Error("No pudimos leer el recibo, pero quedó adjunto.");
	}
	return draft;
}

function ReceiptDropPrompt({
	disabled,
	dragging,
	focusCamera,
	onOpenCamera,
	onOpenUpload,
}: {
	disabled: boolean;
	dragging: boolean;
	focusCamera: boolean;
	onOpenCamera: () => void;
	onOpenUpload: () => void;
}) {
	return (
		<>
			<div className="grid grid-cols-2 gap-2 sm:hidden">
				<Button
					type="button"
					variant="outline"
					className="h-11 touch-manipulation bg-card"
					disabled={disabled}
					autoFocus={focusCamera}
					onClick={onOpenCamera}
				>
					<Camera className="size-4" aria-hidden />
					Tomar foto
				</Button>
				<Button
					type="button"
					variant="outline"
					className="h-11 touch-manipulation bg-card"
					disabled={disabled}
					onClick={onOpenUpload}
				>
					<Upload className="size-4" aria-hidden />
					Subir archivo
				</Button>
			</div>

			<button
				type="button"
				disabled={disabled}
				onClick={onOpenUpload}
				className={cn(
					"hidden w-full items-center justify-between gap-4 rounded-lg border border-dashed px-4 py-3 text-left transition-colors hover:border-seal focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50 sm:flex ",
					dragging && "border-seal bg-seal-soft",
				)}
			>
				<div className="flex min-w-0 items-center gap-3">
					<Upload className="size-4 shrink-0 text-ink-3" aria-hidden />
					<div className="min-w-0">
						<p className="text-sm font-medium text-foreground">
							{dragging
								? "Suelta el comprobante aquí"
								: "Arrastra tu recibo o haz clic para subirlo"}
						</p>
						<p className="text-xs text-ink-3">Imagen o PDF de hasta 4 MB</p>
					</div>
				</div>
			</button>
		</>
	);
}

function ReceiptFilePreview({
	file,
	disabled,
	onRemove,
}: {
	file: ReceiptFile;
	disabled: boolean;
	onRemove: () => void;
}) {
	const isImage = file.data.startsWith("data:image/");

	return (
		<div className="flex min-w-0 items-center gap-3">
			{isImage ? (
				<img
					src={file.data}
					alt=""
					className="size-10 shrink-0 rounded-md border object-cover"
				/>
			) : (
				<FileText className="size-4 shrink-0 text-ink-3" aria-hidden />
			)}
			<div className="min-w-0 flex-1">
				<p className="truncate text-sm font-medium" title={file.filename}>
					{file.filename}
				</p>
			</div>
			<Button
				type="button"
				variant="ghost"
				size="icon-sm"
				disabled={disabled}
				aria-label="Quitar comprobante"
				onClick={onRemove}
			>
				<X className="size-4" />
			</Button>
		</div>
	);
}

function ReceiptScanFeedback({
	pending,
	message,
	failed,
}: {
	pending: boolean;
	message: string;
	failed: boolean;
}) {
	return (
		<>
			{pending && (
				<output className="flex items-center gap-2 text-xs text-ink-2">
					<LoaderCircle
						className="size-4 shrink-0 animate-spin motion-reduce:animate-none"
						aria-hidden
					/>
					Leyendo comprobante…
				</output>
			)}
			{message && (
				<p
					role={failed ? "alert" : "status"}
					className={
						failed
							? "text-xs leading-snug text-destructive"
							: "flex items-center gap-1.5 text-xs text-ink-2"
					}
				>
					{!failed && (
						<CheckCircle2 className="size-3.5 shrink-0" aria-hidden />
					)}
					<span>{message}</span>
				</p>
			)}
		</>
	);
}

export function ReceiptScan({
	vehicleID,
	file,
	focusCamera = false,
	disabled,
	onFileChange,
	onReadingChange,
	onDraft,
}: {
	vehicleID: string;
	file: ReceiptFile | null;
	focusCamera?: boolean;
	disabled: boolean;
	onFileChange: (file: ReceiptFile | null) => void;
	onReadingChange: (pending: boolean) => void;
	onDraft: (draft: ReceiptDraft) => void;
}) {
	const camera = useRef<HTMLInputElement>(null);
	const upload = useRef<HTMLInputElement>(null);
	const request = useRef<AbortController | null>(null);
	const [pending, setPending] = useState(false);
	const [dragging, setDragging] = useState(false);
	const [message, setMessage] = useState("");
	const [failed, setFailed] = useState(false);
	useEffect(() => () => request.current?.abort(), []);

	const onFileChangeRef = useRef(onFileChange);
	const onReadingChangeRef = useRef(onReadingChange);
	const onDraftRef = useRef(onDraft);
	useEffect(() => {
		onFileChangeRef.current = onFileChange;
		onReadingChangeRef.current = onReadingChange;
		onDraftRef.current = onDraft;
	}, [onFileChange, onReadingChange, onDraft]);

	const read = useCallback(
		async (selected: File) => {
			if (request.current || disabled) return;
			const controller = new AbortController();
			request.current = controller;
			setPending(true);
			onReadingChangeRef.current(true);
			setMessage("");
			setFailed(false);
			onFileChangeRef.current(null);
			try {
				const receipt = await readFile(selected);
				if (controller.signal.aborted) return;
				onFileChangeRef.current(receipt);
				const draft = await requestReceiptDraft(
					vehicleID,
					receipt,
					controller.signal,
				);
				if (controller.signal.aborted) return;
				onDraftRef.current(draft);
				setMessage("Datos leídos. Revísalos antes de guardar.");
			} catch (error) {
				if (controller.signal.aborted) return;
				setFailed(true);
				setMessage(`${errorMessage(error)} Completa los datos a mano.`);
			} finally {
				request.current = null;
				setPending(false);
				onReadingChangeRef.current(false);
			}
		},
		[disabled, vehicleID],
	);

	const handlePaste = useEffectEvent((event: ClipboardEvent) => {
		const first = event.clipboardData?.files?.[0];
		if (!first) return;
		event.preventDefault();
		void read(first);
	});

	useEffect(() => {
		if (disabled || pending || file) return;
		const onPaste = (event: ClipboardEvent) => handlePaste(event);
		window.addEventListener("paste", onPaste);
		return () => window.removeEventListener("paste", onPaste);
	}, [disabled, pending, file]);

	const choose = (input: HTMLInputElement) => {
		const selected = input.files?.[0];
		input.value = "";
		if (selected) void read(selected);
	};

	const interactionDisabled = pending || disabled;

	return (
		<section
			className={cn("space-y-3")}
			aria-label="Comprobante del servicio"
			aria-busy={pending}
			onDragOver={(event) => {
				if (interactionDisabled) return;
				event.preventDefault();
				setDragging(true);
			}}
			onDragLeave={(event) => {
				if (event.currentTarget.contains(event.relatedTarget as Node | null))
					return;
				setDragging(false);
			}}
			onDrop={(event) => {
				event.preventDefault();
				setDragging(false);
				if (interactionDisabled) return;
				const dropped = event.dataTransfer.files?.[0];
				if (dropped) void read(dropped);
			}}
		>
			<p className="text-sm font-medium">Llenar con foto del recibo</p>

			{file ? (
				<ReceiptFilePreview
					file={file}
					disabled={interactionDisabled}
					onRemove={() => {
						onFileChange(null);
						setMessage("");
						setFailed(false);
					}}
				/>
			) : (
				<ReceiptDropPrompt
					disabled={interactionDisabled}
					dragging={dragging}
					focusCamera={focusCamera}
					onOpenCamera={() => camera.current?.click()}
					onOpenUpload={() => upload.current?.click()}
				/>
			)}

			<input
				ref={camera}
				type="file"
				accept="image/jpeg,image/png,image/webp"
				capture="environment"
				className="sr-only"
				tabIndex={-1}
				aria-hidden
				onChange={(e) => choose(e.target)}
			/>
			<input
				ref={upload}
				type="file"
				accept="image/jpeg,image/png,image/webp,application/pdf,.jpg,.jpeg,.png,.webp,.pdf"
				className="sr-only"
				tabIndex={-1}
				aria-hidden
				onChange={(e) => choose(e.target)}
			/>

			<ReceiptScanFeedback
				pending={pending}
				message={message}
				failed={failed}
			/>
		</section>
	);
}
