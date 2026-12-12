import { useRef } from "react";
import type { LandingAudience } from "@/lib/site";
import { LandingFooter, LandingHeader } from "./landing";
import {
	OwnerClosing,
	OwnerFaq,
	OwnerHero,
	OwnerPricing,
	OwnerReceiptFlow,
	OwnerShare,
} from "./owner-landing";
import { useLandingMotion } from "./use-landing-motion";
import {
	WorkshopClosing,
	WorkshopFaq,
	WorkshopFlow,
	WorkshopHero,
	WorkshopPricing,
	WorkshopPrivacy,
} from "./workshop-landing";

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
					<WorkshopSections demoEnabled={demoEnabled} />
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

function WorkshopSections({ demoEnabled }: { demoEnabled: boolean }) {
	return (
		<>
			<WorkshopHero demoEnabled={demoEnabled} />
			<WorkshopFlow />
			<WorkshopPrivacy />
			<WorkshopPricing />
			<WorkshopFaq />
			<WorkshopClosing demoEnabled={demoEnabled} />
		</>
	);
}
