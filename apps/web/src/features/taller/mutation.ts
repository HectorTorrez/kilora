import {
	type QueryKey,
	useMutation,
	useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { errorMessage } from "@/lib/api";

export function useWorkshopMutation<T, R>(
	workshopID: string,
	fn: (value: T) => Promise<R>,
	options?: { inlineErrors?: boolean; invalidate?: readonly QueryKey[] },
) {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: fn,
		onSuccess: () => {
			const keys = options?.invalidate ?? [["workshop", workshopID]];
			return Promise.all(
				keys.map((queryKey) => qc.invalidateQueries({ queryKey })),
			);
		},
		onError: (error) => {
			if (!options?.inlineErrors) toast.error(errorMessage(error));
		},
	});
}
