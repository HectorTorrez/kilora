import { useQueryClient } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";
import {
	BREAK_UI_MODES,
	type BreakUiMode,
	getBreakUiMode,
	setBreakUiMode,
	subscribeBreakUiMode,
} from "@/lib/break-ui/mode";

export function BreakUiToggle() {
	const queryClient = useQueryClient();
	const mode = useSyncExternalStore(
		subscribeBreakUiMode,
		getBreakUiMode,
		() => "demo" as BreakUiMode,
	);

	function handleSelect(next: BreakUiMode) {
		if (next === mode) return;
		setBreakUiMode(next);
		void queryClient.invalidateQueries();
	}

	return (
		<fieldset
			aria-label="Break UI data mode"
			className="print-hidden fixed bottom-3 left-1/2 z-50 m-0 flex max-w-[calc(100vw-1rem)] -translate-x-1/2 items-center gap-0.5 overflow-x-auto rounded-full border border-neutral-300 bg-neutral-200/95 p-1 shadow-md backdrop-blur-sm"
			style={{
				fontFamily:
					'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
			}}
		>
			{BREAK_UI_MODES.map((option) => {
				const active = option.value === mode;
				return (
					<button
						key={option.value}
						type="button"
						aria-pressed={active}
						onClick={() => handleSelect(option.value)}
						className={
							active
								? "shrink-0 whitespace-nowrap rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-neutral-900 shadow-xs"
								: "shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium text-neutral-600 hover:text-neutral-900"
						}
					>
						{option.label}
					</button>
				);
			})}
		</fieldset>
	);
}
