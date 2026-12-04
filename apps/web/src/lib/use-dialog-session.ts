import { useState } from "react";

type DialogSession<T> = { key: number; value: T | null; open: boolean };

export function useDialogSession<T>(value: T | null | false): DialogSession<T> {
	const open = value !== null && value !== false;
	const [session, setSession] = useState<DialogSession<T>>({
		key: 0,
		value: open ? value : null,
		open,
	});
	if (open === session.open && (!open || value === session.value)) {
		return session;
	}
	const next = {
		key: open && !session.open ? session.key + 1 : session.key,
		value: open ? value : session.value,
		open,
	};
	setSession(next);
	return next;
}
