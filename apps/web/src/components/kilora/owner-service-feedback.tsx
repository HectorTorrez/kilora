import type { components } from "@kilora/contracts";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { day, money, shortDate } from "@/lib/format";
import type { SavedServiceDraft } from "@/lib/service-drafts";
import { FormDialog } from "./form-dialog";
import { CancelButton, FormActions } from "./form-fields";

type Duplicate = components["schemas"]["DuplicateService"];
export function ServiceDraftNotice({
	phase,
	status,
	saved,
	pending,
	closeFailed,
	onResume,
	onDiscard,
	onCloseWithoutSaving,
}: {
	phase: "loading" | "restore" | "editing";
	status: "idle" | "saving" | "saved" | "error";
	saved: SavedServiceDraft | null;
	pending: boolean;
	closeFailed: boolean;
	onResume: () => void;
	onDiscard: () => void;
	onCloseWithoutSaving: () => void;
}) {
	if (phase === "loading") return null;
	if (saved)
		return (
			<Alert>
				<AlertDescription>
					<p className="font-medium">Tienes un servicio sin terminar</p>
					<p className="mt-1">
						{saved.values.summary || "Sin título"},{" "}
						{shortDate(new Date(saved.updatedAt).toISOString())}
					</p>
					{status === "error" && (
						<p className="mt-1 text-destructive">
							No pudimos descartar el borrador. Intenta de nuevo.
						</p>
					)}
					<div className="mt-3 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
						<Button
							type="button"
							size="sm"
							disabled={pending}
							onClick={onResume}
						>
							Retomar
						</Button>
						<Button
							type="button"
							size="sm"
							variant="outline"
							disabled={pending}
							onClick={onDiscard}
						>
							Descartar
						</Button>
					</div>
				</AlertDescription>
			</Alert>
		);
	if (status === "error")
		return (
			<Alert variant="destructive">
				<AlertDescription>
					<p>
						No pudimos conservar el borrador en este navegador. Puedes guardar
						el servicio normalmente.
					</p>
					{closeFailed && (
						<Button
							type="button"
							variant="outline"
							className="mt-3"
							disabled={pending}
							onClick={onCloseWithoutSaving}
						>
							Cerrar sin conservar cambios
						</Button>
					)}
				</AlertDescription>
			</Alert>
		);
	if (status === "idle") return null;
	return (
		<div className="flex items-center justify-between gap-2 text-xs text-ink-3">
			<output>
				{status === "saving" ? "Guardando borrador…" : "Borrador guardado"}
			</output>
			<Button
				type="button"
				variant="ghost"
				size="xs"
				disabled={pending}
				onClick={onDiscard}
			>
				Descartar borrador
			</Button>
		</div>
	);
}

export function DuplicateServiceDialog({
	duplicates,
	pending,
	onCancel,
	onConfirm,
}: {
	duplicates: Duplicate[] | null;
	pending: boolean;
	onCancel: () => void;
	onConfirm: () => void;
}) {
	return (
		<FormDialog
			open={duplicates !== null}
			onOpenChange={(open) => {
				if (!open && !pending) onCancel();
			}}
			title="¿Este servicio ya está guardado?"
			description="Encontramos servicios parecidos. El nuevo todavía no se guarda."
			className="sm:max-w-lg"
		>
			<ul className="divide-y">
				{duplicates?.map((record) => (
					<li key={record.id} className="py-3 text-sm">
						<p className="font-medium">{record.summary}</p>
						<p className="mt-1 text-ink-3">
							{day(record.performed_on)}
							{record.workshop_name ? `, ${record.workshop_name}` : ""}
							{record.total ? `, ${money(record.total)}` : ""}
						</p>
						<p className="mt-1 text-xs text-ink-2">
							{record.reason === "receipt"
								? "Ya tiene este mismo comprobante."
								: "Coinciden la fecha, el taller y el total."}
						</p>
					</li>
				))}
			</ul>

			<FormActions>
				<CancelButton disabled={pending} onClick={onCancel}>
					Volver
				</CancelButton>
				<Button
					type="button"
					className="w-full sm:w-auto"
					loading={pending}
					loadingLabel="Guardando…"
					onClick={onConfirm}
				>
					Guardar de todos modos
				</Button>
			</FormActions>
		</FormDialog>
	);
}
