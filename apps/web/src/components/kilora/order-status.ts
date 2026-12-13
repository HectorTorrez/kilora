import type { components } from "@kilora/contracts";

type WorkOrderStatus = components["schemas"]["WorkOrderStatus"];

export const orderTone: Record<WorkOrderStatus, { pill: string; dot: string }> =
	{
		recibido: { pill: "bg-secondary text-ink-2", dot: "bg-ink-3" },
		diagnostico: { pill: "bg-info-soft text-info", dot: "bg-info" },
		en_reparacion: { pill: "bg-warn-soft text-warn", dot: "bg-warn" },
		listo: { pill: "bg-ok-soft text-ok", dot: "bg-ok" },
		cancelado: {
			pill: "bg-destructive/10 text-destructive",
			dot: "bg-destructive",
		},
	};

export const orderDot = (status: WorkOrderStatus) => orderTone[status].dot;
