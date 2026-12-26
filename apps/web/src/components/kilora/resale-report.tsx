import { useQuery } from "@tanstack/react-query";
import { ExternalLink } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { errorMessage } from "@/lib/api";
import { date } from "@/lib/format";
import { ownerActions, ownerReportQuery, useOwnerMutation } from "@/lib/owner";
import { queryKeys } from "@/lib/query-keys";
import { WhatsAppShare } from "./whatsapp-share";
import { CopyField } from "./workshop-ui";

type Created = Awaited<ReturnType<typeof ownerActions.createReport>>;

export function ResaleReport({
	vehicleID,
	open,
	onOpenChange,
}: {
	vehicleID: string;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const [created, setCreated] = useState<Created | null>(null);
	const status = useQuery({ ...ownerReportQuery(vehicleID), enabled: open });
	const reportKeys = [queryKeys.owner.report(vehicleID)] as const;
	const create = useOwnerMutation(() => ownerActions.createReport(vehicleID), {
		invalidateKeys: reportKeys,
	});
	const revoke = useOwnerMutation(() => ownerActions.revokeReport(vehicleID), {
		invalidateKeys: reportKeys,
	});
	const active = created ?? status.data?.active ?? null;

	const generate = () =>
		create.mutate(undefined, {
			onSuccess: setCreated,
			onError: (e) => toast.error(errorMessage(e)),
		});

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
				<DialogHeader>
					<DialogTitle>Reporte para venta</DialogTitle>
					<DialogDescription className="tabular-nums">
						Un enlace con el historial para quien quiera comprarte el vehículo.
						No muestra montos ni notas y dura 30 días.
					</DialogDescription>
				</DialogHeader>
				{create.isPending ? (
					<p className="text-sm text-ink-3">Preparando el reporte…</p>
				) : created ? (
					<div className="grid gap-3">
						<CopyField value={created.url} label="Enlace del reporte" />
						<WhatsAppShare
							whatsAppURL={created.whatsapp_url}
							phoneLabel="WhatsApp del comprador"
						/>
						<Button asChild variant="outline" size="sm" className="w-fit">
							<a href={created.url} target="_blank" rel="noopener noreferrer">
								<ExternalLink className="size-4" />
								Ver reporte
							</a>
						</Button>
					</div>
				) : active ? (
					<p className="text-sm text-ink-2 tabular-nums">
						Hay un enlace activo hasta el {date(active.expires_at)}. Si creas
						uno nuevo, el anterior deja de funcionar.
					</p>
				) : null}
				{active?.summary ? (
					<div className="text-sm">
						<p className="mb-1 font-medium">Resumen del historial</p>
						<p className="leading-relaxed wrap-anywhere">{active.summary}</p>
					</div>
				) : null}
				<div className="flex flex-wrap gap-2 border-t pt-4">
					<Button
						type="button"
						variant={created ? "outline" : "default"}
						loading={create.isPending}
						disabled={create.isPending}
						onClick={generate}
					>
						{active ? "Crear enlace nuevo" : "Crear enlace"}
					</Button>
					{active ? (
						<Button
							type="button"
							variant="ghost"
							className="text-destructive"
							loading={revoke.isPending}
							disabled={revoke.isPending}
							onClick={() =>
								revoke.mutate(undefined, {
									onSuccess: () => {
										setCreated(null);
										toast.success("Enlace desactivado");
									},
									onError: (e) => toast.error(errorMessage(e)),
								})
							}
						>
							Desactivar enlace
						</Button>
					) : null}
				</div>
			</DialogContent>
		</Dialog>
	);
}
