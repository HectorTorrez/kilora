import { Share, SquarePlus } from "lucide-react";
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
					<DialogTitle className="font-display text-xl font-bold">
						Instalar Kilora
					</DialogTitle>
					<DialogDescription>
						Agrega Kilora a tu pantalla de inicio para abrirla sin buscar el
						enlace.
					</DialogDescription>
				</DialogHeader>

				{support === "ios" ? (
					<ol className="space-y-3 text-sm text-foreground">
						<li className="flex items-center gap-3">
							<Share className="size-4 shrink-0" />
							<span>
								Toca <strong>Compartir</strong> en la barra del navegador.
							</span>
						</li>
						<li className="flex items-center gap-3">
							<SquarePlus className="size-4 shrink-0" />
							<span>
								Elige <strong>Agregar a inicio</strong> y confirma.
							</span>
						</li>
					</ol>
				) : null}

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
