import { toast } from "sonner";
import { errorMessage } from "@/lib/api";

export function applyFormError(
	form: { setError: (name: "root", error: { message: string }) => void },
	error: unknown,
	options?: { toast?: boolean },
) {
	const message = errorMessage(error);
	form.setError("root", { message });
	if (options?.toast) toast.error(message);
}
