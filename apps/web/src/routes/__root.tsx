import archivoLatin from "@fontsource-variable/archivo/files/archivo-latin-wght-normal.woff2?url";
import interLatin from "@fontsource-variable/inter/files/inter-latin-wght-normal.woff2?url";
import { TanStackDevtools } from "@tanstack/react-devtools";
import { type QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtoolsPanel } from "@tanstack/react-query-devtools";
import {
	createRootRouteWithContext,
	HeadContent,
	Link,
	Scripts,
} from "@tanstack/react-router";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";
import { ThemeProvider } from "next-themes";
import { BreakUiToggle } from "@/components/kilora/break-ui-toggle";
import { ThemeColorSync } from "@/components/kilora/theme-color-sync";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { startPwa } from "@/lib/pwa";
import { THEME_COLORS } from "@/lib/theme-colors";
import appCss from "../styles.css?url";

startPwa();

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()(
	{
		head: () => ({
			meta: [
				{ charSet: "utf-8" },
				{
					name: "viewport",
					content:
						"width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content",
				},
				{ title: "Kilora" },
				{ name: "description", content: "Historial digital del vehículo" },
				{ name: "application-name", content: "Kilora" },
				{ name: "apple-mobile-web-app-title", content: "Kilora" },
				{ name: "mobile-web-app-capable", content: "yes" },
				{
					name: "apple-mobile-web-app-status-bar-style",
					content: "default",
				},
				{ name: "robots", content: "noindex, follow" },
			],
			links: [
				{ rel: "stylesheet", href: appCss },
				{ rel: "icon", href: "/favicon.ico", sizes: "48x48" },
				{ rel: "icon", href: "/icon.svg", type: "image/svg+xml" },
				{ rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
				{ rel: "manifest", href: "/site.webmanifest" },
				{
					rel: "preload",
					href: interLatin,
					as: "font",
					type: "font/woff2",
					crossOrigin: "anonymous",
				},
				{
					rel: "preload",
					href: archivoLatin,
					as: "font",
					type: "font/woff2",
					crossOrigin: "anonymous",
				},
			],
		}),
		shellComponent: RootDocument,
		notFoundComponent: NotFoundPage,
	},
);

function NotFoundPage() {
	return (
		<main className="grid min-h-dvh place-items-center px-5 py-12">
			<div className="max-w-md space-y-4 text-center">
				<p className="font-mono text-sm text-ink-3">404</p>
				<h1 className="font-display text-3xl font-bold">
					Página no encontrada
				</h1>
				<p className="text-sm text-ink-2">
					El enlace puede estar incompleto o la página ya no está disponible.
				</p>
				<Button asChild>
					<Link to="/">Volver al inicio</Link>
				</Button>
			</div>
		</main>
	);
}

function RootDocument({ children }: { children: React.ReactNode }) {
	const { queryClient } = Route.useRouteContext();

	return (
		<html lang="es-SV" suppressHydrationWarning>
			<head>
				<HeadContent />
				<meta
					name="theme-color"
					media="(prefers-color-scheme: light)"
					content={THEME_COLORS.light}
				/>
				<meta
					name="theme-color"
					media="(prefers-color-scheme: dark)"
					content={THEME_COLORS.dark}
				/>
			</head>
			<body className="antialiased" suppressHydrationWarning>
				<ThemeProvider
					attribute="class"
					defaultTheme="light"
					enableSystem
					disableTransitionOnChange
				>
					<ThemeColorSync />
					<QueryClientProvider client={queryClient}>
						<TooltipProvider>{children}</TooltipProvider>
						<Toaster
							richColors
							position="top-center"
							mobileOffset={{
								top: "max(16px, env(safe-area-inset-top, 0px))",
							}}
						/>
						{import.meta.env.DEV && <BreakUiToggle />}
						{import.meta.env.DEV && (
							<TanStackDevtools
								config={{ position: "bottom-right" }}
								plugins={[
									{
										name: "TanStack Router",
										render: <TanStackRouterDevtoolsPanel />,
									},
									{
										name: "TanStack Query",
										render: <ReactQueryDevtoolsPanel />,
									},
								]}
							/>
						)}
					</QueryClientProvider>
				</ThemeProvider>
				<Scripts />
			</body>
		</html>
	);
}
