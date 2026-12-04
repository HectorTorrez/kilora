import { zodResolver } from "@hookform/resolvers/zod";
import type { components } from "@kilora/contracts";
import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import {
	AlertCircle,
	ChevronDown,
	CircleCheck,
	Loader2,
	type LucideIcon,
	Mail,
	RefreshCw,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Form } from "@/components/ui/form";
import { ApiError, errorMessage } from "@/lib/api";
import {
	meQuery,
	useCreateWorkshop,
	useForgotPassword,
	useLogin,
	useRegister,
	useResendVerification,
	useResetPassword,
	useVerifyEmail,
} from "@/lib/auth";
import {
	applyFormError,
	NitField,
	PasswordField,
	RequiredLegend,
	RootError,
	SubmitButton,
	TextField,
} from "./form-fields";

import {
	emailField,
	optionalNit,
	personName,
	requiredText,
	workshopName,
} from "./form-schemas";

const schema = z.object({
	full_name: z.string().trim(),
	email: z.string().trim(),
	password: z.string(),
	name: z.string().trim(),
	nit: z.string().trim(),
	branch_name: z.string().trim(),
});
type Values = z.infer<typeof schema>;
type Mode =
	| "login"
	| "registro"
	| "onboarding"
	| "olvide"
	| "restablecer"
	| "verificar"
	| "reenviar";
const details: Record<Mode, [string, string, string]> = {
	reenviar: [
		"Verificación de correo",
		"Solicitá un nuevo enlace",
		"Ingresá tu correo y te enviaremos un enlace para activar tu cuenta y entrar automáticamente.",
	],
	login: [
		"Acceso a Kilora",
		"Ingresá a Kilora",
		"Tu historial y el trabajo de tu taller, en un solo lugar.",
	],
	registro: [
		"Crear cuenta",
		"Empezá con Kilora",
		"Guardá los servicios de tu carro, aunque tu taller no use Kilora.",
	],
	onboarding: [
		"Tu espacio de trabajo",
		"Creá tu taller",
		"Agregá los datos de tu taller y su primera sucursal.",
	],
	olvide: [
		"Recuperar acceso",
		"¿Olvidaste tu contraseña?",
		"Te enviaremos un enlace para crear una nueva contraseña.",
	],
	restablecer: [
		"Recuperar acceso",
		"Creá una contraseña nueva",
		"Usá una contraseña de al menos 8 caracteres.",
	],
	verificar: [
		"Verificación automática",
		"Confirmando tu correo",
		"Estamos activando tu cuenta para llevarte directo a Kilora.",
	],
};
const pendingLabel: Record<Mode, string> = {
	reenviar: "Enviando…",
	login: "Ingresando…",
	registro: "Creando cuenta…",
	onboarding: "Creando taller…",
	olvide: "Enviando…",
	restablecer: "Guardando…",
	verificar: "Verificando…",
};
const submitLabel: Record<Mode, string> = {
	reenviar: "Enviar nuevo enlace",
	login: "Entrar",
	registro: "Crear cuenta",
	onboarding: "Crear taller",
	olvide: "Enviar enlace",
	restablecer: "Guardar contraseña",
	verificar: "Verificar correo",
};

export function safeRedirect(redirectTo?: string) {
	if (
		redirectTo?.startsWith("/") &&
		!redirectTo.startsWith("//") &&
		!redirectTo.startsWith("/\\")
	)
		return redirectTo;
	return undefined;
}

const AUTH_REDIRECT_KEY = "kilora-auth-redirect";
const AUTH_REDIRECT_TTL_MS = 24 * 60 * 60 * 1000;
const RESEND_COOLDOWN_SECONDS = 30;

// Deduplica la verificación automática por token (p. ej. StrictMode en desarrollo
// o recargas rápidas) para no consumir un token de un solo uso dos veces.
const verificationRequests = new Map<string, Promise<void>>();

function runVerifyOnce(token: string, run: () => Promise<void>) {
	const existing = verificationRequests.get(token);
	if (existing) return existing;
	const promise = run().catch((error) => {
		verificationRequests.delete(token);
		throw error;
	});
	verificationRequests.set(token, promise);
	return promise;
}

function readStoredRedirect(): string | undefined {
	if (typeof window === "undefined") return undefined;
	try {
		const raw = localStorage.getItem(AUTH_REDIRECT_KEY);
		if (raw) {
			const parsed = JSON.parse(raw) as {
				target?: unknown;
				expiresAt?: unknown;
			};
			if (
				typeof parsed.target === "string" &&
				typeof parsed.expiresAt === "number" &&
				parsed.expiresAt > Date.now()
			) {
				return safeRedirect(parsed.target);
			}
			localStorage.removeItem(AUTH_REDIRECT_KEY);
		}
	} catch {}
	try {
		return safeRedirect(sessionStorage.getItem(AUTH_REDIRECT_KEY) ?? undefined);
	} catch {
		return undefined;
	}
}

function storeRedirect(target?: string) {
	if (typeof window === "undefined") return;
	const safe = safeRedirect(target);
	if (!safe) return;
	try {
		localStorage.setItem(
			AUTH_REDIRECT_KEY,
			JSON.stringify({
				target: safe,
				expiresAt: Date.now() + AUTH_REDIRECT_TTL_MS,
			}),
		);
	} catch {}
	try {
		sessionStorage.setItem(AUTH_REDIRECT_KEY, safe);
	} catch {}
}

function clearStoredRedirect() {
	if (typeof window === "undefined") return;
	try {
		localStorage.removeItem(AUTH_REDIRECT_KEY);
	} catch {}
	try {
		sessionStorage.removeItem(AUTH_REDIRECT_KEY);
	} catch {}
}

function isUnverifiedEmailError(error: unknown): boolean {
	if (error instanceof ApiError && error.status === 403) return true;
	return /verific/i.test(errorMessage(error));
}

function successContent(mode: Mode): {
	title: string;
	body: string;
	icon: LucideIcon;
} | null {
	if (mode === "reenviar")
		return {
			title: "Revisá tu correo",
			body: "Si la cuenta está pendiente de verificación, te enviamos un nuevo enlace. Al hacer clic entrarás automáticamente. Revisá también la carpeta de spam.",
			icon: Mail,
		};
	if (mode === "olvide")
		return {
			title: "Revisá tu correo",
			body: "Si el correo está registrado, recibirás un enlace de recuperación.",
			icon: Mail,
		};
	if (mode === "restablecer")
		return {
			title: "Contraseña actualizada",
			body: "Tu contraseña fue actualizada. Ingresá de nuevo con tu contraseña nueva.",
			icon: CircleCheck,
		};
	return null;
}

export function AuthPage({
	mode,
	token = "",
	initialEmail,
	redirectTo,
	demo,
}: {
	mode: Mode;
	token?: string;
	initialEmail?: string;
	redirectTo?: string;
	demo?: components["schemas"]["DemoInfo"];
}) {
	const urlRedirect = safeRedirect(redirectTo);
	const [storedRedirect, setStoredRedirect] = useState<string | undefined>(
		undefined,
	);
	const [showResendHelp, setShowResendHelp] = useState(false);
	const [registeredEmail, setRegisteredEmail] = useState("");
	const [resendCooldown, setResendCooldown] = useState(0);
	const [resendFeedback, setResendFeedback] = useState("");
	const [verifyStatus, setVerifyStatus] = useState<
		"idle" | "pending" | "success" | "error"
	>(mode === "verificar" && token ? "pending" : "idle");
	const [verifyError, setVerifyError] = useState("");

	useEffect(() => {
		if (urlRedirect) {
			storeRedirect(urlRedirect);
			setStoredRedirect(urlRedirect);
		} else {
			setStoredRedirect(readStoredRedirect());
		}
	}, [urlRedirect]);

	useEffect(() => {
		if (resendCooldown <= 0) return;
		const timer = window.setInterval(() => {
			setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
		}, 1000);
		return () => window.clearInterval(timer);
	}, [resendCooldown]);

	const safeTarget = urlRedirect ?? storedRedirect;
	const workshopIntent =
		mode === "onboarding" ||
		safeTarget === "/onboarding" ||
		safeTarget === "/taller";
	const pageDetails =
		workshopIntent && mode === "registro"
			? [
					"Crear cuenta",
					"Empezá con tu taller",
					"Creá tu cuenta para organizar clientes, órdenes y cotizaciones. Después configurarás tu taller.",
				]
			: workshopIntent && mode === "login"
				? [
						"Acceso a Kilora",
						"Ingresá a tu taller",
						"Consultá tus órdenes, clientes y cotizaciones, o configurá tu primer taller.",
					]
				: details[mode];
	const accounts = mode === "login" && demo?.enabled ? demo.accounts : [];
	const navigate = useNavigate();
	const qc = useQueryClient();
	const login = useLogin();
	const register = useRegister();
	const workshop = useCreateWorkshop();
	const forgot = useForgotPassword();
	const reset = useResetPassword();
	const verify = useVerifyEmail();
	const resend = useResendVerification();
	const mutation = {
		login,
		registro: register,
		onboarding: workshop,
		olvide: forgot,
		restablecer: reset,
		verificar: verify,
		reenviar: resend,
	}[mode];
	const form = useForm<Values>({
		mode: "onChange",
		resolver: zodResolver(
			schema.superRefine((v, ctx) => {
				const need = (key: keyof Values, message: string) => {
					if (!v[key].trim())
						ctx.addIssue({ code: "custom", path: [key], message });
				};
				const check = (key: keyof Values, rule: z.ZodType<string>) => {
					const result = rule.safeParse(v[key]);
					if (!result.success)
						for (const issue of result.error.issues)
							ctx.addIssue({
								code: "custom",
								path: [key],
								message: issue.message,
							});
				};
				if (mode === "registro") check("full_name", personName);
				if (
					["login", "registro", "olvide", "reenviar"].includes(mode) &&
					!emailField.safeParse(v.email).success
				)
					ctx.addIssue({
						code: "custom",
						path: ["email"],
						message: "Ingresá un correo válido",
					});
				if (mode === "login") need("password", "Ingresá tu contraseña");
				if (["registro", "restablecer"].includes(mode) && v.password.length < 8)
					ctx.addIssue({
						code: "custom",
						path: ["password"],
						message: "Usá al menos 8 caracteres",
					});
				if (mode === "onboarding") {
					check("name", workshopName);
					check("nit", optionalNit);
					check(
						"branch_name",
						requiredText("Ingresá el nombre de la sucursal").max(
							100,
							"Usá como máximo 100 caracteres",
						),
					);
				}
			}),
		),
		defaultValues: {
			full_name: "",
			email: initialEmail ?? "",
			password: "",
			name: "",
			nit: "",
			branch_name: "",
		},
	});
	const enterApp = useCallback(async () => {
		const me = await qc.fetchQuery(meQuery());
		const target = safeRedirect(redirectTo) ?? readStoredRedirect();
		clearStoredRedirect();
		await navigate({
			href:
				(target === "/onboarding" && me?.memberships.length
					? "/taller"
					: target) || (me?.memberships.length ? "/taller" : "/mis-vehiculos"),
		});
	}, [navigate, qc, redirectTo]);

	const verifyMutateAsync = verify.mutateAsync;
	useEffect(() => {
		if (mode !== "verificar" || !token) return;
		let cancelled = false;
		setVerifyStatus("pending");
		setVerifyError("");
		runVerifyOnce(token, () => verifyMutateAsync({ token }))
			.then(async () => {
				if (cancelled) return;
				setVerifyStatus("success");
				toast.success("¡Correo verificado! Bienvenido a Kilora");
				await enterApp();
			})
			.catch((error) => {
				if (cancelled) return;
				setVerifyStatus("error");
				setVerifyError(errorMessage(error));
			});
		return () => {
			cancelled = true;
		};
	}, [mode, token, verifyMutateAsync, enterApp]);

	async function handleInlineResend(email: string) {
		const clean = email.trim();
		if (!emailField.safeParse(clean).success || resendCooldown > 0) return;
		setResendFeedback("");
		try {
			await resend.mutateAsync({ email: clean });
			setResendCooldown(RESEND_COOLDOWN_SECONDS);
			const msg = `Te enviamos un nuevo enlace a ${clean}.`;
			setResendFeedback(msg);
			toast.success("Enlace de verificación reenviado");
		} catch (error) {
			toast.error(errorMessage(error));
		}
	}

	const submit = form.handleSubmit(async (v) => {
		form.clearErrors("root");
		setResendFeedback("");
		try {
			if (mode === "login") {
				await login.mutateAsync({ email: v.email, password: v.password });
				await enterApp();
			}
			if (mode === "registro") {
				if (safeTarget) storeRedirect(safeTarget);
				await register.mutateAsync({
					full_name: v.full_name,
					email: v.email,
					password: v.password,
				});
				setRegisteredEmail(v.email.trim());
				setResendCooldown(RESEND_COOLDOWN_SECONDS);
				form.resetField("password");
			}
			if (mode === "onboarding") {
				await workshop.mutateAsync({
					name: v.name,
					branch_name: v.branch_name,
					nit: v.nit.trim() || null,
				});
				clearStoredRedirect();
				await navigate({ to: "/taller" });
			}
			if (mode === "olvide") await forgot.mutateAsync({ email: v.email });
			if (mode === "restablecer")
				await reset.mutateAsync({ token, password: v.password });
			if (mode === "reenviar") await resend.mutateAsync({ email: v.email });
		} catch (error) {
			if (
				(mode === "login" || mode === "registro") &&
				isUnverifiedEmailError(error)
			) {
				setShowResendHelp(true);
			}
			applyFormError(form, error);
		}
	});
	const registrationDone = mode === "registro" && register.isSuccess;
	const done =
		registrationDone ||
		(mutation.isSuccess &&
			["olvide", "restablecer", "reenviar"].includes(mode));
	const success = successContent(mode);
	const SuccessIcon = success?.icon;
	const currentEmail = form.watch("email").trim();
	const canInlineResendOnLogin =
		mode === "login" &&
		showResendHelp &&
		emailField.safeParse(currentEmail).success;

	return (
		<main className="grid min-h-dvh lg:grid-cols-2">
			<section className="hidden flex-col justify-between bg-foreground p-8 text-background lg:flex lg:p-14">
				<Link
					to="/"
					className="font-display text-xl font-bold tracking-[0.2em]"
				>
					KILORA
				</Link>
				<div>
					<p className="mb-4 font-mono text-xs uppercase tracking-widest opacity-60">
						{workshopIntent
							? "Gestión de talleres automotrices"
							: "Historial digital del vehículo"}
					</p>
					<p className="max-w-lg font-display text-4xl font-bold tracking-tight md:text-5xl">
						{workshopIntent
							? "El trabajo de tu taller, en un solo lugar."
							: "El historial del vehículo, en un solo lugar."}
					</p>
					<p className="mt-6 max-w-md leading-relaxed opacity-70">
						{workshopIntent
							? "Organizá clientes, vehículos y cotizaciones por sucursal. Compartí el servicio con tu cliente y conservá privados los costos y notas de tu equipo."
							: "Agregá servicios con una foto del recibo o con tus palabras. Tu historial se queda con vos, aunque cambies de taller."}
					</p>
				</div>
				<p className="text-sm opacity-60">Kilora · El Salvador</p>
			</section>
			<section className="flex flex-col bg-background px-6 py-8 lg:justify-center lg:px-8 lg:py-12">
				<header className="mb-8 lg:hidden">
					<Link
						to="/"
						className="font-display text-xl font-bold tracking-[0.2em]"
					>
						KILORA
					</Link>
				</header>
				<div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center">
					<p className="font-mono text-xs uppercase tracking-widest text-ink-3">
						{pageDetails[0]}
					</p>
					<h1 className="mt-4 font-display text-3xl font-bold tracking-tight">
						{pageDetails[1]}
					</h1>
					<p className="mt-3 text-sm leading-relaxed text-ink-3">
						{pageDetails[2]}
					</p>

					{mode === "verificar" ? (
						<output className="mt-8 block rounded-xl border bg-card px-6 py-8 text-center">
							{verifyStatus === "pending" && (
								<>
									<div className="mx-auto flex size-12 items-center justify-center rounded-full bg-seal-soft text-seal">
										<Loader2 className="size-6 animate-spin" aria-hidden />
									</div>
									<p className="mt-4 font-display text-xl font-bold">
										Verificando tu correo…
									</p>
									<p className="mt-2 text-sm leading-relaxed text-ink-3">
										En un momento activamos tu cuenta y te llevamos directo a
										Kilora.
									</p>
								</>
							)}
							{verifyStatus === "success" && (
								<>
									<div className="mx-auto flex size-12 items-center justify-center rounded-full bg-ok-soft text-ok animate-in fade-in-0 zoom-in-90 duration-400 ease-out">
										<CircleCheck className="size-6" aria-hidden />
									</div>
									<p className="mt-4 font-display text-xl font-bold animate-in fade-in-0 slide-in-from-bottom-1 duration-300 ease-out fill-mode-both [animation-delay:60ms]">
										¡Correo verificado!
									</p>
									<p className="mt-2 text-sm leading-relaxed text-ink-3">
										Tu cuenta ya está activa. Te estamos redirigiendo…
									</p>
									<Button
										type="button"
										className="mt-6 w-full"
										onClick={() => void enterApp()}
									>
										Entrar ahora
									</Button>
								</>
							)}
							{verifyStatus === "error" && (
								<>
									<div className="mx-auto flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
										<AlertCircle className="size-6" aria-hidden />
									</div>
									<p className="mt-4 font-display text-xl font-bold">
										No pudimos verificar este enlace
									</p>
									<p className="mt-2 text-sm leading-relaxed text-ink-3">
										{verifyError || "El enlace venció o ya fue usado."} Los
										enlaces vencen en 24 horas y solo se pueden usar una vez.
									</p>
									<div className="mt-6 grid gap-2.5">
										<Button asChild className="w-full">
											<Link
												to="/verificar"
												search={{ token: "", redirect: safeTarget }}
											>
												Solicitar un nuevo enlace
											</Link>
										</Button>
										<Button asChild variant="outline" className="w-full">
											<Link to="/login" search={{ redirect: safeTarget }}>
												Ya verifiqué mi cuenta · Iniciar sesión
											</Link>
										</Button>
									</div>
								</>
							)}
						</output>
					) : registrationDone ? (
						<output className="mt-8 block rounded-xl border bg-card px-6 py-7 text-left">
							<div className="mx-auto flex size-12 items-center justify-center rounded-full bg-seal-soft text-seal">
								<Mail className="size-6" aria-hidden />
							</div>
							<p className="mt-4 text-center font-display text-xl font-bold">
								Confirmá tu correo para entrar
							</p>
							<p className="mt-2 text-center text-sm leading-relaxed text-ink-2">
								Te enviamos un enlace de activación a{" "}
								<span className="font-semibold text-foreground wrap-anywhere">
									{registeredEmail}
								</span>
								.
							</p>
							<div className="mt-5 rounded-lg border border-warn/25 bg-warn-soft/70 px-4 py-3 text-sm leading-relaxed text-foreground">
								<p className="font-semibold">
									Necesitás verificar tu correo antes de ingresar.
								</p>
								<p className="mt-1 text-xs leading-relaxed text-ink-2">
									Mientras no confirmés tu dirección no podrás iniciar sesión.
									Cuando tocás el botón en el correo, tu cuenta se activa y
									entrás automáticamente sin volver a escribir tu contraseña.
								</p>
							</div>
							<p className="mt-4 text-center text-xs leading-relaxed text-ink-3">
								¿No ves el correo? Revisá la carpeta de spam o promociones. El
								enlace vence en 24 horas.
							</p>
							<div className="mt-5 grid gap-2.5">
								<Button
									type="button"
									variant="outline"
									className="w-full tabular-nums"
									loading={resend.isPending}
									disabled={resend.isPending || resendCooldown > 0}
									onClick={() => void handleInlineResend(registeredEmail)}
								>
									<RefreshCw className="size-4" aria-hidden />
									{resendCooldown > 0
										? `Podés reenviar en ${resendCooldown}s`
										: "Reenviar correo de verificación"}
								</Button>
								{resendFeedback && (
									<p className="text-center text-xs font-medium text-ok wrap-anywhere">
										{resendFeedback}
									</p>
								)}
							</div>
							<div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-t pt-4 text-xs text-ink-3">
								<Link
									to="/login"
									search={{ redirect: safeTarget }}
									className="font-semibold text-seal hover:underline"
								>
									¿Ya lo verificaste? Iniciar sesión
								</Link>
								<button
									type="button"
									className="hover:text-foreground hover:underline"
									onClick={() => {
										register.reset();
										setRegisteredEmail("");
										setResendCooldown(0);
										setResendFeedback("");
									}}
								>
									Usar otro correo
								</button>
							</div>
						</output>
					) : done && success && SuccessIcon ? (
						<output className="mt-8 block rounded-xl border bg-card px-6 py-8 text-center">
							<div className="mx-auto flex size-12 items-center justify-center rounded-full bg-ok-soft text-ok">
								<SuccessIcon className="size-6" />
							</div>
							<p className="mt-4 font-display text-xl font-bold">
								{success.title}
							</p>
							<p className="mt-2 text-sm leading-relaxed text-ink-3">
								{success.body}
							</p>
							<Button asChild className="mt-6 w-full">
								<Link to="/login" search={{ redirect: safeTarget }}>
									Ir a iniciar sesión
								</Link>
							</Button>
						</output>
					) : (
						<Form {...form}>
							<form onSubmit={submit} className="mt-8 grid gap-5" noValidate>
								{(mode === "registro" || mode === "onboarding") && (
									<RequiredLegend />
								)}
								{mode === "registro" && (
									<TextField
										name="full_name"
										maxLength={100}
										inputPattern={/^[\p{L}\p{M} ’'.-]*$/u}
										label="Nombre completo"
										autoComplete="name"
										autoFocus
										required
									/>
								)}
								{["login", "registro", "olvide", "reenviar"].includes(mode) && (
									<TextField
										name="email"
										label="Correo electrónico"
										type="email"
										autoComplete="email"
										autoFocus={mode !== "registro"}
										required
									/>
								)}
								{["login", "registro", "restablecer"].includes(mode) && (
									<PasswordField
										name="password"
										label="Contraseña"
										autoComplete={
											mode === "login" ? "current-password" : "new-password"
										}
										autoFocus={mode === "restablecer"}
										required
									/>
								)}
								{mode === "onboarding" && (
									<>
										<TextField
											name="name"
											label="Nombre del taller"
											autoFocus
											required
										/>
										<NitField optional />
										<TextField
											name="branch_name"
											label="Nombre de la sucursal"
											required
										/>
									</>
								)}
								{mode === "login" && (
									<div className="text-right">
										<Link
											to="/olvide"
											className="text-sm font-semibold text-seal"
										>
											¿Olvidaste tu contraseña?
										</Link>
									</div>
								)}
								{mode === "restablecer" && !token && (
									<Alert
										variant="destructive"
										className="text-sm text-destructive"
									>
										<AlertDescription>
											El enlace no contiene un token. Solicitá uno nuevo.
										</AlertDescription>
									</Alert>
								)}
								<RootError />
								{canInlineResendOnLogin && (
									<div className="rounded-lg border bg-card px-4 py-3 text-sm">
										<p className="text-xs leading-relaxed text-ink-2">
											¿No encontrás el correo de verificación? Te podemos enviar
											un nuevo enlace a{" "}
											<span className="font-medium text-foreground wrap-anywhere">
												{currentEmail}
											</span>
											.
										</p>
										<Button
											type="button"
											variant="outline"
											size="sm"
											className="mt-2.5 w-full tabular-nums"
											loading={resend.isPending}
											disabled={resend.isPending || resendCooldown > 0}
											onClick={() => void handleInlineResend(currentEmail)}
										>
											<RefreshCw className="size-3.5" aria-hidden />
											{resendCooldown > 0
												? `Podés reenviar en ${resendCooldown}s`
												: "Reenviar correo de verificación"}
										</Button>
										{resendFeedback && (
											<p className="mt-2 text-xs font-medium text-ok wrap-anywhere">
												{resendFeedback}
											</p>
										)}
									</div>
								)}
								<SubmitButton
									pending={mutation.isPending}
									pendingLabel={pendingLabel[mode]}
									className="w-full"
									disabled={mode === "restablecer" && !token}
								>
									{submitLabel[mode]}
								</SubmitButton>
							</form>
							{accounts.length > 0 && (
								<div className="mt-5">
									<DropdownMenu>
										<DropdownMenuTrigger asChild>
											<Button
												type="button"
												variant="outline"
												className="w-full justify-between"
												loading={login.isPending}
												disabled={login.isPending}
											>
												{login.isPending
													? "Ingresando…"
													: "Probar con una cuenta demo"}
												<ChevronDown
													className="size-4 shrink-0 text-ink-3"
													aria-hidden="true"
												/>
											</Button>
										</DropdownMenuTrigger>
										<DropdownMenuContent
											align="start"
											className="w-(--radix-dropdown-menu-trigger-width)"
										>
											<DropdownMenuLabel className="text-xs text-ink-3">
												Elegí un perfil para entrar a la demo
											</DropdownMenuLabel>
											<DropdownMenuSeparator />
											{accounts.map((account) => (
												<DropdownMenuItem
													key={account.role}
													className="items-start px-3 py-3"
													disabled={login.isPending}
													onSelect={async () => {
														form.clearErrors("root");
														try {
															await login.mutateAsync({
																email: account.email,
																password: account.password,
															});
															await enterApp();
														} catch (error) {
															applyFormError(form, error);
														}
													}}
												>
													<div className="min-w-0">
														<p className="font-semibold">
															{account.role === "taller"
																? "Taller"
																: account.role === "propietario"
																	? "Propietario"
																	: "Otro taller"}
														</p>
														<p className="mt-0.5 text-xs leading-relaxed text-ink-3">
															{account.description}
														</p>
													</div>
												</DropdownMenuItem>
											))}
										</DropdownMenuContent>
									</DropdownMenu>
								</div>
							)}
						</Form>
					)}
					{!done &&
						mode !== "verificar" &&
						showResendHelp &&
						!canInlineResendOnLogin &&
						(mode === "login" || mode === "registro") && (
							<p className="mt-5 text-center text-sm">
								<Link
									to="/verificar"
									search={{
										token: "",
										email: currentEmail || undefined,
										redirect: safeTarget,
									}}
									className="font-semibold text-seal"
								>
									Solicitar un nuevo correo de verificación
								</Link>
							</p>
						)}
					{!done &&
						mode !== "verificar" &&
						!showResendHelp &&
						(mode === "login" || mode === "registro") && (
							<p className="mt-5 text-center text-xs text-ink-3">
								<button
									type="button"
									className="underline-offset-2 hover:text-foreground hover:underline"
									onClick={() => setShowResendHelp(true)}
								>
									¿Problemas para verificar tu correo?
								</button>
							</p>
						)}
					{!done && mode !== "verificar" && (
						<p className="mt-7 text-center text-sm text-ink-3">
							{mode === "login" ? (
								<>
									¿No tenés cuenta?{" "}
									<Link
										to="/registro"
										search={{ redirect: safeTarget }}
										className="font-semibold text-seal"
									>
										Registrate
									</Link>
								</>
							) : (
								<>
									¿Ya tenés cuenta?{" "}
									<Link
										to="/login"
										search={{ redirect: safeTarget }}
										className="font-semibold text-seal"
									>
										Ingresá
									</Link>
								</>
							)}
						</p>
					)}
				</div>
			</section>
		</main>
	);
}
