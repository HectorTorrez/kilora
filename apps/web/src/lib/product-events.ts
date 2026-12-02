import type { components } from "@kilora/contracts";
import { api } from "./api";

export type ServiceDialogEntry = components["schemas"]["ServiceDialogEntry"];

export function trackOwnerEvent(
	body: components["schemas"]["ProductEventInput"],
) {
	void api.POST("/api/v1/me/events", { body }).catch(() => undefined);
}
