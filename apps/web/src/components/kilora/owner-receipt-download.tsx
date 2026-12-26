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
			<div className="mt-3 flex min-w-0 items-center gap-2.5">
				<FileText className="size-4 shrink-0 text-ink-3" aria-hidden />
				<div className="min-w-0 flex-1">
					<p className="truncate text-sm font-medium" title={receipt.filename}>
						{receipt.filename}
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
						<DialogDescription className="sr-only">
							Vista previa del comprobante
						</DialogDescription>
					</DialogHeader>
					<div className="min-h-0 flex-1 overflow-auto bg-muted/40 p-4">
						{preview &&
							(preview.isPdf ? (
								isTouchOrMobile ? (
									<div className="flex flex-col items-center justify-center gap-4 px-5 py-10 text-center">
										<Button
											asChild
											className="h-11 w-full max-w-xs touch-manipulation"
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
									</div>
								) : (
									<iframe
										src={preview.url}
										title={receipt.filename}
										sandbox=""
										className="h-[65dvh] w-full bg-white"
									/>
								)
							) : imageError ? (
								<div className="flex flex-col items-center justify-center gap-4 px-5 py-10 text-center">
									<div className="max-w-xs space-y-1">
										<p className="text-sm font-semibold text-foreground">
											No pudimos mostrar la vista previa. Descarga el archivo
											para abrirlo.
										</p>
									</div>
								</div>
							) : (
								<img
									src={preview.url}
									alt={receipt.filename}
									onError={() => setImageError(true)}
									className="mx-auto max-h-[65dvh] w-auto object-contain"
								/>
							))}
					</div>
					<DialogFooter className="shrink-0 border-t bg-card px-5 py-3">
						<Button type="button" variant="outline" onClick={closePreview}>
							Cerrar
						</Button>
						{preview?.isPdf && !isTouchOrMobile && (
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
