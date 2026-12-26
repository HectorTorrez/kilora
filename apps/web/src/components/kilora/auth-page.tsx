import { zodResolver } from "@hookform/resolvers/zod";
import type { components } from "@kilora/contracts";
import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { ChevronDown } from "lucide-react";
import { type ReactNode, useCallback, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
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
const titles: Record<Mode, string> = {
	reenviar: "Verificar correo",
	login: "Iniciar sesión",
	registro: "Crear cuenta",
	onboarding: "Crear taller",
	olvide: "Recuperar contraseña",
	restablecer: "Crear contraseña nueva",
	verificar: "Verificar correo",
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
	login: "Iniciar sesión",
	registro: "Crear cuenta",
	onboarding: "Crear taller",
	olvide: "Enviar enlace",
	restablecer: "Guardar contraseña",
	verificar: "Verificar correo",
};

const AUTH_REDIRECT_KEY = "kilora-auth-redirect";
const AUTH_REDIRECT_TTL_MS = 24 * 60 * 60 * 1000;
const RESEND_COOLDOWN_SECONDS = 30;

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

function successContent(mode: Mode): { title: string; body: string } | null {
	if (mode === "reenviar")
		return {
			title: "Revisa tu correo",
			body: "Si tu cuenta está pendiente de verificación, te enviamos un enlace para entrar. Revisa también la carpeta de spam.",
		};
	if (mode === "olvide")
		return {
			title: "Revisa tu correo",
			body: "Si el correo está registrado, te enviamos un enlace para crear una contraseña nueva.",
		};
	if (mode === "restablecer")
		return {
			title: "Contraseña actualizada",
			body: "Inicia sesión con tu contraseña nueva.",
		};
	return null;
}

type DemoAccount = components["schemas"]["DemoInfo"]["accounts"][number];
type VerifyStatus = "idle" | "pending" | "success" | "error";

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
				message: "Ingresa un correo válido",
			});
		}
		if (mode === "login") need("password", "Ingresa tu contraseña");
		if (["registro", "restablecer"].includes(mode) && v.password.length < 8) {
			ctx.addIssue({
				code: "custom",
				path: ["password"],
				message: "Usa al menos 8 caracteres",
			});
		}
		if (mode === "onboarding") {
			check("name", workshopName);
			check("nit", optionalNit);
			check(
				"branch_name",
				requiredText("Ingresa el nombre de la sucursal").max(
					100,
					"Usa como máximo 100 caracteres",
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
		<section className="hidden flex-col gap-16 bg-foreground p-8 text-background lg:flex lg:p-14">
			<Link to="/" className="font-display text-xl font-bold tracking-[0.2em]">
				KILORA
			</Link>
			<p className="max-w-lg font-display text-4xl leading-tight font-bold tracking-tight">
				{workshopIntent
					? "Órdenes, cotizaciones y clientes de tu taller"
					: "El historial de mantenimiento de tu vehículo"}
			</p>
		</section>
	);
}

function AuthMessage({
	title,
	body,
	children,
}: {
	title: string;
	body?: ReactNode;
	children?: ReactNode;
}) {
	return (
		<output className="block">
			<h1 className="font-display text-3xl font-bold tracking-tight">
				{title}
			</h1>
			{body && (
				<p className="mt-3 text-sm leading-relaxed text-ink-2">{body}</p>
			)}
			{children}
		</output>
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
	if (status === "success")
		return (
			<AuthMessage title="Correo verificado">
				<Button type="button" className="mt-6 w-full" onClick={onEnterApp}>
					Entrar a Kilora
				</Button>
			</AuthMessage>
		);
	if (status === "error")
		return (
			<AuthMessage
				title="No pudimos verificar este enlace"
				body={error || "El enlace venció o ya fue usado."}
			>
				<div className="mt-6 grid gap-2.5">
					<Button asChild className="w-full">
						<Link to="/verificar" search={{ token: "", redirect: safeTarget }}>
							Pedir un enlace nuevo
						</Link>
					</Button>
					<Button asChild variant="outline" className="w-full">
						<Link to="/login" search={{ redirect: safeTarget }}>
							Iniciar sesión
						</Link>
					</Button>
				</div>
			</AuthMessage>
		);
	return <AuthMessage title="Verificando tu correo…" />;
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
		<AuthMessage
			title="Confirma tu correo"
			body={
				<>
					Te enviamos un enlace a{" "}
					<span className="font-medium text-foreground wrap-anywhere">
						{registeredEmail}
					</span>
					. Ábrelo para entrar. Si no lo ves, revisa la carpeta de spam.
				</>
			}
		>
			<div className="mt-6 grid gap-2.5">
				<Button
					type="button"
					variant="outline"
					className="w-full tabular-nums"
					loading={resendPending}
					disabled={resendPending || resendCooldown > 0}
					onClick={onResend}
				>
					{resendCooldown > 0
						? `Reenviar en ${resendCooldown} s`
						: "Reenviar correo"}
				</Button>
				{resendFeedback && (
					<p className="text-sm text-ink-2 wrap-anywhere">{resendFeedback}</p>
				)}
			</div>
			<div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm">
				<Link
					to="/login"
					search={{ redirect: safeTarget }}
					className="font-semibold text-seal hover:underline"
				>
					Iniciar sesión
				</Link>
				<button
					type="button"
					className="text-ink-2 hover:text-foreground hover:underline"
					onClick={onUseAnotherEmail}
				>
					Usar otro correo
				</button>
			</div>
		</AuthMessage>
	);
}

function AuthSuccessCard({
	title,
	body,
	safeTarget,
}: {
	title: string;
	body: string;
	safeTarget?: string;
}) {
	return (
		<AuthMessage title={title} body={body}>
			<Button asChild className="mt-6 w-full">
				<Link to="/login" search={{ redirect: safeTarget }}>
					Iniciar sesión
				</Link>
			</Button>
		</AuthMessage>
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
						Este enlace está incompleto. Pide uno nuevo.
					</AlertDescription>
				</Alert>
			)}
		</>
	);
}

function InlineResendCard({
	pending,
	cooldown,
	feedback,
	onResend,
}: {
	pending: boolean;
	cooldown: number;
	feedback: string;
	onResend: () => void;
}) {
	return (
		<div>
			<Button
				type="button"
				variant="outline"
				className="w-full tabular-nums"
				loading={pending}
				disabled={pending || cooldown > 0}
				onClick={onResend}
			>
				{cooldown > 0
					? `Reenviar en ${cooldown} s`
					: "Reenviar correo de verificación"}
			</Button>
			{feedback && (
				<p className="mt-2 text-sm text-ink-2 wrap-anywhere">{feedback}</p>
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
						{pending ? "Ingresando…" : "Probar con una cuenta de demostración"}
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
						Reenviar correo de verificación
					</Link>
				</p>
			)}
			{!showResendHelp && isLoginOrRegister && (
				<p className="mt-5 text-center text-sm text-ink-3">
					<button
						type="button"
						className="underline-offset-2 hover:text-foreground hover:underline"
						onClick={onShowResendHelp}
					>
						No me llegó el correo de verificación
					</button>
				</p>
			)}
			<p className="mt-7 text-center text-sm text-ink-3">
				{mode === "login" ? (
					<>
						¿No tienes cuenta?{" "}
						<Link
							to="/registro"
							search={{ redirect: safeTarget }}
							className="font-semibold text-seal"
						>
							{" "}
							Crear cuenta{" "}
						</Link>
					</>
				) : (
					<>
						¿Ya tienes cuenta?{" "}
						<Link
							to="/login"
							search={{ redirect: safeTarget }}
							className="font-semibold text-seal"
						>
							{" "}
							Iniciar sesión{" "}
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
	success: { title: string; body: string } | null;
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
					{!done && mode !== "verificar" && (
						<h1 className="font-display text-3xl font-bold tracking-tight">
							{titles[mode]}
						</h1>
					)}
					{!done && mode === "registro" && workshopIntent && (
						<p className="mt-3 text-sm text-ink-2">
							Después agregas los datos de tu taller.
						</p>
					)}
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
