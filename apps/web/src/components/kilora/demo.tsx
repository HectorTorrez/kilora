import { Alert, AlertDescription } from "@/components/ui/alert";

export function DemoBanner({ email }: { email: string }) {
	return email.toLowerCase().endsWith("@demo.kilora.app") ? (
		<Alert className="print-hidden rounded-none border-0 bg-secondary px-4 py-2 text-center text-xs">
			<AlertDescription className="block text-center text-xs">
				Estás en la demo. Otros visitantes ven estos datos.
			</AlertDescription>
		</Alert>
	) : null;
}
