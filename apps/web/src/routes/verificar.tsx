import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/components/kilora/auth-page";
import { safeRedirect } from "@/lib/auth";
export const Route = createFileRoute("/verificar")({
	validateSearch: (search: {
		[key: string]: unknown;
	}): { token: string; email?: string; redirect?: string } => ({
		token: typeof search.token === "string" ? search.token : "",
		email: typeof search.email === "string" ? search.email : undefined,
		redirect:
			typeof search.redirect === "string"
				? safeRedirect(search.redirect)
				: undefined,
	}),
	component: Page,
});
function Page() {
	const { token, email, redirect } = Route.useSearch();
	return (
		<AuthPage
			mode={token ? "verificar" : "reenviar"}
			token={token}
			initialEmail={email}
			redirectTo={redirect}
		/>
	);
}
