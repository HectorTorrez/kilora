import { useRef } from "react";
import type { LandingAudience } from "@/lib/site";
import {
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
import {
	OwnerClosing,
	OwnerFaq,
	OwnerHero,
	OwnerPricing,
	OwnerReceiptFlow,
	OwnerShare,
} from "./owner-landing";
import { useLandingMotion } from "./use-landing-motion";

export function LandingPage({
	audience,
	demoEnabled,
}: {
	audience: LandingAudience;
	demoEnabled: boolean;
}) {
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
			<LandingHeader audience={audience} demoEnabled={demoEnabled} />
			<main id="contenido">
				{audience === "owner" ? (
					<OwnerSections demoEnabled={demoEnabled} />
				) : (
					<WorkshopSections />
				)}
			</main>
			<LandingFooter audience={audience} />
		</div>
	);
}

function OwnerSections({ demoEnabled }: { demoEnabled: boolean }) {
	return (
		<>
			<OwnerHero demoEnabled={demoEnabled} />
			<OwnerReceiptFlow />
			<OwnerShare />
			<OwnerPricing />
			<OwnerFaq />
			<OwnerClosing demoEnabled={demoEnabled} />
		</>
	);
}

function WorkshopSections() {
	return (
		<>
			<Hero audience="workshop" />
			<Problem audience="workshop" />
			<HowItWorks audience="workshop" />
			<Features audience="workshop" />
			<TwoLayers audience="workshop" />
			<LocalTrust audience="workshop" />
			<ServicePlans audience="workshop" />
			<FaqSection audience="workshop" />
			<FinalCta audience="workshop" />
			<OtherAudience audience="workshop" />
		</>
	);
}
