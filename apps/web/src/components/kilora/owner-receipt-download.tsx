import type { components } from "@kilora/contracts";
import { Download, ExternalLink, Eye, FileText } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { api, apiError, errorMessage } from "@/lib/api";

const byteFormatter = new Intl.NumberFormat("es-SV", {
	maximumFractionDigits: 1,
});

function formatFileSize(bytes: number): string {
	if (!Number.isFinite(bytes) || bytes < 0) return "0 B";
	if (bytes < 1024) return `${byteFormatter.format(bytes)} B`;
	const kb = bytes / 1024;
	if (kb < 1024) return `${byteFormatter.format(kb)} KB`;
	return `${byteFormatter.format(kb / 1024)} MB`;
}

export function OwnerReceiptDownload({
	vehicleID,
	recordID,
	receipt,
}: {
	vehicleID: string;
	recordID: string;
	receipt: components["schemas"]["ReceiptMetadata"];
}) {
	const [downloading, setDownloading] = useState(false);
	const [loadingPreview, setLoadingPreview] = useState(false);
	const [imageError, setImageError] = useState(false);
	const [preview, setPreview] = useState<{
		url: string;
		isPdf: boolean;
	} | null>(null);
	const formattedSize = formatFileSize(receipt.size_bytes);

	useEffect(
		() => () => {
			if (preview) URL.revokeObjectURL(preview.url);
		},
		[preview],
	);

	const fetchReceiptBlob = async () => {
		const result = await api.GET(
			"/api/v1/me/vehicles/{vehicleID}/history/{recordID}/receipt",
			{
				params: { path: { vehicleID, recordID } },
				parseAs: "blob",
			},
		);
		if (!result.response.ok || !result.data)
			throw apiError(undefined, result.response.status);
		return result.data;
	};

	const triggerDownload = (url: string) => {
		const link = document.createElement("a");
		link.href = url;
		link.download = receipt.filename;
		document.body.append(link);
		link.click();
		link.remove();
	};

	const download = async () => {
		if (preview) {
			triggerDownload(preview.url);
			return;
		}
		setDownloading(true);
		try {
			const blob = await fetchReceiptBlob();
			const url = URL.createObjectURL(blob);
			triggerDownload(url);
			setTimeout(() => URL.revokeObjectURL(url), 1000);
		} catch (error) {
			toast.error(errorMessage(error));
		} finally {
			setDownloading(false);
		}
	};

	const openPreview = async () => {
		setLoadingPreview(true);
		try {
			const blob = await fetchReceiptBlob();
			const url = URL.createObjectURL(blob);
			const isPdf =
				blob.type === "application/pdf" ||
				receipt.filename.toLowerCase().endsWith(".pdf");
			setImageError(false);
			setPreview({ url, isPdf });
		} catch (error) {
			toast.error(errorMessage(error));
		} finally {
			setLoadingPreview(false);
		}
	};

	const closePreview = () => {
		setImageError(false);
		setPreview(null);
	};

	const isTouchOrMobile =
		typeof window !== "undefined" &&
		(window.matchMedia("(pointer: coarse)").matches ||
			window.matchMedia("(max-width: 639px)").matches);

	return (
		<>
			<div className="mt-3 flex min-w-0 items-center gap-2.5 rounded-lg border bg-muted/25 px-3 py-2">
				<span
					aria-hidden
					className="grid size-8 shrink-0 place-items-center rounded-md bg-seal-soft text-seal dark:bg-accent dark:text-accent-foreground"
				>
					<FileText className="size-4" />
				</span>
				<div className="min-w-0 flex-1">
					<p className="truncate text-sm font-medium" title={receipt.filename}>
						{receipt.filename}
					</p>
					<p className="text-xs text-ink-3 tabular-nums">
						Comprobante privado · {formattedSize}
					</p>
				</div>
				<div className="flex shrink-0 items-center gap-1.5">
					<Button
						type="button"
						variant="ghost"
						size="sm"
						className="min-h-10 min-w-10 touch-manipulation sm:min-h-8 sm:min-w-0"
						loading={loadingPreview}
						disabled={downloading}
						onClick={() => void openPreview()}
						aria-label={`Ver comprobante ${receipt.filename}`}
					>
						<Eye className="size-4" aria-hidden />
						<span className="hidden sm:inline">Ver</span>
					</Button>
					<Button
						type="button"
						variant="outline"
						size="sm"
						className="min-h-10 min-w-10 touch-manipulation sm:min-h-8 sm:min-w-0"
						loading={downloading}
						disabled={loadingPreview}
						onClick={() => void download()}
						aria-label={`Descargar comprobante ${receipt.filename}`}
					>
						<Download className="size-4" aria-hidden />
						<span className="hidden sm:inline">
							{downloading ? "Descargando…" : "Descargar"}
						</span>
					</Button>
				</div>
			</div>

			<Dialog
				open={preview !== null}
				onOpenChange={(open) => {
					if (!open) closePreview();
				}}
			>
				<DialogContent className="flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl">
					<DialogHeader className="shrink-0 border-b px-5 py-4 pr-12">
						<DialogTitle
							className="truncate text-base"
							title={receipt.filename}
						>
							{receipt.filename}
						</DialogTitle>
						<DialogDescription className="tabular-nums">
							Comprobante privado · {formattedSize}
						</DialogDescription>
					</DialogHeader>
					<div className="min-h-0 flex-1 overflow-auto bg-muted/40 p-4">
						{preview &&
							(preview.isPdf ? (
								isTouchOrMobile ? (
									<div className="flex flex-col items-center justify-center gap-4 rounded-xl border bg-card px-5 py-10 text-center">
										<span
											aria-hidden
											className="grid size-14 place-items-center rounded-2xl bg-seal-soft text-seal dark:bg-accent dark:text-accent-foreground"
										>
											<FileText className="size-7" />
										</span>
										<div className="max-w-xs space-y-1">
											<p className="text-sm font-semibold text-foreground">
												Documento PDF listo
											</p>
											<p className="text-xs leading-relaxed text-ink-3">
												En celular los PDF se abren más cómodo en el visor de tu
												dispositivo.
											</p>
										</div>
										<div className="flex w-full max-w-xs flex-col gap-2">
											<Button
												asChild
												className="h-11 w-full touch-manipulation"
											>
												<a
													href={preview.url}
													target="_blank"
													rel="noopener noreferrer"
												>
													<ExternalLink className="size-4" aria-hidden />
													Abrir PDF
												</a>
											</Button>
											<Button
												type="button"
												variant="outline"
												className="h-11 w-full touch-manipulation"
												onClick={() => void download()}
											>
												<Download className="size-4" aria-hidden />
												Descargar PDF
											</Button>
										</div>
									</div>
								) : (
									<iframe
										src={preview.url}
										title={receipt.filename}
										sandbox=""
										className="h-[65dvh] w-full rounded-lg border bg-white"
									/>
								)
							) : imageError ? (
								<div className="flex flex-col items-center justify-center gap-4 rounded-xl border bg-card px-5 py-10 text-center">
									<span
										aria-hidden
										className="grid size-14 place-items-center rounded-2xl bg-seal-soft text-seal dark:bg-accent dark:text-accent-foreground"
									>
										<FileText className="size-7" />
									</span>
									<div className="max-w-xs space-y-1">
										<p className="text-sm font-semibold text-foreground">
											No pudimos mostrar la vista previa
										</p>
										<p className="text-xs leading-relaxed text-ink-3">
											Podés descargar el archivo para abrirlo en tu dispositivo.
										</p>
									</div>
									<Button
										type="button"
										variant="outline"
										onClick={() => void download()}
									>
										<Download className="size-4" aria-hidden />
										Descargar comprobante
									</Button>
								</div>
							) : (
								<img
									src={preview.url}
									alt={receipt.filename}
									onError={() => setImageError(true)}
									className="mx-auto max-h-[65dvh] w-auto rounded-lg border bg-card object-contain"
								/>
							))}
					</div>
					<DialogFooter className="shrink-0 border-t bg-card px-5 py-3">
						<Button type="button" variant="outline" onClick={closePreview}>
							Cerrar
						</Button>
						{preview?.isPdf && (
							<Button asChild variant="outline">
								<a href={preview.url} target="_blank" rel="noopener noreferrer">
									<ExternalLink className="size-4" aria-hidden />
									Abrir PDF
								</a>
							</Button>
						)}
						<Button type="button" onClick={() => void download()}>
							<Download className="size-4" aria-hidden />
							Descargar
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</>
	);
}
