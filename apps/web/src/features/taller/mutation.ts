import {
	type QueryKey,
	useMutation,
	useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { errorMessage } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";

export type OptimisticPatch<T, TData = unknown> = {
	queryKey: QueryKey;
	update: (previous: TData | undefined, variables: T) => TData | undefined;
};

export function useWorkshopMutation<T, R>(
	workshopID: string,
	fn: (value: T) => Promise<R>,
	options?: {
		inlineErrors?: boolean;
		invalidate?: readonly QueryKey[];
		optimistic?: OptimisticPatch<T>;
	},
) {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: fn,
		onMutate: async (variables) => {
			if (!options?.optimistic) return undefined;
			const { queryKey, update } = options.optimistic;
			await qc.cancelQueries({ queryKey });
			const previous = qc.getQueryData(queryKey);
			qc.setQueryData(queryKey, (current) => update(current, variables));
			return { queryKey, previous };
		},
		onError: (error, _variables, context) => {
			if (context?.queryKey) {
				qc.setQueryData(context.queryKey, context.previous);
			}
			if (!options?.inlineErrors) toast.error(errorMessage(error));
		},
		onSettled: (_data, error) => {
			if (error && !options?.optimistic) return;
			const keys = options?.invalidate ?? [queryKeys.workshop.all(workshopID)];
			return Promise.all(
				keys.map((queryKey) => qc.invalidateQueries({ queryKey })),
			);
		},
	});
}
