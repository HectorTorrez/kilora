import { useTheme } from "next-themes";
import { useEffect } from "react";
import { THEME_COLORS } from "@/lib/theme-colors";

export function ThemeColorSync() {
	const { theme, resolvedTheme } = useTheme();

	useEffect(() => {
		const followsSystem = !theme || theme === "system";
		const chosen = resolvedTheme === "dark" ? "dark" : "light";
		for (const meta of document.querySelectorAll<HTMLMetaElement>(
			'meta[name="theme-color"]',
		)) {
			const scheme = meta.media.includes("dark") ? "dark" : "light";
			meta.content = THEME_COLORS[followsSystem ? scheme : chosen];
		}
	}, [theme, resolvedTheme]);

	return null;
}
