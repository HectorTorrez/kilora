import { createFileRoute } from "@tanstack/react-router";
import { LandingPage } from "@/components/kilora/landing-page";
import { demoAvailabilityQuery } from "@/lib/demo-accounts";
import { landingHead } from "@/lib/landing-seo";

export const Route = createFileRoute("/")({
	head: () => landingHead("owner"),
	loader: ({ context }) =>
		context.queryClient.ensureQueryData(demoAvailabilityQuery()),
	component: Page,
});

function Page() {
	return <LandingPage audience="owner" demoEnabled={Route.useLoaderData()} />;
}
