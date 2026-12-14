import { Link, useRouter } from "@tanstack/react-router";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function PublicTokenUnavailable({
	title,
	description,
}: {
	title: string;
	description: string;
}) {
	return (
		<main className="mx-auto max-w-xl px-5 py-16">
			<Card className="space-y-4 p-6 shadow-none">
				<p className="text-xs font-semibold tracking-widest text-seal">
					<Link to="/" className="underline-offset-4 hover:underline">
						KILORA
					</Link>
				</p>
				<h1 className="font-display text-2xl font-bold">{title}</h1>
				<p className="text-sm text-ink-3">{description}</p>
				<div>
					<Button asChild variant="outline" size="sm">
						<Link to="/">Ir al inicio de Kilora</Link>
					</Button>
				</div>
			</Card>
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
					Intentá de nuevo en un momento.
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
