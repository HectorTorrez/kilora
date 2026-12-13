import type { components } from "@kilora/contracts";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, Share2 } from "lucide-react";
import { useId, useState } from "react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { errorMessage } from "@/lib/api";
import { date, day, km, plural } from "@/lib/format";
import { mechanicShareActions, mechanicShareQuery } from "@/lib/mechanic-share";
import {
	OWNER_HISTORY_PAGE_SIZE,
	ownerHistoryQuery,
	useOwnerMutation,
} from "@/lib/owner";
import { queryKeys } from "@/lib/query-keys";
import { ListPagination } from "./list-pagination";
import { WhatsAppShare } from "./whatsapp-share";
import { CopyField } from "./workshop-ui";

type Created = components["schemas"]["MechanicShareCreated"];

export function MechanicShare({
	vehicleID,
	open: controlledOpen,
	onOpenChange,
	hideTrigger = false,
}: {
	vehicleID: string;
	open?: boolean;
	onOpenChange?: (open: boolean) => void;
	hideTrigger?: boolean;
}) {
	const [internalOpen, setInternalOpen] = useState(false);
	const open = controlledOpen ?? internalOpen;
	const setOpen = onOpenChange ?? setInternalOpen;
	return (
		<>
			{!hideTrigger && (
				<Button type="button" variant="outline" onClick={() => setOpen(true)}>
					<Share2 />
					Compartir con mi mecánico
				</Button>
			)}
			<Dialog open={open} onOpenChange={setOpen}>
				{open && <MechanicShareDialog key={vehicleID} vehicleID={vehicleID} />}
			</Dialog>
		</>
	);
}

function MechanicShareDialog({ vehicleID }: { vehicleID: string }) {
	const scope = useId();
	const status = useQuery(mechanicShareQuery(vehicleID));
	const [selected, setSelected] = useState(() => new Set<string>());
	const [includeMaintenance, setIncludeMaintenance] = useState(false);
	const [created, setCreated] = useState<Created | null>(null);
	const shareKeys = [queryKeys.owner.mechanicShare(vehicleID)] as const;
	const create = useOwnerMutation(
		(body: components["schemas"]["MechanicShareInput"]) =>
			mechanicShareActions.create(vehicleID, body),
		{ invalidateKeys: shareKeys },
	);
	const revoke = useOwnerMutation(
		() => mechanicShareActions.revoke(vehicleID),
		{ invalidateKeys: shareKeys },
	);
	const active = created ?? status.data?.active;
	const selectAll = useSelectAllServices(vehicleID, setSelected);
	const pending = [create, revoke, selectAll].some(
		(action) => action.isPending,
	);
	const toggleSelection = (id: string, checked: boolean) =>
		setSelected((previous) => {
			const next = new Set(previous);
			if (checked) next.add(id);
			else next.delete(id);
			return next;
		});
	return (
		<DialogContent className="flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-xl">
			<DialogHeader className="shrink-0 border-b px-5 py-4 pr-12 sm:px-6">
				<DialogTitle>Compartir con mi mecánico</DialogTitle>
				<DialogDescription>
					Elegí los servicios que querés mostrar. El enlace dura 7 días y se
					abre sin cuenta. Incluye fechas, kilometraje, trabajos, repuestos y
					talleres; excluye montos, notas y comprobantes.
				</DialogDescription>
			</DialogHeader>
			<div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4 sm:px-6">
				{status.isPending ? (
					<Skeleton className="h-16" aria-label="Cargando enlace…" />
				) : status.isError ? (
					<Alert variant="destructive">
						<AlertDescription>
							No pudimos consultar el enlace.{" "}
							<Button
								variant="link"
								loading={status.isFetching}
								onClick={() => status.refetch()}
							>
								Reintentar
							</Button>
						</AlertDescription>
					</Alert>
				) : (
					<>
						{active && (
							<ActiveMechanicLink
								active={active}
								created={created}
								pending={pending}
								revoking={revoke.isPending}
								onRevoke={() =>
									revoke.mutate(undefined, {
										onSuccess: () => {
											setCreated(null);
											toast.success("Enlace desactivado");
										},
										onError: (error) => toast.error(errorMessage(error)),
									})
								}
							/>
						)}
						<div className="flex flex-wrap gap-2">
							<Button
								type="button"
								variant="outline"
								size="sm"
								loading={selectAll.isPending}
								disabled={pending}
								onClick={selectAll.select}
							>
								{selectAll.isPending ? "Seleccionando…" : "Seleccionar todos"}
							</Button>
							<Button
								type="button"
								variant="ghost"
								size="sm"
								disabled={pending || selected.size === 0}
								onClick={() => setSelected(new Set())}
							>
								Limpiar selección
							</Button>
						</div>
						<fieldset disabled={pending} className="min-w-0 space-y-3">
							<legend className="mb-1 text-sm font-semibold">
								Servicios para compartir
							</legend>
							<p className="text-xs text-ink-3">
								La selección se conserva al cambiar de página. Seleccionar todos
								incluye hasta los 200 servicios más recientes. Los servicios
								nuevos no se agregan solos.
							</p>
							<ServiceSelection
								vehicleID={vehicleID}
								selected={selected}
								onToggle={toggleSelection}
							/>
							<label
								htmlFor={`${scope}-maintenance`}
								className="flex min-h-12 cursor-pointer items-start gap-3 rounded-lg bg-muted p-3 text-sm"
							>
								<Checkbox
									className="mt-1 shrink-0"
									id={`${scope}-maintenance`}
									checked={includeMaintenance}
									onCheckedChange={(checked) =>
										setIncludeMaintenance(checked === true)
									}
								/>
								<span>
									Incluir próximos mantenimientos
									<span className="mt-1 block text-xs text-ink-3">
										Estimaciones basadas solo en los servicios seleccionados,
										tus intervalos y la última lectura de kilometraje.
									</span>
								</span>
							</label>
						</fieldset>
					</>
				)}
			</div>
			{!status.isPending && !status.isError && (
				<DialogFooter className="shrink-0 flex-col items-stretch gap-3 border-t bg-card px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
					<output
						className="text-sm text-ink-3 tabular-nums"
						aria-live="polite"
					>
						{plural(
							selected.size,
							"servicio seleccionado",
							"servicios seleccionados",
						)}
					</output>
					<CreateMechanicLinkButton
						pending={pending}
						creating={create.isPending}
						hasSelection={selected.size > 0}
						hasActiveLink={!!active}
						onCreate={() =>
							create.mutate(
								{
									record_ids: [...selected],
									include_maintenance: includeMaintenance,
								},
								{
									onSuccess: setCreated,
									onError: (error) => toast.error(errorMessage(error)),
								},
							)
						}
					/>
				</DialogFooter>
			)}
		</DialogContent>
	);
}

function CreateMechanicLinkButton({
	pending,
	creating,
	hasSelection,
	hasActiveLink,
	onCreate,
}: {
	pending: boolean;
	creating: boolean;
	hasSelection: boolean;
	hasActiveLink: boolean;
	onCreate: () => void;
}) {
	return (
		<Button
			type="button"
			disabled={pending || !hasSelection}
			loading={creating}
			loadingLabel="Creando enlace…"
			onClick={onCreate}
		>
			{hasActiveLink
				? "Crear enlace nuevo con esta selección"
				: "Crear enlace con esta selección"}
		</Button>
	);
}

function useSelectAllServices(
	vehicleID: string,
	onSelected: (ids: Set<string>) => void,
) {
	const queryClient = useQueryClient();
	const [isPending, setIsPending] = useState(false);
	const select = async () => {
		setIsPending(true);
		try {
			const first = await queryClient.fetchQuery(ownerHistoryQuery(vehicleID));
			const count = Math.min(first.total ?? first.records.length, 200);
			const remaining = await Promise.all(
				Array.from(
					{
						length: Math.max(0, Math.ceil(count / OWNER_HISTORY_PAGE_SIZE) - 1),
					},
					(_, index) =>
						queryClient.fetchQuery(ownerHistoryQuery(vehicleID, index + 2)),
				),
			);
			const records = [first, ...remaining]
				.flatMap((page) => page.records)
				.slice(0, 200);
			onSelected(new Set(records.map((record) => record.id)));
			if ((first.total ?? 0) > 200)
				toast.info(
					"Seleccionamos los 200 servicios más recientes, el máximo por enlace.",
				);
		} catch (error) {
			toast.error(errorMessage(error));
		} finally {
			setIsPending(false);
		}
	};
	return { isPending, select };
}

function ServiceSelection({
	vehicleID,
	selected,
	onToggle,
}: {
	vehicleID: string;
	selected: ReadonlySet<string>;
	onToggle: (id: string, checked: boolean) => void;
}) {
	const scope = useId();
	const [page, setPage] = useState(1);
	const history = useQuery(ownerHistoryQuery(vehicleID, page));
	return (
		<>
			{history.isError ? (
				<Alert variant="destructive">
					<AlertDescription>
						No pudimos cargar los servicios.{" "}
						<Button
							variant="link"
							loading={history.isFetching}
							onClick={() => history.refetch()}
						>
							Reintentar
						</Button>
					</AlertDescription>
				</Alert>
			) : history.isPending ? (
				<Skeleton className="h-32" aria-label="Cargando servicios…" />
			) : (
				<>
					{history.data.records.length ? (
						<div
							className="divide-y rounded-lg border"
							aria-busy={history.isFetching}
						>
							{history.data.records.map((record) => (
								<label
									key={record.id}
									htmlFor={`${scope}-${record.id}`}
									className="flex min-h-12 cursor-pointer items-start gap-3 p-3 hover:bg-muted/40"
								>
									<Checkbox
										id={`${scope}-${record.id}`}
										className="mt-1 shrink-0"
										checked={selected.has(record.id)}
										disabled={
											history.isPlaceholderData ||
											(!selected.has(record.id) && selected.size >= 200)
										}
										onCheckedChange={(checked) =>
											onToggle(record.id, checked === true)
										}
									/>
									<span className="min-w-0 text-sm wrap-anywhere">
										<span className="block font-medium wrap-anywhere">
											{record.summary}
										</span>
										<span className="font-mono text-xs text-ink-3 tabular-nums">
											{day(record.performed_on)} ·{" "}
											{record.odometer_km != null
												? km(record.odometer_km)
												: "Sin kilometraje"}
										</span>
									</span>
								</label>
							))}
						</div>
					) : (
						<p className="rounded-lg border border-dashed p-4 text-sm text-ink-3">
							Guardá un servicio para poder compartirlo.
						</p>
					)}
					{(history.data.total ?? 0) > OWNER_HISTORY_PAGE_SIZE && (
						<ListPagination
							page={page}
							total={history.data.total}
							pageSize={OWNER_HISTORY_PAGE_SIZE}
							onPageChange={setPage}
							pending={history.isFetching}
						/>
					)}
				</>
			)}
		</>
	);
}

function ActiveMechanicLink({
	active,
	created,
	pending,
	revoking,
	onRevoke,
}: {
	active: components["schemas"]["MechanicShareStatus"];
	created: Created | null;
	pending: boolean;
	revoking: boolean;
	onRevoke: () => void;
}) {
	return (
		<div className="space-y-3 rounded-lg border p-3">
			<p className="text-sm tabular-nums">
				Enlace activo hasta el {date(active.expires_at)}. Crear otro desactiva
				el anterior.
			</p>
			{created ? (
				<>
					<CopyField value={created.url} label="Enlace para el mecánico" />
					<WhatsAppShare
						whatsAppURL={created.whatsapp_url}
						phoneLabel="WhatsApp del mecánico"
					/>
				</>
			) : (
				<p className="text-xs text-ink-3">
					El enlace no se puede recuperar. Seleccioná servicios para crear uno
					nuevo.
				</p>
			)}
			<div className="flex flex-wrap items-center gap-2">
				{created ? (
					<Button asChild variant="outline" size="sm">
						<a href={created.url} target="_blank" rel="noopener noreferrer">
							<ExternalLink />
							Ver lo compartido
						</a>
					</Button>
				) : null}
				<Button
					type="button"
					variant="ghost"
					size="sm"
					className="text-destructive hover:text-destructive"
					disabled={pending}
					loading={revoking}
					onClick={onRevoke}
				>
					{revoking ? "Desactivando…" : "Desactivar enlace"}
				</Button>
			</div>
		</div>
	);
}
