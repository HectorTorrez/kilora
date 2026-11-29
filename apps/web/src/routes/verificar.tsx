import { createFileRoute } from "@tanstack/react-router";
import { AuthPage, safeRedirect } from "@/components/kilora/auth-page";
export const Route = createFileRoute("/verificar")({
	validateSearch: (search: { [key: string]: unknown }) => ({
		token: typeof search.token === "string" ? search.token : "",
		redirect:
			typeof search.redirect === "string"
				? safeRedirect(search.redirect)
				: undefined,
	}),
	component: Page,
});
function Page() {
	const { token, redirect } = Route.useSearch();
	return (
		<AuthPage
			mode={token ? "verificar" : "reenviar"}
			token={token}
			redirectTo={redirect}
		/>
	);
}
