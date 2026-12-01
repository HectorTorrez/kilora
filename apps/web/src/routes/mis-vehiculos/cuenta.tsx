import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { ArrowLeft, Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { FormDialog } from "@/components/kilora/form-dialog";
import {
	applyFormError,
	PasswordField,
	PhoneField,
	RootError,
	SubmitButton,
	TextField,
} from "@/components/kilora/form-fields";
import { optionalPhone, personName } from "@/components/kilora/form-schemas";
import { Badge } from "@/components/ui/badge";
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
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/mis-vehiculos/cuenta")({
	component: AccountPage,
});

const profileSchema = z.object({ full_name: personName, phone: optionalPhone });
const credentialSchema = z.object({
	current_password: z.string().min(1, "Ingresá tu contraseña actual"),
	password: z.string(),
	confirmation: z.string(),
});

function AccountPage() {
	const { data: me } = useQuery(meQuery());
	const [deleting, setDeleting] = useState(false);
	if (!me) return null;
	const demo = me.user.email.endsWith("@demo.kilora.app");
	return (
		<main className="mx-auto max-w-7xl space-y-6 px-4 py-5 pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] sm:px-6 sm:py-8 md:pb-12 lg:px-8">
			<div className="space-y-3">
				<Link
					to="/mis-vehiculos"
					className="inline-flex items-center gap-1.5 text-sm font-medium text-seal hover:underline"
				>
					<ArrowLeft className="size-4" aria-hidden />
					Mis vehículos
				</Link>
				<div>
					<h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
						Mi cuenta
					</h1>
					<p className="mt-1.5 text-sm text-ink-3">
						Administrá tus datos personales, correos, apariencia y seguridad.
					</p>
				</div>
			</div>
			{demo && (
				<p className="rounded-lg border bg-secondary p-4 text-sm">
					Las cuentas demo permiten consultar esta página, pero no modificar sus
					datos.
				</p>
			)}
			<div className="grid items-start gap-6 lg:grid-cols-2">
				<div className="space-y-6">
					<Card className="shadow-none">
						<CardHeader>
							<CardTitle>Perfil</CardTitle>
							<CardDescription>
								Tu correo verificado:{" "}
								<span className="break-all font-medium text-foreground">
									{me.user.email}
								</span>
							</CardDescription>
						</CardHeader>
						<CardContent>
							<ProfileForm key={me.user.id} user={me.user} disabled={demo} />
						</CardContent>
					</Card>
					<Card className="shadow-none">
						<CardHeader>
							<CardTitle>Cambiar contraseña</CardTitle>
							<CardDescription>
								Al cambiarla, se cerrarán todas tus sesiones. Volvé a ingresar
								con tu nueva contraseña.
							</CardDescription>
						</CardHeader>
						<CardContent>
							<CredentialsForm deleting={false} disabled={demo} />
						</CardContent>
					</Card>
				</div>

				<div className="space-y-6">
					<EmailPreferences
						enabled={me.user.maintenance_emails_enabled}
						disabled={demo}
						email={me.user.email}
					/>
					<AppearanceCard />
					<Card className="border-destructive/30 shadow-none">
						<CardHeader>
							<CardTitle>Eliminar cuenta</CardTitle>
							<CardDescription>
								Esta acción es permanente. Se eliminarán tus datos de acceso y
								perfil, y tus vehículos se desvincularán. El historial de
								servicios y sus registros se conservan.
							</CardDescription>
						</CardHeader>
						<CardContent className="grid gap-4">
							{me.memberships.length > 0 && (
								<p className="text-sm text-ink-3">
									Antes de eliminar tu cuenta, pedí a un administrador que
									retire tus membresías de los talleres. Si sos el único
									administrador, agregá otro primero.
								</p>
							)}
							<Button
								variant="destructive"
								className="w-fit"
								disabled={demo || me.memberships.length > 0}
								onClick={() => setDeleting(true)}
							>
								Eliminar mi cuenta
							</Button>
						</CardContent>
					</Card>
				</div>
			</div>
			<FormDialog
				open={deleting}
				onOpenChange={setDeleting}
				title="¿Eliminar tu cuenta permanentemente?"
				description="Perderás el acceso a tus vehículos. Esta acción no se puede deshacer. Confirmá con tu contraseña actual."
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
				<CardDescription>
					Elegí cómo querés ver Kilora en este dispositivo.
				</CardDescription>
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
	const router = useRouter();
	const form = useForm({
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
						await router.invalidate();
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
					<TextField
						name="full_name"
						label="Nombre completo"
						autoComplete="name"
						maxLength={100}
						required
					/>
					<PhoneField name="phone" label="Teléfono" optional />
					<RootError />
					<div className="flex justify-end">
						<SubmitButton
							pending={update.isPending}
							disabled={!form.formState.isDirty}
						>
							Guardar cambios
						</SubmitButton>
					</div>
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
				message: "Usá al menos 8 caracteres",
			});
		if (values.password !== values.confirmation)
			ctx.addIssue({
				code: "custom",
				path: ["confirmation"],
				message: "Las contraseñas no coinciden",
			});
	});
	const form = useForm({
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
								: "Contraseña actualizada. Iniciá sesión de nuevo.",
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
					<div className="flex flex-wrap justify-end gap-3">
						{onCancel && (
							<Button type="button" variant="outline" onClick={onCancel}>
								Cancelar
							</Button>
						)}
						<SubmitButton
							pending={mutation.isPending}
							variant={deleting ? "destructive" : "default"}
						>
							{deleting
								? "Eliminar cuenta permanentemente"
								: "Cambiar contraseña"}
						</SubmitButton>
					</div>
				</fieldset>
			</form>
		</Form>
	);
}

function EmailPreferences({
	enabled,
	disabled,
	email,
}: {
	enabled: boolean;
	disabled: boolean;
	email: string;
}) {
	const update = useUpdateEmailPreferences();
	const router = useRouter();
	return (
		<Card className="shadow-none">
			<CardHeader>
				<div className="flex flex-wrap items-center justify-between gap-2">
					<CardTitle>Correos de mantenimiento</CardTitle>
					<Badge
						variant="secondary"
						className={cn(
							enabled
								? "border-ok/25 bg-ok-soft text-ok"
								: "border-warn/30 bg-warn-soft text-warn",
						)}
					>
						{enabled ? "Permitidos" : "Pausados"}
					</Badge>
				</div>
				<CardDescription className="break-words">
					Control general para todos tus vehículos. Se envían a{" "}
					<span className="font-medium text-foreground">{email}</span>.
				</CardDescription>
			</CardHeader>
			<CardContent className="space-y-3">
				<div className="flex items-start justify-between gap-4 rounded-lg border bg-muted/40 p-3.5">
					<div className="min-w-0 space-y-1">
						<label
							htmlFor="maintenance-emails"
							className="cursor-pointer text-sm font-medium"
						>
							Recibir avisos de mantenimiento por correo
						</label>
						<p
							id="maintenance-emails-description"
							className="text-xs leading-relaxed text-ink-2"
						>
							{enabled
								? "Solo te enviaremos avisos de los vehículos donde tengas los recordatorios activados."
								: "No enviaremos correos de mantenimiento de ningún vehículo. Tus ajustes por vehículo se conservan."}
						</p>
					</div>
					<button
						id="maintenance-emails"
						type="button"
						role="switch"
						aria-checked={enabled}
						aria-describedby="maintenance-emails-description"
						disabled={disabled || update.isPending}
						className={cn(
							"inline-flex h-7 w-12 shrink-0 items-center rounded-full border p-0.5 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
							enabled ? "border-seal bg-seal" : "border-input bg-muted",
						)}
						onClick={() =>
							update.mutate(!enabled, {
								onSuccess: async () => {
									await router.invalidate();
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
				<p className="text-xs leading-relaxed text-ink-3">
					Esto no afecta los correos de seguridad como verificación de cuenta o
					cambio de contraseña.
				</p>
				{update.isPending && (
					<output className="block text-xs font-medium text-seal">
						Guardando preferencia…
					</output>
				)}
			</CardContent>
		</Card>
	);
}
