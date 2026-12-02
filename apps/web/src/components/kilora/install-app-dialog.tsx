import { Camera, Share, Smartphone, SquarePlus } from "lucide-react";
import { useState } from "react";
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
import {
	dismissInstallOffer,
	type InstallSupport,
	promptInstall,
} from "@/lib/pwa";

export function canOfferInstall(support: InstallSupport) {
	return support === "prompt" || support === "ios";
}

export function InstallAppDialog({
	open,
	support,
	onOpenChange,
}: {
	open: boolean;
	support: InstallSupport;
	onOpenChange: (open: boolean) => void;
}) {
	const [installing, setInstalling] = useState(false);
	const decline = () => {
		dismissInstallOffer();
		onOpenChange(false);
	};
	const install = async () => {
		setInstalling(true);
		try {
			const accepted = await promptInstall();
			if (accepted) toast.success("Kilora quedó en tu pantalla de inicio");
			else dismissInstallOffer();
			onOpenChange(false);
		} finally {
			setInstalling(false);
		}
	};

	return (
		<Dialog
			open={open}
			onOpenChange={(next) => (next ? onOpenChange(true) : decline())}
		>
			<DialogContent className="sm:max-w-md">
				<DialogHeader>
					<span
						aria-hidden
						className="mb-1 grid size-11 place-items-center rounded-xl bg-seal text-white dark:bg-primary dark:text-primary-foreground"
					>
						<Smartphone className="size-5" />
					</span>
					<DialogTitle className="font-display text-xl font-bold">
						Tené Kilora a un toque
					</DialogTitle>
					<DialogDescription>
						Agregala a tu pantalla de inicio. La próxima vez que salgas del
						taller, abrís Kilora y le sacás foto al recibo sin buscar el enlace.
					</DialogDescription>
				</DialogHeader>

				{support === "ios" ? (
					<ol className="space-y-3 text-sm text-foreground">
						<li className="flex items-center gap-3">
							<span className="grid size-8 shrink-0 place-items-center rounded-lg border bg-card">
								<Share className="size-4 text-seal dark:text-primary" />
							</span>
							<span>
								Tocá <strong>Compartir</strong> en la barra del navegador.
							</span>
						</li>
						<li className="flex items-center gap-3">
							<span className="grid size-8 shrink-0 place-items-center rounded-lg border bg-card">
								<SquarePlus className="size-4 text-seal dark:text-primary" />
							</span>
							<span>
								Elegí <strong>Agregar a inicio</strong> y confirmá.
							</span>
						</li>
					</ol>
				) : (
					<p className="flex items-start gap-3 rounded-lg bg-seal-soft/60 p-3 text-sm text-ink-2 dark:bg-accent/50">
						<Camera
							className="mt-0.5 size-4 shrink-0 text-seal dark:text-primary"
							aria-hidden
						/>
						Mantené presionado el ícono para ir directo a escanear un recibo.
					</p>
				)}

				<DialogFooter className="gap-2 sm:gap-2">
					<Button
						type="button"
						variant="outline"
						className="h-11 sm:h-9"
						onClick={decline}
						disabled={installing}
					>
						{support === "ios" ? "Entendido" : "Ahora no"}
					</Button>
					{support === "prompt" && (
						<Button
							type="button"
							className="h-11 sm:h-9"
							onClick={() => void install()}
							disabled={installing}
						>
							Instalar Kilora
						</Button>
					)}
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
