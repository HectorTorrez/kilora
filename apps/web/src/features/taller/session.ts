import { getRouteApi } from "@tanstack/react-router";
import { createContext, useContext } from "react";

const tallerRoute = getRouteApi("/taller");

export const useTallerContext = () => tallerRoute.useRouteContext();

export const unlessFailed = <T>(pending: Promise<T>) =>
	pending.catch(() => undefined);

const WorkshopContext = createContext("");
export const WorkshopProvider = WorkshopContext.Provider;
export const useWorkshopId = () => useContext(WorkshopContext);

/**
 * Sucursal activa dentro del taller. `id` vacío significa "todas las
 * sucursales": las listas no filtran y los formularios usan la primera.
 */
export type ActiveBranch = {
	id: string;
	setId: (id: string) => void;
};

const BranchContext = createContext<ActiveBranch>({ id: "", setId: () => {} });
export const BranchProvider = BranchContext.Provider;
export const useActiveBranch = () => useContext(BranchContext);

/** Indica si el usuario puede crear/editar en el taller o en una sucursal dada. */
export function useCanWriteWorkshop(branchID?: string) {
	const { me } = useTallerContext();
	const workshopID = useWorkshopId();
	const activeBranch = useActiveBranch().id;
	const targetBranch = branchID ?? activeBranch;
	return me.memberships.some(
		(m) =>
			m.workshop_id === workshopID &&
			(!targetBranch || m.branch_id === targetBranch) &&
			(m.role === "admin" || m.role === "recepcion"),
	);
}
