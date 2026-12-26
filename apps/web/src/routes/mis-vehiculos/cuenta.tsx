import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import {
	Bell,
	Monitor,
	Moon,
	Palette,
	ShieldCheck,
	Sun,
	UserRound,
} from "lucide-react";
import { useTheme } from "next-themes";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { FormDialog } from "@/components/kilora/form-dialog";
import {
	CancelButton,
	FormActions,
	PasswordField,
	RequiredLegend,
	RootError,
	SubmitButton,
	TextField,
} from "@/components/kilora/form-fields";
import { personName } from "@/components/kilora/form-schemas";
import { PhoneField } from "@/components/kilora/phone-field";
import { optionalPhone } from "@/components/kilora/phone-schema";
import { BackLink, PageHeader } from "@/components/kilora/workshop-ui";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Form } from "@/components/ui/form";
import { errorMessage } from "@/lib/api";
import {
	meQuery,
	useAccountCredentials,
	useUpdateEmailPreferences,
	useUpdateProfile,
} from "@/lib/auth";
import { applyFormError } from "@/lib/form-errors";
import { cn } from "@/lib/utils";

const sections = [
	{
		id: "perfil",
		label: "Perfil",
		icon: UserRound,
	},
	{
		id: "notificaciones",
		label: "Notificaciones",
		icon: Bell,
	},
	{
		id: "apariencia",
		label: "Apariencia",
		icon: Palette,
	},
	{
		id: "seguridad",
		label: "Seguridad",
		icon: ShieldCheck,
	},
] as const;

type Section = (typeof sections)[number]["id"];

const isSection = (value: unknown): value is Section =>
	sections.some((section) => section.id === value);

export const Route = createFileRoute("/mis-vehiculos/cuenta")({
	validateSearch: (search: { seccion?: Section }): { seccion?: Section } => ({
		seccion: isSection(search.seccion) ? search.seccion : undefined,
	}),
	component: AccountPage,
});

const profileSchema = z.object({ full_name: personName, phone: optionalPhone });
const credentialSchema = z.object({
	current_password: z.string().min(1, "Ingresa tu contraseña actual"),
	password: z.string(),
	confirmation: z.string(),
});

function AccountPage() {
	const { data: me } = useQuery(meQuery());
	const { seccion = "perfil" } = Route.useSearch();
	const navigate = Route.useNavigate();
	const [deleting, setDeleting] = useState(false);
	if (!me) return null;
	const demo = me.user.email.endsWith("@demo.kilora.app");
	const active =
		sections.find((section) => section.id === seccion) ?? sections[0];
	const select = (id: Section) =>
		navigate({
			search: { seccion: id === "perfil" ? undefined : id },
			replace: true,
			resetScroll: false,
		});
	return (
		<main className="mx-auto max-w-5xl space-y-6 px-4 py-5 pb-[calc(8.5rem+env(safe-area-inset-bottom,0px))] sm:px-6 sm:py-8 md:pb-12 lg:px-8">
			<PageHeader
				back={<BackLink to="/mis-vehiculos">Mis vehículos</BackLink>}
				title="Mi cuenta"
			/>
			{demo && (
				<p className="rounded-lg border bg-secondary p-4 text-sm">
					En la cuenta de demostración no puedes cambiar estos datos.
				</p>
			)}
			<div className="grid items-start gap-6 md:grid-cols-[14rem_minmax(0,1fr)] lg:gap-8">
				<nav
					aria-label="Secciones de la cuenta"
					className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:-mx-6 sm:px-6 md:sticky md:top-20 md:mx-0 md:overflow-visible md:px-0"
				>
					<ul className="flex gap-2 md:flex-col md:gap-1">
						{sections.map(({ id, label, icon: Icon }) => {
							const current = id === active.id;
							return (
								<li key={id} className="shrink-0">
									<button
										type="button"
										aria-current={current ? "page" : undefined}
										onClick={() => select(id)}
										className={cn(
											"pressable flex w-full items-center gap-3 rounded-full border px-3.5 py-2 text-left text-sm font-medium transition-colors md:rounded-lg md:border-transparent md:px-3 md:py-2.5",
											current
												? "border-seal bg-seal-soft text-seal dark:border-primary dark:bg-accent dark:text-accent-foreground md:border-transparent"
												: "border-border bg-background/60 text-ink-2 hover:bg-secondary md:bg-transparent",
										)}
									>
										<Icon className="size-4 shrink-0" aria-hidden />
										<span className="min-w-0">
											<span className="block whitespace-nowrap">{label}</span>
										</span>
									</button>
								</li>
							);
						})}
					</ul>
				</nav>

				<section
					aria-labelledby="account-section-title"
					className="min-w-0 space-y-6"
				>
					<h2 id="account-section-title" className="sr-only">
						{active.label}
					</h2>
					{active.id === "perfil" && (
						<Card className="shadow-none">
							<CardHeader>
								<CardTitle>Perfil</CardTitle>
							</CardHeader>
							<CardContent className="grid gap-5">
								<div>
									<p className="text-sm font-medium"> Correo </p>
									<p className="mt-1 text-sm text-ink-2 wrap-anywhere">
										{me.user.email}
									</p>
								</div>
								<ProfileForm key={me.user.id} user={me.user} disabled={demo} />
							</CardContent>
						</Card>
					)}

					{active.id === "notificaciones" && (
						<EmailPreferences
							enabled={me.user.maintenance_emails_enabled}
							disabled={demo}
						/>
					)}

					{active.id === "apariencia" && <AppearanceCard />}

					{active.id === "seguridad" && (
						<>
							<Card className="shadow-none">
								<CardHeader>
									<CardTitle>Cambiar contraseña</CardTitle>
									<CardDescription>
										Al cambiarla se cierran todas tus sesiones.
									</CardDescription>
								</CardHeader>
								<CardContent>
									<CredentialsForm deleting={false} disabled={demo} />
								</CardContent>
							</Card>
							<Card className="shadow-none">
								<CardHeader>
									<CardTitle>Eliminar cuenta</CardTitle>
									<CardDescription>
										Se borran tu perfil y tu acceso, y tus vehículos se
										desvinculan. El historial de servicios se conserva.
									</CardDescription>
								</CardHeader>
								<CardContent className="grid gap-4">
									{me.memberships.length > 0 && (
										<p className="text-sm text-ink-3">
											Antes, pide a otro administrador que te quite del equipo
											de tus talleres.
										</p>
									)}
									<Button
										variant="outline"
										className="w-fit text-destructive hover:text-destructive"
										disabled={demo || me.memberships.length > 0}
										onClick={() => setDeleting(true)}
									>
										Eliminar mi cuenta
									</Button>
								</CardContent>
							</Card>
						</>
					)}
				</section>
			</div>
			<FormDialog
				open={deleting}
				onOpenChange={setDeleting}
				title="¿Eliminar tu cuenta permanentemente?"
				description="Perderás el acceso a tus vehículos. Esta acción no se puede deshacer. Confirma con tu contraseña actual."
			>
				<CredentialsForm
					deleting
					disabled={false}
					onCancel={() => setDeleting(false)}
				/>
			</FormDialog>
		</main>
	);
}

function AppearanceCard() {
	const { theme, setTheme } = useTheme();
	const current = theme ?? "light";
	return (
		<Card className="shadow-none">
			<CardHeader>
				<CardTitle>Apariencia</CardTitle>
			</CardHeader>
			<CardContent>
				<div className="grid grid-cols-3 gap-2">
					{(
						[
							["light", "Claro", Sun],
							["dark", "Oscuro", Moon],
							["system", "Sistema", Monitor],
						] as const
					).map(([value, label, Icon]) => {
						const active = current === value;
						return (
							<button
								key={value}
								type="button"
								aria-pressed={active}
								onClick={() => setTheme(value)}
								className={cn(
									"pressable flex flex-col items-center gap-1.5 rounded-lg border px-3 py-3 text-xs font-medium",
									active
										? "border-seal bg-seal-soft text-seal dark:border-primary dark:bg-accent dark:text-accent-foreground"
										: "border-border bg-background/60 text-ink-2 hover:bg-secondary",
								)}
							>
								<Icon className="size-4" aria-hidden />
								{label}
							</button>
						);
					})}
				</div>
			</CardContent>
		</Card>
	);
}

function ProfileForm({
	user,
	disabled,
}: {
	user: { full_name: string; phone?: string | null };
	disabled: boolean;
}) {
	const update = useUpdateProfile();
	const form = useForm({
		mode: "onChange",
		resolver: zodResolver(profileSchema),
		defaultValues: { full_name: user.full_name, phone: user.phone ?? "" },
	});
	return (
		<Form {...form}>
			<form
				className="grid gap-5"
				noValidate
				onSubmit={form.handleSubmit(async (values) => {
					form.clearErrors("root");
					try {
						await update.mutateAsync({
							...values,
							phone: values.phone || null,
						});
						form.reset(values);
						toast.success("Perfil actualizado");
					} catch (error) {
						applyFormError(form, error);
					}
				})}
			>
				<fieldset
					disabled={disabled || update.isPending}
					className="grid gap-5"
				>
					<RequiredLegend />
					<TextField
						name="full_name"
						label="Nombre completo"
						autoComplete="name"
						maxLength={100}
						required
					/>
					<PhoneField name="phone" label="Teléfono" optional />
					<RootError />
					<FormActions>
						<SubmitButton
							pending={update.isPending}
							disabled={!form.formState.isDirty}
						>
							Guardar cambios
						</SubmitButton>
					</FormActions>
				</fieldset>
			</form>
		</Form>
	);
}

function CredentialsForm({
	deleting,
	disabled,
	onCancel,
}: {
	deleting: boolean;
	disabled: boolean;
	onCancel?: () => void;
}) {
	const mutation = useAccountCredentials();
	const router = useRouter();
	const schema = credentialSchema.superRefine((values, ctx) => {
		if (deleting) return;
		if ([...values.password].length < 8)
			ctx.addIssue({
				code: "custom",
				path: ["password"],
				message: "Usa al menos 8 caracteres",
			});
		if (values.password !== values.confirmation)
			ctx.addIssue({
				code: "custom",
				path: ["confirmation"],
				message: "Las contraseñas no coinciden",
			});
	});
	const form = useForm({
		mode: "onChange",
		resolver: zodResolver(schema),
		defaultValues: { current_password: "", password: "", confirmation: "" },
	});
	return (
		<Form {...form}>
			<form
				className="grid gap-5"
				noValidate
				onSubmit={form.handleSubmit(async (values) => {
					form.clearErrors("root");
					try {
						await mutation.mutateAsync({
							deleting,
							current_password: values.current_password,
							password: values.password,
						});
						toast.success(
							deleting
								? "Tu cuenta fue eliminada"
								: "Contraseña actualizada. Inicia sesión de nuevo.",
						);
						await router.navigate({
							to: "/login",
							search: { redirect: undefined },
						});
						await router.invalidate();
					} catch (error) {
						applyFormError(form, error);
					}
				})}
			>
				<fieldset
					disabled={disabled || mutation.isPending}
					className="grid gap-5"
				>
					<RequiredLegend />
					<PasswordField
						name="current_password"
						label="Contraseña actual"
						autoComplete="current-password"
						required
					/>
					{!deleting && (
						<>
							<PasswordField
								name="password"
								label="Nueva contraseña"
								autoComplete="new-password"
								required
							/>
							<PasswordField
								name="confirmation"
								label="Confirmar nueva contraseña"
								autoComplete="new-password"
								required
							/>
						</>
					)}
					<RootError />
					<FormActions>
						{onCancel && <CancelButton onClick={onCancel} />}
						<SubmitButton
							pending={mutation.isPending}
							variant={deleting ? "destructive" : "default"}
						>
							{deleting
								? "Eliminar cuenta permanentemente"
								: "Cambiar contraseña"}
						</SubmitButton>
					</FormActions>
				</fieldset>
			</form>
		</Form>
	);
}

function EmailPreferences({
	enabled,
	disabled,
}: {
	enabled: boolean;
	disabled: boolean;
}) {
	const update = useUpdateEmailPreferences();
	return (
		<Card className="shadow-none">
			<CardHeader>
				<CardTitle>Notificaciones</CardTitle>
			</CardHeader>
			<CardContent>
				<div className="flex items-center justify-between gap-4">
					<label
						htmlFor="maintenance-emails"
						className="cursor-pointer text-sm font-medium"
					>
						Recibir por correo los avisos de mantenimiento
					</label>

					<button
						id="maintenance-emails"
						type="button"
						role="switch"
						aria-checked={enabled}
						disabled={disabled || update.isPending}
						className={cn(
							"inline-flex h-7 w-12 shrink-0 items-center rounded-full border p-0.5 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
							enabled ? "border-seal bg-seal" : "border-input bg-muted",
						)}
						onClick={() =>
							update.mutate(!enabled, {
								onSuccess: () => {
									toast.success(
										enabled
											? "Correos de mantenimiento pausados"
											: "Correos de mantenimiento activados",
									);
								},
								onError: (error) => toast.error(errorMessage(error)),
							})
						}
					>
						<span
							aria-hidden
							className={cn(
								"size-5.5 rounded-full bg-background shadow-sm transition-transform",
								enabled && "translate-x-5",
							)}
						/>
					</button>
				</div>
			</CardContent>
		</Card>
	);
}
