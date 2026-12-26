import { zodResolver } from "@hookform/resolvers/zod";
import type { components } from "@kilora/contracts";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { BadgeCheck, MapPin, Pencil, UserPlus, X } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { ConfirmDialog, FormDialog } from "@/components/kilora/form-dialog";
import {
	CancelButton,
	FormActions,
	RequiredLegend,
	RootError,
	SelectField,
	SubmitButton,
	TextField,
} from "@/components/kilora/form-fields";
import { emailField, nitLabel } from "@/components/kilora/form-schemas";
import { ListPagination } from "@/components/kilora/list-pagination";
import { EditWorkshopDialog } from "@/components/kilora/workshop-form";
import {
	DetailList,
	HelpTip,
	PageBody,
	PageHeader,
	SectionCard,
} from "@/components/kilora/workshop-ui";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import { useWorkshopMutation } from "@/features/taller/mutation";
import {
	unlessFailed,
	useTallerContext,
	useWorkshopId,
} from "@/features/taller/session";
import {
	adminActions,
	membersQuery,
	workshopQuery,
} from "@/features/taller/team";
import { applyFormError } from "@/lib/form-errors";
import { date, initials } from "@/lib/format";
import { warm } from "@/lib/route-data";
import { selectedWorkspace } from "@/lib/workspace-selection";

type Role = components["schemas"]["MemberInput"]["role"];

export const Route = createFileRoute("/taller/configuracion")({
	loader: ({ context }) => {
		const { workshopID } = selectedWorkspace(context.me);
		return warm(
			Promise.all([
				unlessFailed(
					context.queryClient.ensureQueryData(workshopQuery(workshopID)),
				),
				unlessFailed(
					context.queryClient.ensureQueryData(membersQuery(workshopID)),
				),
			]),
		);
	},
	component: SettingsPage,
});

const roleLabel: Record<string, string> = {
	admin: "Administrador",
	recepcion: "Recepción",
	mecanico: "Mecánico",
};
const roleHelp: Record<Role, string> = {
	admin: "Todo, incluido el equipo y la actividad",
	recepcion: "Vehículos, órdenes, cotizaciones e invitaciones",
	mecanico: "Solo lectura",
};

function SettingsPage() {
	const workshopID = useWorkshopId();
	const { me } = useTallerContext();
	const { data, isLoading, error } = useQuery(workshopQuery(workshopID));
	const isAdmin = data?.role === "admin";
	const verified = data?.workshop.verified_at;
	const [editing, setEditing] = useState(false);

	return (
		<PageBody>
			<PageHeader title="Mi taller" />
			{error && (
				<Alert variant="destructive">
					<AlertDescription>{error.message}</AlertDescription>
				</Alert>
			)}

			<div className="grid items-start gap-6 lg:grid-cols-2">
				<SectionCard
					title="Datos del taller"
					actions={
						isAdmin && (
							<Button
								size="sm"
								variant="ghost"
								onClick={() => setEditing(true)}
							>
								<Pencil className="size-3.5" />
								Editar
							</Button>
						)
					}
				>
					{isLoading ? (
						<Skeleton className="h-24" />
					) : (
						<div className="space-y-4">
							<DetailList
								items={[
									{ label: "Nombre comercial", value: data?.workshop.name },
									{
										label: nitLabel(data?.workshop.nit),
										value: data?.workshop.nit,
										mono: true,
										empty: "Sin registrar",
									},
									{
										label: "Verificación",
										value: verified
											? `Verificado el ${date(verified)}`
											: "Sin verificar",
									},
								]}
							/>
							{!verified && isAdmin && (
								<div className="flex items-center gap-1">
									<Button asChild size="sm" variant="outline">
										<a
											href={`mailto:hola@kilora.app?subject=${encodeURIComponent(
												`Verificación de taller: ${data?.workshop.name ?? ""}`,
											)}&body=${encodeURIComponent(
												`Hola equipo de Kilora,\n\nQuiero solicitar la verificación de mi taller:\n- Nombre: ${data?.workshop.name ?? ""}\n- ${nitLabel(data?.workshop.nit)}: ${data?.workshop.nit || "Por confirmar"}\n`,
											)}`}
										>
											<BadgeCheck className="size-3.5" />
											Solicitar verificación
										</a>
									</Button>
									<HelpTip text="Te llamamos para confirmar los datos. Después, tus clientes ven tu taller como verificado." />
								</div>
							)}
						</div>
					)}
				</SectionCard>

				<SectionCard title="Sucursales" bodyClassName="p-0 sm:p-0">
					{isLoading ? (
						<Skeleton className="m-5 h-20" />
					) : (
						<ul className="divide-y">
							{data?.branches.map((b) => {
								const role = me.memberships.find(
									(m) => m.branch_id === b.id,
								)?.role;
								return (
									<li
										key={b.id}
										className="flex items-center gap-3 px-4 py-3 text-[13px] sm:px-5"
									>
										<MapPin className="size-4 shrink-0 text-ink-3" />
										<span className="min-w-0 flex-1 font-medium wrap-anywhere">
											{b.name}
										</span>
										<span className="shrink-0 text-xs whitespace-nowrap text-ink-3">
											{role ? roleLabel[role] : "Sin acceso"}
										</span>
									</li>
								);
							})}
						</ul>
					)}
				</SectionCard>
			</div>

			{data && isAdmin && (
				<EditWorkshopDialog
					workshopID={workshopID}
					workshop={data.workshop}
					open={editing}
					onOpenChange={setEditing}
				/>
			)}

			<TeamCard
				workshopID={workshopID}
				isAdmin={isAdmin}
				currentUserID={me.user.id}
				branches={data?.branches ?? []}
			/>

			<SectionCard title="Quién ve tus servicios">
				<DetailList
					items={[
						{
							label: "Tu taller",
							value: "Todo, incluidos costos internos y notas internas",
						},
						{
							label: "Propietario",
							value: "Trabajos, fecha, kilometraje, precio y notas públicas",
						},
						{
							label: "Otros talleres",
							value: "Solo trabajo, fecha y kilometraje",
						},
					]}
				/>
			</SectionCard>
		</PageBody>
	);
}

type Member = components["schemas"]["Member"];

const memberSchema = z.object({
	email: emailField,
	branch_id: z.string().min(1, "Elige una sucursal"),
	role: z.enum(["recepcion", "mecanico", "admin"]),
});

const MEMBERS_PAGE_SIZE = 25;

function TeamCard({
	workshopID,
	isAdmin,
	currentUserID,
	branches,
}: {
	workshopID: string;
	isAdmin: boolean;
	currentUserID: string;
	branches: components["schemas"]["Branch"][];
}) {
	const { data = [], isLoading, error } = useQuery(membersQuery(workshopID));
	const remove = useWorkshopMutation(
		workshopID,
		adminActions(workshopID).removeMember,
	);
	const [open, setOpen] = useState(false);
	const [removing, setRemoving] = useState<Member | null>(null);
	const [page, setPage] = useState(1);
	const people = Object.values(
		data.reduce<Record<string, Member[]>>((acc, m) => {
			acc[m.user_id] = [...(acc[m.user_id] ?? []), m];
			return acc;
		}, {}),
	);
	const visiblePeople = people.slice(
		(page - 1) * MEMBERS_PAGE_SIZE,
		page * MEMBERS_PAGE_SIZE,
	);

	return (
		<SectionCard
			title="Equipo"
			actions={
				isAdmin && (
					<Button size="sm" variant="outline" onClick={() => setOpen(true)}>
						<UserPlus className="size-4" />
						Agregar miembro
					</Button>
				)
			}
			bodyClassName="p-0 sm:p-0"
		>
			{isLoading ? (
				<Skeleton className="m-5 h-24" />
			) : error ? (
				<Alert variant="destructive" className="m-4">
					<AlertDescription>{error.message}</AlertDescription>
				</Alert>
			) : (
				<>
					<ul className="divide-y">
						{visiblePeople.map((memberships) => {
							const m = memberships[0];
							const self = m.user_id === currentUserID;
							return (
								<li
									key={m.user_id}
									className="flex flex-wrap items-center gap-3 px-4 py-3 sm:px-5"
								>
									<span className="grid size-9 shrink-0 place-items-center rounded-full bg-secondary text-[11px] font-semibold text-ink-2">
										{initials(m.full_name)}
									</span>
									<div className="min-w-0 flex-1">
										<p className="flex items-center gap-1.5 text-[13px] font-semibold">
											<span title={m.full_name} className="min-w-0 truncate">
												{m.full_name}
											</span>
											{self && (
												<span className="shrink-0 font-normal text-ink-3">
													(tú)
												</span>
											)}
										</p>
										<p title={m.email} className="truncate text-xs text-ink-3">
											{m.email}
										</p>
									</div>
									<ul className="flex max-w-full flex-wrap gap-x-4 gap-y-1">
										{memberships.map((ms) => (
											<li
												key={ms.id}
												className="inline-flex max-w-full items-center gap-1.5 text-xs"
											>
												<span
													title={ms.branch_name}
													className="min-w-0 truncate text-ink-2"
												>
													{ms.branch_name}
												</span>
												<span className="shrink-0 whitespace-nowrap text-ink-3">
													{roleLabel[ms.role]}
												</span>
												{isAdmin && !self && (
													<button
														type="button"
														className="grid size-7 shrink-0 place-items-center rounded-full text-ink-3 hover:bg-destructive/10 hover:text-destructive sm:size-6"
														aria-label={`Quitar a ${ms.full_name} de ${ms.branch_name}`}
														title={`Quitar de ${ms.branch_name}`}
														onClick={() => setRemoving(ms)}
													>
														<X className="size-3.5" />
													</button>
												)}
											</li>
										))}
									</ul>
								</li>
							);
						})}
					</ul>
					{people.length > MEMBERS_PAGE_SIZE && (
						<ListPagination
							page={page}
							total={people.length}
							pageSize={MEMBERS_PAGE_SIZE}
							onPageChange={setPage}
						/>
					)}
				</>
			)}

			<FormDialog
				open={open}
				onOpenChange={setOpen}
				title="Agregar miembro"
				description="La persona necesita una cuenta de Kilora con ese correo."
			>
				<MemberForm
					workshopID={workshopID}
					branches={branches}
					onDone={() => setOpen(false)}
				/>
			</FormDialog>

			<ConfirmDialog
				open={!!removing}
				onOpenChange={(v) => {
					if (!v) setRemoving(null);
				}}
				title={`¿Quitar a ${removing?.full_name ?? ""} de ${removing?.branch_name ?? ""}?`}
				titleClassName="wrap-anywhere"
				description="Pierde el acceso a esa sucursal. Sus órdenes y registros se conservan."
				confirmLabel="Quitar acceso"
				variant="destructive"
				pending={remove.isPending}
				onConfirm={() =>
					removing &&
					remove.mutate(removing.id, {
						onSuccess: () => {
							toast.success("Miembro quitado");
							setRemoving(null);
						},
					})
				}
			/>
		</SectionCard>
	);
}

function MemberForm({
	workshopID,
	branches,
	onDone,
}: {
	workshopID: string;
	branches: components["schemas"]["Branch"][];
	onDone: () => void;
}) {
	const add = useWorkshopMutation(
		workshopID,
		adminActions(workshopID).addMember,
		{ inlineErrors: true },
	);
	const form = useForm({
		mode: "onChange",
		resolver: zodResolver(memberSchema),
		defaultValues: {
			email: "",
			branch_id: branches[0]?.id ?? "",
			role: "recepcion" as Role,
		},
	});
	const role = form.watch("role");
	const submit = form.handleSubmit(async (values) => {
		form.clearErrors("root");
		try {
			await add.mutateAsync(values);
			toast.success("Miembro agregado");
			onDone();
		} catch (error) {
			applyFormError(form, error);
		}
	});
	return (
		<Form {...form}>
			<form onSubmit={submit} className="grid gap-5" noValidate>
				<RequiredLegend />
				<TextField
					name="email"
					label="Correo"
					type="email"
					autoComplete="off"
					placeholder="persona@taller.com"
					autoFocus
					required
				/>
				<div className="grid gap-5 sm:grid-cols-2">
					<SelectField
						name="branch_id"
						label="Sucursal"
						options={branches.map((b) => ({ value: b.id, label: b.name }))}
						required
					/>
					<SelectField
						name="role"
						label="Rol"
						options={(["recepcion", "mecanico", "admin"] as Role[]).map(
							(r) => ({ value: r, label: roleLabel[r] }),
						)}
						description={roleHelp[role]}
						required
					/>
				</div>
				<RootError />
				<FormActions>
					<CancelButton onClick={onDone} />
					<SubmitButton pending={add.isPending} pendingLabel="Agregando…">
						Agregar miembro
					</SubmitButton>
				</FormActions>
			</form>
		</Form>
	);
}
