import { useRef } from "react";
import type { LandingAudience } from "@/lib/site";
import {
	AudienceBar,
	FaqSection,
	Features,
	FinalCta,
	Hero,
	HowItWorks,
	LandingFooter,
	LandingHeader,
	LocalTrust,
	OtherAudience,
	Problem,
	ServicePlans,
	TwoLayers,
} from "./landing";
import { useLandingMotion } from "./use-landing-motion";

export function LandingPage({ audience }: { audience: LandingAudience }) {
	const pageRef = useRef<HTMLDivElement>(null);
	useLandingMotion(pageRef, audience);

	return (
		<div ref={pageRef} className="min-h-dvh bg-background">
			<a
				href="#contenido"
				className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-card focus:px-4 focus:py-2 focus:shadow"
			>
				Saltar al contenido
			</a>
			<LandingHeader audience={audience} />
			<AudienceBar audience={audience} />
			<main id="contenido">
				<Hero audience={audience} />
				<Problem audience={audience} />
				<HowItWorks audience={audience} />
				<Features audience={audience} />
				<TwoLayers audience={audience} />
				<LocalTrust audience={audience} />
				<ServicePlans audience={audience} />
				<FaqSection audience={audience} />
				<FinalCta audience={audience} />
				<OtherAudience audience={audience} />
			</main>
			<LandingFooter audience={audience} />
		</div>
	);
}
