import { Link, useRouter } from "@tanstack/react-router";
import { BadgeCheck } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export function KiloraLink() {
	return (
		<Link
			to="/"
			className="inline-block font-display text-lg font-bold tracking-[0.2em]"
		>
			KILORA
		</Link>
	);
}

export function VerifiedWorkshop() {
	return (
		<p className="flex items-center gap-1.5 text-sm text-ink-2">
			<BadgeCheck className="size-4 shrink-0" aria-hidden />
			Taller verificado
		</p>
	);
}

export function PublicTokenUnavailable({
	title,
	description,
}: {
	title: string;
	description: string;
}) {
	return (
		<main className="mx-auto max-w-xl px-5 py-16">
			<div className="space-y-4">
				<KiloraLink />
				<h1 className="font-display text-2xl font-bold">{title}</h1>
				<p className="text-sm text-ink-2">{description}</p>{" "}
				<Button asChild variant="outline">
					<Link to="/">Ir al inicio</Link>
				</Button>
			</div>
		</main>
	);
}

export function PublicTokenError({ title }: { title: string }) {
	const router = useRouter();
	return (
		<main className="mx-auto max-w-xl px-5 py-16">
			<Alert variant="destructive">
				<AlertTitle>{title}</AlertTitle>
				<AlertDescription>
					Intenta de nuevo en un momento.
					<Button
						type="button"
						variant="outline"
						className="mt-3"
						onClick={() => void router.invalidate()}
					>
						Reintentar
					</Button>
				</AlertDescription>
			</Alert>
		</main>
	);
}
