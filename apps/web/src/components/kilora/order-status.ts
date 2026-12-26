import type { components } from "@kilora/contracts";

type WorkOrderStatus = components["schemas"]["WorkOrderStatus"];

const dots: Record<WorkOrderStatus, string> = {
	recibido: "bg-ink-3",
	diagnostico: "bg-info",
	en_reparacion: "bg-warn",
	listo: "bg-ok",
	cancelado: "bg-destructive",
};

export const orderDot = (status: WorkOrderStatus) => dots[status];
