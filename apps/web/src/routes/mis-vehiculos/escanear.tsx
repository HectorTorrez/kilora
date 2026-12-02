import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { Camera, ChevronRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { ownerVehiclesQuery } from "@/lib/owner";

export const Route = createFileRoute("/mis-vehiculos/escanear")({
	loader: async ({ context }) => {
		const vehicles = await context.queryClient.ensureQueryData(
			ownerVehiclesQuery(),
		);
		const [only] = vehicles;
		if (vehicles.length === 1 && only?.id) {
			throw redirect({
				to: "/mis-vehiculos/$vehicleId",
				params: { vehicleId: only.id },
				search: { escanear: true },
				replace: true,
			});
		}
		if (vehicles.length === 0) {
			throw redirect({ to: "/mis-vehiculos", replace: true });
		}
		return vehicles;
	},
	head: () => ({ meta: [{ title: "Escanear recibo · Kilora" }] }),
	component: Page,
});

function Page() {
	const initial = Route.useLoaderData();
	const { data: vehicles = initial } = useQuery({
		...ownerVehiclesQuery(),
		initialData: initial,
	});

	return (
		<main className="mx-auto max-w-xl space-y-5 px-4 py-6 pb-[calc(8.5rem+env(safe-area-inset-bottom,0px))] sm:px-6 sm:py-10 md:pb-12">
			<div className="flex items-start gap-3">
				<span
					aria-hidden
					className="grid size-11 shrink-0 place-items-center rounded-xl bg-seal text-white dark:bg-primary dark:text-primary-foreground"
				>
					<Camera className="size-5" />
				</span>
				<div className="min-w-0 space-y-1">
					<h1 className="font-display text-2xl font-bold tracking-tight">
						Escanear recibo
					</h1>
					<p className="text-sm text-ink-2">
						¿De cuál vehículo es el servicio?
					</p>
				</div>
			</div>
			<ul className="space-y-2.5">
				{vehicles.map((vehicle) => (
					<li key={vehicle.id}>
						<Link
							to="/mis-vehiculos/$vehicleId"
							params={{ vehicleId: vehicle.id }}
							search={{ escanear: true }}
							replace
							className="group block rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
						>
							<Card className="flex-row items-center gap-3 p-4 shadow-none transition-colors group-hover:border-seal dark:group-hover:border-primary">
								<div className="min-w-0 flex-1">
									<p className="truncate font-medium text-foreground">
										{vehicle.make} {vehicle.model}
										{vehicle.year ? ` ${vehicle.year}` : ""}
									</p>
									<p className="font-mono text-xs tracking-[0.14em] text-ink-3 uppercase">
										{vehicle.plate || "Sin placa"}
									</p>
								</div>
								<ChevronRight
									aria-hidden
									className="size-4 shrink-0 text-ink-3 group-hover:text-seal dark:group-hover:text-primary"
								/>
							</Card>
						</Link>
					</li>
				))}
			</ul>
		</main>
	);
}
