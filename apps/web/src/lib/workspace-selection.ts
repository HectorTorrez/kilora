import type { components } from "@kilora/contracts";

type Me = components["schemas"]["Me"];

export const workshopStorageKey = (userID: string) =>
	`kilora-workshop-${userID}`;
export const branchStorageKey = (userID: string, workshopID: string) =>
	`kilora-branch-${userID}-${workshopID}`;

export function readLocalStorage(key: string): string {
	try {
		return localStorage.getItem(key) ?? "";
	} catch {
		return "";
	}
}

export function writeLocalStorage(key: string, value: string | null) {
	try {
		if (value === null) localStorage.removeItem(key);
		else localStorage.setItem(key, value);
	} catch {}
}

export function selectedWorkspace(me: Me): {
	workshopID: string;
	branchID: string | undefined;
} {
	const fallback = me.memberships[0].workshop_id;
	if (import.meta.env.SSR) return { workshopID: fallback, branchID: undefined };
	const stored = readLocalStorage(workshopStorageKey(me.user.id));
	const workshopID =
		me.memberships.find((m) => m.workshop_id === stored)?.workshop_id ??
		fallback;
	const branches = me.memberships.filter((m) => m.workshop_id === workshopID);
	const storedBranch = readLocalStorage(
		branchStorageKey(me.user.id, workshopID),
	);
	const branchID =
		branches.length > 1
			? branches.find((m) => m.branch_id === storedBranch)?.branch_id
			: undefined;
	return { workshopID, branchID };
}
