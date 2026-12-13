import { createFileRoute } from "@tanstack/react-router";
import { LandingPage } from "@/components/kilora/landing-page";
import { demoAvailabilityQuery } from "@/lib/demo-accounts";
import { landingHead } from "@/lib/landing-seo";

export const Route = createFileRoute("/talleres")({
	loader: ({ context }) =>
		context.queryClient.ensureQueryData(demoAvailabilityQuery()),
	head: () => landingHead("workshop"),
	component: Page,
});

function Page() {
	return (
		<LandingPage audience="workshop" demoEnabled={Route.useLoaderData()} />
	);
}
