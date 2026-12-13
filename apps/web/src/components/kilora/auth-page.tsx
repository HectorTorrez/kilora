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
	safeRedirect,
	useCreateWorkshop,
	useForgotPassword,
	useLogin,
	useRegister,
	useResendVerification,
	useResetPassword,
	useVerifyEmail,
} from "@/lib/auth";
import { applyFormError } from "@/lib/form-errors";
import {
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

type DemoAccount = components["schemas"]["DemoInfo"]["accounts"][number];
type VerifyStatus = "idle" | "pending" | "success" | "error";

function resolvePageDetails(
	mode: Mode,
	workshopIntent: boolean,
): [string, string, string] {
	if (workshopIntent && mode === "registro") {
		return [
			"Crear cuenta",
			"Empezá con tu taller",
			"Creá tu cuenta para organizar clientes, órdenes y cotizaciones. Después configurarás tu taller.",
		];
	}
	if (workshopIntent && mode === "login") {
		return [
			"Acceso a Kilora",
			"Ingresá a tu taller",
			"Consultá tus órdenes, clientes y cotizaciones, o configurá tu primer taller.",
		];
	}
	return details[mode];
}

function createAuthSchema(mode: Mode) {
	return schema.superRefine((v, ctx) => {
		const need = (key: keyof Values, message: string) => {
			if (!v[key].trim())
				ctx.addIssue({ code: "custom", path: [key], message });
		};
		const check = (key: keyof Values, rule: z.ZodType<string>) => {
			const result = rule.safeParse(v[key]);
			if (!result.success) {
				for (const issue of result.error.issues) {
					ctx.addIssue({
						code: "custom",
						path: [key],
						message: issue.message,
					});
				}
			}
		};
		if (mode === "registro") check("full_name", personName);
		if (
			["login", "registro", "olvide", "reenviar"].includes(mode) &&
			!emailField.safeParse(v.email).success
		) {
			ctx.addIssue({
				code: "custom",
				path: ["email"],
				message: "Ingresá un correo válido",
			});
		}
		if (mode === "login") need("password", "Ingresá tu contraseña");
		if (["registro", "restablecer"].includes(mode) && v.password.length < 8) {
			ctx.addIssue({
				code: "custom",
				path: ["password"],
				message: "Usá al menos 8 caracteres",
			});
		}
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
	});
}

function demoRoleLabel(role: string): string {
	if (role === "taller") return "Taller";
	if (role === "propietario") return "Propietario";
	return "Otro taller";
}

function AuthBrandPanel({ workshopIntent }: { workshopIntent: boolean }) {
	return (
		<section className="hidden flex-col justify-between bg-foreground p-8 text-background lg:flex lg:p-14">
			<Link to="/" className="font-display text-xl font-bold tracking-[0.2em]">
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
	);
}

function VerifyEmailStatus({
	status,
	error,
	safeTarget,
	onEnterApp,
}: {
	status: VerifyStatus;
	error: string;
	safeTarget?: string;
	onEnterApp: () => void;
}) {
	return (
		<output className="mt-8 block rounded-xl border bg-card px-6 py-8 text-center">
			{status === "pending" && (
				<>
					<div className="mx-auto flex size-12 items-center justify-center rounded-full bg-seal-soft text-seal">
						<Loader2 className="size-6 animate-spin" aria-hidden />
					</div>
					<p className="mt-4 font-display text-xl font-bold">
						Verificando tu correo…
					</p>
					<p className="mt-2 text-sm leading-relaxed text-ink-3">
						En un momento activamos tu cuenta y te llevamos directo a Kilora.
					</p>
				</>
			)}
			{status === "success" && (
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
					<Button type="button" className="mt-6 w-full" onClick={onEnterApp}>
						Entrar ahora
					</Button>
				</>
			)}
			{status === "error" && (
				<>
					<div className="mx-auto flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
						<AlertCircle className="size-6" aria-hidden />
					</div>
					<p className="mt-4 font-display text-xl font-bold">
						No pudimos verificar este enlace
					</p>
					<p className="mt-2 text-sm leading-relaxed text-ink-3">
						{error || "El enlace venció o ya fue usado."} Los enlaces vencen en
						24 horas y solo se pueden usar una vez.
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
	);
}

function RegistrationConfirmation({
	registeredEmail,
	resendPending,
	resendCooldown,
	resendFeedback,
	safeTarget,
	onResend,
	onUseAnotherEmail,
}: {
	registeredEmail: string;
	resendPending: boolean;
	resendCooldown: number;
	resendFeedback: string;
	safeTarget?: string;
	onResend: () => void;
	onUseAnotherEmail: () => void;
}) {
	return (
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
					Mientras no confirmés tu dirección no podrás iniciar sesión. Cuando
					tocás el botón en el correo, tu cuenta se activa y entrás
					automáticamente sin volver a escribir tu contraseña.
				</p>
			</div>
			<p className="mt-4 text-center text-xs leading-relaxed text-ink-3">
				¿No ves el correo? Revisá la carpeta de spam o promociones. El enlace
				vence en 24 horas.
			</p>
			<div className="mt-5 grid gap-2.5">
				<Button
					type="button"
					variant="outline"
					className="w-full tabular-nums"
					loading={resendPending}
					disabled={resendPending || resendCooldown > 0}
					onClick={onResend}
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
					onClick={onUseAnotherEmail}
				>
					Usar otro correo
				</button>
			</div>
		</output>
	);
}

function AuthSuccessCard({
	title,
	body,
	icon: SuccessIcon,
	safeTarget,
}: {
	title: string;
	body: string;
	icon: LucideIcon;
	safeTarget?: string;
}) {
	return (
		<output className="mt-8 block rounded-xl border bg-card px-6 py-8 text-center">
			<div className="mx-auto flex size-12 items-center justify-center rounded-full bg-ok-soft text-ok">
				<SuccessIcon className="size-6" />
			</div>
			<p className="mt-4 font-display text-xl font-bold">{title}</p>
			<p className="mt-2 text-sm leading-relaxed text-ink-3">{body}</p>
			<Button asChild className="mt-6 w-full">
				<Link to="/login" search={{ redirect: safeTarget }}>
					Ir a iniciar sesión
				</Link>
			</Button>
		</output>
	);
}

function AuthFormFields({ mode, token }: { mode: Mode; token: string }) {
	const needsEmail = ["login", "registro", "olvide", "reenviar"].includes(mode);
	const needsPassword = ["login", "registro", "restablecer"].includes(mode);
	return (
		<>
			{(mode === "registro" || mode === "onboarding") && <RequiredLegend />}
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
			{needsEmail && (
				<TextField
					name="email"
					label="Correo electrónico"
					type="email"
					autoComplete="email"
					autoFocus={mode !== "registro"}
					required
				/>
			)}
			{needsPassword && (
				<PasswordField
					name="password"
					label="Contraseña"
					autoComplete={mode === "login" ? "current-password" : "new-password"}
					autoFocus={mode === "restablecer"}
					required
				/>
			)}
			{mode === "onboarding" && (
				<>
					<TextField name="name" label="Nombre del taller" autoFocus required />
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
					<Link to="/olvide" className="text-sm font-semibold text-seal">
						¿Olvidaste tu contraseña?
					</Link>
				</div>
			)}
			{mode === "restablecer" && !token && (
				<Alert variant="destructive" className="text-sm text-destructive">
					<AlertDescription>
						El enlace no contiene un token. Solicitá uno nuevo.
					</AlertDescription>
				</Alert>
			)}
		</>
	);
}

function InlineResendCard({
	email,
	pending,
	cooldown,
	feedback,
	onResend,
}: {
	email: string;
	pending: boolean;
	cooldown: number;
	feedback: string;
	onResend: () => void;
}) {
	return (
		<div className="rounded-lg border bg-card px-4 py-3 text-sm">
			<p className="text-xs leading-relaxed text-ink-2">
				¿No encontrás el correo de verificación? Te podemos enviar un nuevo
				enlace a{" "}
				<span className="font-medium text-foreground wrap-anywhere">
					{email}
				</span>
				.
			</p>
			<Button
				type="button"
				variant="outline"
				size="sm"
				className="mt-2.5 w-full tabular-nums"
				loading={pending}
				disabled={pending || cooldown > 0}
				onClick={onResend}
			>
				<RefreshCw className="size-3.5" aria-hidden />
				{cooldown > 0
					? `Podés reenviar en ${cooldown}s`
					: "Reenviar correo de verificación"}
			</Button>
			{feedback && (
				<p className="mt-2 text-xs font-medium text-ok wrap-anywhere">
					{feedback}
				</p>
			)}
		</div>
	);
}

function DemoAccountsMenu({
	accounts,
	pending,
	onSelectAccount,
}: {
	accounts: DemoAccount[];
	pending: boolean;
	onSelectAccount: (account: DemoAccount) => void;
}) {
	if (accounts.length === 0) return null;
	return (
		<div className="mt-5">
			<DropdownMenu>
				<DropdownMenuTrigger asChild>
					<Button
						type="button"
						variant="outline"
						className="w-full justify-between"
						loading={pending}
						disabled={pending}
					>
						{pending ? "Ingresando…" : "Probar con una cuenta demo"}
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
							disabled={pending}
							onSelect={() => onSelectAccount(account)}
						>
							<div className="min-w-0">
								<p className="font-semibold">{demoRoleLabel(account.role)}</p>
								<p className="mt-0.5 text-xs leading-relaxed text-ink-3">
									{account.description}
								</p>
							</div>
						</DropdownMenuItem>
					))}
				</DropdownMenuContent>
			</DropdownMenu>
		</div>
	);
}

function AuthFooterLinks({
	mode,
	done,
	showResendHelp,
	canInlineResendOnLogin,
	currentEmail,
	safeTarget,
	onShowResendHelp,
}: {
	mode: Mode;
	done: boolean;
	showResendHelp: boolean;
	canInlineResendOnLogin: boolean;
	currentEmail: string;
	safeTarget?: string;
	onShowResendHelp: () => void;
}) {
	if (done || mode === "verificar") return null;
	const isLoginOrRegister = mode === "login" || mode === "registro";
	return (
		<>
			{showResendHelp && !canInlineResendOnLogin && isLoginOrRegister && (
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
			{!showResendHelp && isLoginOrRegister && (
				<p className="mt-5 text-center text-xs text-ink-3">
					<button
						type="button"
						className="underline-offset-2 hover:text-foreground hover:underline"
						onClick={onShowResendHelp}
					>
						¿Problemas para verificar tu correo?
					</button>
				</p>
			)}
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
		</>
	);
}

function useResendCooldown(
	cooldown: number,
	setCooldown: React.Dispatch<React.SetStateAction<number>>,
) {
	useEffect(() => {
		if (cooldown <= 0) return;
		const timer = window.setInterval(() => {
			setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
		}, 1000);
		return () => window.clearInterval(timer);
	}, [cooldown, setCooldown]);
}

function useAutoVerifyEmail(
	mode: Mode,
	token: string,
	verifyMutateAsync: (body: { token: string }) => Promise<unknown>,
	enterApp: () => Promise<void>,
) {
	const [status, setStatus] = useState<VerifyStatus>(
		mode === "verificar" && token ? "pending" : "idle",
	);
	const [error, setError] = useState("");

	useEffect(() => {
		if (mode !== "verificar" || !token) return;
		let cancelled = false;
		setStatus("pending");
		setError("");
		runVerifyOnce(token, async () => {
			await verifyMutateAsync({ token });
		})
			.then(async () => {
				if (cancelled) return;
				setStatus("success");
				toast.success("¡Correo verificado! Bienvenido a Kilora");
				await enterApp();
			})
			.catch((err) => {
				if (cancelled) return;
				setStatus("error");
				setError(errorMessage(err));
			});
		return () => {
			cancelled = true;
		};
	}, [mode, token, verifyMutateAsync, enterApp]);

	return { verifyStatus: status, verifyError: error };
}

function useStoredAuthRedirect(urlRedirect: string | undefined) {
	const [storedRedirect, setStoredRedirect] = useState<string | undefined>(
		undefined,
	);
	useEffect(() => {
		if (urlRedirect) {
			storeRedirect(urlRedirect);
			return;
		}
		setStoredRedirect(readStoredRedirect());
	}, [urlRedirect]);
	return urlRedirect ?? storedRedirect;
}

function AuthBody({
	mode,
	token,
	verifyStatus,
	verifyError,
	safeTarget,
	registrationDone,
	registeredEmail,
	resendPending,
	resendCooldown,
	resendFeedback,
	done,
	success,
	form,
	submit,
	mutationPending,
	canInlineResendOnLogin,
	currentEmail,
	accounts,
	loginPending,
	onEnterApp,
	onResend,
	onUseAnotherEmail,
	onSelectDemoAccount,
}: {
	mode: Mode;
	token: string;
	verifyStatus: VerifyStatus;
	verifyError: string;
	safeTarget?: string;
	registrationDone: boolean;
	registeredEmail: string;
	resendPending: boolean;
	resendCooldown: number;
	resendFeedback: string;
	done: boolean;
	success: { title: string; body: string; icon: LucideIcon } | null;
	form: ReturnType<typeof useForm<Values>>;
	submit: React.FormEventHandler<HTMLFormElement>;
	mutationPending: boolean;
	canInlineResendOnLogin: boolean;
	currentEmail: string;
	accounts: DemoAccount[];
	loginPending: boolean;
	onEnterApp: () => void;
	onResend: (email: string) => void;
	onUseAnotherEmail: () => void;
	onSelectDemoAccount: (account: DemoAccount) => void;
}) {
	if (mode === "verificar") {
		return (
			<VerifyEmailStatus
				status={verifyStatus}
				error={verifyError}
				safeTarget={safeTarget}
				onEnterApp={onEnterApp}
			/>
		);
	}
	if (registrationDone) {
		return (
			<RegistrationConfirmation
				registeredEmail={registeredEmail}
				resendPending={resendPending}
				resendCooldown={resendCooldown}
				resendFeedback={resendFeedback}
				safeTarget={safeTarget}
				onResend={() => onResend(registeredEmail)}
				onUseAnotherEmail={onUseAnotherEmail}
			/>
		);
	}
	if (done && success) {
		return (
			<AuthSuccessCard
				title={success.title}
				body={success.body}
				icon={success.icon}
				safeTarget={safeTarget}
			/>
		);
	}
	return (
		<Form {...form}>
			<form onSubmit={submit} className="mt-8 grid gap-5" noValidate>
				<AuthFormFields mode={mode} token={token} />
				<SubmitButton
					pending={mutationPending}
					pendingLabel={pendingLabel[mode]}
					className="w-full"
					disabled={mode === "restablecer" && !token}
				>
					{submitLabel[mode]}
				</SubmitButton>
				<RootError />
				{canInlineResendOnLogin && (
					<InlineResendCard
						email={currentEmail}
						pending={resendPending}
						cooldown={resendCooldown}
						feedback={resendFeedback}
						onResend={() => onResend(currentEmail)}
					/>
				)}
			</form>
			<DemoAccountsMenu
				accounts={accounts}
				pending={loginPending}
				onSelectAccount={onSelectDemoAccount}
			/>
		</Form>
	);
}

type AuthMutations = {
	login: ReturnType<typeof useLogin>;
	register: ReturnType<typeof useRegister>;
	workshop: ReturnType<typeof useCreateWorkshop>;
	forgot: ReturnType<typeof useForgotPassword>;
	reset: ReturnType<typeof useResetPassword>;
	resend: ReturnType<typeof useResendVerification>;
};

async function runAuthMutation(params: {
	mode: Mode;
	values: Values;
	token: string;
	safeTarget?: string;
	mutations: AuthMutations;
	enterApp: () => Promise<void>;
	onRegistered: (email: string) => void;
	onWorkshopCreated: () => Promise<void>;
}) {
	const { mode, values: v, token, safeTarget, mutations } = params;
	if (mode === "login") {
		await mutations.login.mutateAsync({ email: v.email, password: v.password });
		await params.enterApp();
		return;
	}
	if (mode === "registro") {
		if (safeTarget) storeRedirect(safeTarget);
		await mutations.register.mutateAsync({
			full_name: v.full_name,
			email: v.email,
			password: v.password,
		});
		params.onRegistered(v.email.trim());
		return;
	}
	if (mode === "onboarding") {
		await mutations.workshop.mutateAsync({
			name: v.name,
			branch_name: v.branch_name,
			nit: v.nit.trim() || null,
		});
		clearStoredRedirect();
		await params.onWorkshopCreated();
		return;
	}
	if (mode === "olvide") await mutations.forgot.mutateAsync({ email: v.email });
	else if (mode === "restablecer")
		await mutations.reset.mutateAsync({ token, password: v.password });
	else if (mode === "reenviar")
		await mutations.resend.mutateAsync({ email: v.email });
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
	const safeTarget = useStoredAuthRedirect(safeRedirect(redirectTo));
	const [showResendHelp, setShowResendHelp] = useState(false);
	const [registeredEmail, setRegisteredEmail] = useState("");
	const [resendCooldown, setResendCooldown] = useState(0);
	const [resendFeedback, setResendFeedback] = useState("");
	useResendCooldown(resendCooldown, setResendCooldown);

	const workshopIntent =
		mode === "onboarding" ||
		safeTarget === "/onboarding" ||
		safeTarget === "/taller";
	const pageDetails = resolvePageDetails(mode, workshopIntent);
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
		resolver: zodResolver(createAuthSchema(mode)),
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
		const fallback = me?.memberships.length ? "/taller" : "/mis-vehiculos";
		const resolved =
			target === "/onboarding" && me?.memberships.length ? "/taller" : target;
		await navigate({ href: resolved || fallback });
	}, [navigate, qc, redirectTo]);

	const { verifyStatus, verifyError } = useAutoVerifyEmail(
		mode,
		token,
		verify.mutateAsync,
		enterApp,
	);

	async function handleInlineResend(email: string) {
		const clean = email.trim();
		if (!emailField.safeParse(clean).success || resendCooldown > 0) return;
		setResendFeedback("");
		try {
			await resend.mutateAsync({ email: clean });
			setResendCooldown(RESEND_COOLDOWN_SECONDS);
			setResendFeedback(`Te enviamos un nuevo enlace a ${clean}.`);
			toast.success("Enlace de verificación reenviado");
		} catch (error) {
			toast.error(errorMessage(error));
		}
	}

	const submit = form.handleSubmit(async (values) => {
		form.clearErrors("root");
		setResendFeedback("");
		try {
			await runAuthMutation({
				mode,
				values,
				token,
				safeTarget,
				mutations: { login, register, workshop, forgot, reset, resend },
				enterApp,
				onRegistered: (email) => {
					setRegisteredEmail(email);
					setResendCooldown(RESEND_COOLDOWN_SECONDS);
					form.resetField("password");
				},
				onWorkshopCreated: () => navigate({ to: "/taller" }),
			});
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

	const handleSelectDemoAccount = async (account: DemoAccount) => {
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
	};

	const registrationDone = mode === "registro" && register.isSuccess;
	const done =
		registrationDone ||
		(mutation.isSuccess &&
			["olvide", "restablecer", "reenviar"].includes(mode));
	const currentEmail = form.watch("email").trim();
	const canInlineResendOnLogin =
		mode === "login" &&
		showResendHelp &&
		emailField.safeParse(currentEmail).success;

	return (
		<main className="grid min-h-dvh lg:grid-cols-2">
			<AuthBrandPanel workshopIntent={workshopIntent} />
			<section className="flex flex-col bg-background px-6 py-8 lg:px-8 lg:py-12">
				<header className="mb-8 lg:hidden">
					<Link
						to="/"
						className="font-display text-xl font-bold tracking-[0.2em]"
					>
						KILORA
					</Link>
				</header>
				<div className="mx-auto flex w-full max-w-md flex-1 flex-col lg:pt-[12vh]">
					<p className="font-mono text-xs uppercase tracking-widest text-ink-3">
						{pageDetails[0]}
					</p>
					<h1 className="mt-4 font-display text-3xl font-bold tracking-tight">
						{pageDetails[1]}
					</h1>
					<p className="mt-3 text-sm leading-relaxed text-ink-3">
						{pageDetails[2]}
					</p>
					<AuthBody
						mode={mode}
						token={token}
						verifyStatus={verifyStatus}
						verifyError={verifyError}
						safeTarget={safeTarget}
						registrationDone={registrationDone}
						registeredEmail={registeredEmail}
						resendPending={resend.isPending}
						resendCooldown={resendCooldown}
						resendFeedback={resendFeedback}
						done={done}
						success={successContent(mode)}
						form={form}
						submit={submit}
						mutationPending={mutation.isPending}
						canInlineResendOnLogin={canInlineResendOnLogin}
						currentEmail={currentEmail}
						accounts={accounts}
						loginPending={login.isPending}
						onEnterApp={() => void enterApp()}
						onResend={(email) => void handleInlineResend(email)}
						onUseAnotherEmail={() => {
							register.reset();
							setRegisteredEmail("");
							setResendCooldown(0);
							setResendFeedback("");
						}}
						onSelectDemoAccount={(account) =>
							void handleSelectDemoAccount(account)
						}
					/>
					<AuthFooterLinks
						mode={mode}
						done={done}
						showResendHelp={showResendHelp}
						canInlineResendOnLogin={canInlineResendOnLogin}
						currentEmail={currentEmail}
						safeTarget={safeTarget}
						onShowResendHelp={() => setShowResendHelp(true)}
					/>
				</div>
			</section>
		</main>
	);
}
