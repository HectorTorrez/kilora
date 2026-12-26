import type { components } from "@kilora/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ownerActions } from "@/lib/owner";
import { queryKeys } from "@/lib/query-keys";
import { ConfirmDialog } from "./form-dialog";

type Removal = components["schemas"]["OwnerVehicleRemoval"];

const copy: Record<
	Removal,
	{
		action: string;

		title: string;
		consequences: string[];
		done: string;
	}
> = {
	delete: {
		action: "Eliminar vehículo",

		title: "¿Eliminar este vehículo permanentemente?",
		consequences: [
			"Se borran los servicios, correcciones y comprobantes que guardaste.",
			"Se borran las lecturas de kilometraje y los recordatorios.",
			"Los enlaces para tu mecánico y el reporte de venta dejan de funcionar.",
			"Esta acción no se puede deshacer.",
		],
		done: "Vehículo eliminado",
	},
	unlink: {
		action: "Quitar de mi cuenta",

		title: "¿Quitar este vehículo de tu cuenta?",
		consequences: [
			"Dejas de ver el vehículo y su historial.",
			"Se borran los comprobantes que subiste, los recordatorios y los enlaces compartidos.",
			"El taller conserva sus registros.",
			"Para volver a verlo, el taller tendría que invitarte de nuevo.",
		],
		done: "Vehículo quitado de tu cuenta",
	},
};

export function OwnerVehicleRemoval({
	vehicleID,
	removal,
	name,
}: {
	vehicleID: string;
	removal: Removal;
	name: string;
}) {
	const [open, setOpen] = useState(false);
	const qc = useQueryClient();
	const navigate = useNavigate();
	const text = copy[removal];
	const remove = useMutation({
		mutationFn: () => ownerActions.remove(vehicleID),
		onSuccess: async (result) => {
			setOpen(false);
			toast.success(copy[result.removal].done);
			await navigate({ to: "/mis-vehiculos" });
			for (const queryKey of [
				queryKeys.owner.vehicle(vehicleID),
				queryKeys.owner.historyAll(vehicleID),
				queryKeys.owner.maintenance(vehicleID),
				queryKeys.owner.report(vehicleID),
				queryKeys.owner.mechanicShare(vehicleID),
			]) {
				qc.removeQueries({ queryKey });
			}
			await qc.invalidateQueries({ queryKey: queryKeys.owner.vehicles() });
		},
		onError: (error) => toast.error(error.message),
	});

	return (
		<>
			<Button
				type="button"
				variant="ghost"
				className="h-11 w-full touch-manipulation text-destructive hover:bg-destructive/10 hover:text-destructive sm:h-9 sm:w-fit"
				onClick={() => setOpen(true)}
			>
				<Trash2 aria-hidden />
				{text.action}
			</Button>
			<ConfirmDialog
				open={open}
				onOpenChange={setOpen}
				title={text.title}
				description={name}
				confirmLabel={text.action}
				loadingLabel="Procesando…"
				variant="destructive"
				pending={remove.isPending}
				onConfirm={() => remove.mutate()}
			>
				<ul className="list-disc space-y-1.5 pl-5 text-sm text-ink-2">
					{text.consequences.map((item) => (
						<li key={item}>{item}</li>
					))}
				</ul>
			</ConfirmDialog>
		</>
	);
}
