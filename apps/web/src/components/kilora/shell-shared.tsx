import { LogOut, Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { lazy, useEffect } from "react";
import {
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export const LazyAssistantChat = lazy(() =>
	import("@/components/kilora/assistant-chat").then((m) => ({
		default: m.AssistantChat,
	})),
);

const THEME_OPTIONS = [
	["light", "Claro", Sun],
	["dark", "Oscuro", Moon],
	["system", "Auto", Monitor],
] as const;

export function useCommandShortcut(onToggle: () => void) {
	useEffect(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
				event.preventDefault();
				onToggle();
			}
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [onToggle]);
}

export function ThemePicker() {
	const { theme, setTheme } = useTheme();
	return (
		<>
			<DropdownMenuLabel className="text-xs font-medium text-ink-3">
				Apariencia
			</DropdownMenuLabel>
			<div className="grid grid-cols-3 gap-1 px-2 pb-1.5">
				{THEME_OPTIONS.map(([value, label, Icon]) => {
					const activeTheme = (theme ?? "light") === value;
					return (
						<button
							key={value}
							type="button"
							aria-pressed={activeTheme}
							onClick={() => setTheme(value)}
							className={cn(
								"flex flex-col items-center gap-1 rounded-md border px-2 py-1.5 text-[11px] font-medium transition-colors",
								activeTheme
									? "border-seal bg-seal-soft text-seal dark:border-primary dark:bg-accent dark:text-accent-foreground"
									: "border-transparent bg-secondary/60 text-ink-2 hover:bg-secondary",
							)}
						>
							<Icon className="size-3.5" aria-hidden="true" />
							{label}
						</button>
					);
				})}
			</div>
		</>
	);
}

export function UserMenuHeader({
	name,
	email,
}: {
	name: string;
	email: string;
}) {
	return (
		<>
			<DropdownMenuLabel className="font-normal">
				<span
					className="block truncate text-sm font-semibold text-foreground"
					title={name}
				>
					{name}
				</span>
				<span className="block truncate text-xs text-ink-3" title={email}>
					{email}
				</span>
			</DropdownMenuLabel>
			<DropdownMenuSeparator />
			<ThemePicker />
			<DropdownMenuSeparator />
		</>
	);
}

export function SignOutMenuItem({
	signingOut,
	onSignOut,
}: {
	signingOut: boolean;
	onSignOut: () => void;
}) {
	return (
		<DropdownMenuItem
			variant="destructive"
			disabled={signingOut}
			onSelect={onSignOut}
		>
			<LogOut className="size-4" />
			{signingOut ? "Cerrando sesión…" : "Cerrar sesión"}
		</DropdownMenuItem>
	);
}
