import { useQueryClient } from "@tanstack/react-query";
import { useRouterState } from "@tanstack/react-router";
import {
	ArrowUp,
	BookOpen,
	Check,
	Copy,
	Loader2,
	RotateCcw,
	Sparkles,
	Square,
	X,
} from "lucide-react";
import {
	Fragment,
	type ReactNode,
	useCallback,
	useEffect,
	useEffectEvent,
	useRef,
	useState,
} from "react";
import {
	type ServiceQuestion,
	useAssistantRequest,
} from "@/components/kilora/assistant-context";
import { Button } from "@/components/ui/button";
import {
	Sheet,
	SheetClose,
	SheetContent,
	SheetDescription,
	SheetTitle,
} from "@/components/ui/sheet";
import { api, errorMessage, unwrap } from "@/lib/api";
import {
	type AssistantEvent,
	type AssistantSource,
	streamAssistant,
} from "@/lib/assistant";
import { queryKeys } from "@/lib/query-keys";
import { useAssistantConfirmation } from "@/lib/use-assistant-confirmation";
import { cn } from "@/lib/utils";
import { DuplicateServiceDialog } from "./owner-service-feedback";

type ChatMessage = {
	id: string;
	role: "user" | "assistant";
	service?: ServiceQuestion;
	content: string;
	steps?: string[];
	sources?: AssistantSource[];
	proposal?: AssistantEvent["proposal"];
	streaming?: boolean;
	error?: boolean;
};

let fallbackMessageCounter = 0;

function createMessageId(): string {
	if (
		typeof crypto !== "undefined" &&
		typeof crypto.randomUUID === "function"
	) {
		return crypto.randomUUID();
	}
	fallbackMessageCounter += 1;
	return `msg-${Date.now()}-${fallbackMessageCounter}`;
}

const MAX_HISTORY = 20;
const MAX_LENGTH = 4000;

const suggestions: Record<
	"taller" | "propietario",
	{ title: string; prompt: string }[]
> = {
	taller: [
		{
			title: "Órdenes abiertas",
			prompt: "¿Cuántas órdenes abiertas tenemos y en qué estado están?",
		},
		{
			title: "Recomendaciones",
			prompt: "¿Qué recomendaciones están pendientes?",
		},
		{
			title: "Privacidad",
			prompt: "¿Qué ve otro taller de los servicios que hacemos?",
		},
		{
			title: "Cotizaciones",
			prompt: "¿Cómo comparto una cotización por WhatsApp?",
		},
	],
	propietario: [
		{
			title: "Último aceite",
			prompt: "¿Cuándo fue mi último cambio de aceite?",
		},
		{
			title: "Gastos",
			prompt: "¿Cuánto he gastado en mantenimiento este año?",
		},
		{
			title: "Servicio manual",
			prompt: "Quiero registrar un servicio de mi vehículo.",
		},
		{
			title: "Privacidad",
			prompt: "¿Los talleres ven lo que pagué?",
		},
	],
};

function inline(text: string): ReactNode[] {
	const counts = new Map<string, number>();
	return text.split(/(\*\*[^*]+\*\*)/g).map((part) => {
		const count = (counts.get(part) ?? 0) + 1;
		counts.set(part, count);
		const key = `${part}-${count}`;
		return part.startsWith("**") && part.endsWith("**") && part.length > 4 ? (
			<strong key={key} className="font-semibold text-foreground">
				{part.slice(2, -2)}
			</strong>
		) : (
			<Fragment key={key}>{part}</Fragment>
		);
	});
}

function RichText({ text }: { text: string }) {
	const blocks: ReactNode[] = [];
	let list: { ordered: boolean; items: string[] } | null = null;
	const flush = () => {
		if (!list) return;
		const Tag = list.ordered ? "ol" : "ul";
		const itemCounts = new Map<string, number>();
		blocks.push(
			<Tag
				key={blocks.length}
				className={cn(
					"space-y-1 pl-5 marker:text-ink-3",
					list.ordered ? "list-decimal" : "list-disc",
				)}
			>
				{list.items.map((item) => {
					const count = (itemCounts.get(item) ?? 0) + 1;
					itemCounts.set(item, count);
					return (
						<li key={`${item}-${count}`} className="pl-0.5">
							{inline(item)}
						</li>
					);
				})}
			</Tag>,
		);
		list = null;
	};
	for (const raw of text.split("\n")) {
		const line = raw.trim();
		const bullet = /^[-*•]\s+(.*)$/.exec(line);
		const numbered = /^\d+[.)]\s+(.*)$/.exec(line);
		const item = bullet ?? numbered;
		if (item) {
			const ordered = !bullet;
			if (list && list.ordered !== ordered) flush();
			list ??= { ordered, items: [] };
			list.items.push(item[1] ?? "");
			continue;
		}
		flush();
		if (line)
			blocks.push(
				<p key={blocks.length}>{inline(line.replace(/^#+\s*/, ""))}</p>,
			);
	}
	flush();
	return <div className="space-y-2.5">{blocks}</div>;
}

function AssistantAvatar({ className }: { className?: string }) {
	return (
		<span
			aria-hidden
			className={cn(
				"grid size-7 shrink-0 place-items-center rounded-full bg-seal text-primary-foreground",
				className,
			)}
		>
			<Sparkles className="size-3.5" />
		</span>
	);
}

function CopyButton({ text }: { text: string }) {
	const [copied, setCopied] = useState(false);
	return (
		<Button
			type="button"
			variant="ghost"
			size="icon-xs"
			className="text-ink-3"
			aria-label={copied ? "Copiado" : "Copiar respuesta"}
			onClick={() => {
				void navigator.clipboard?.writeText(text).then(() => {
					setCopied(true);
					setTimeout(() => setCopied(false), 1500);
				});
			}}
		>
			{copied ? <Check /> : <Copy />}
		</Button>
	);
}

function AssistantMessage({
	message,
	onRetry,
}: {
	message: ChatMessage;
	onRetry?: () => void;
}) {
	const steps = message.steps ?? [];
	const waiting = message.streaming && !message.content;
	const stepCounts = new Map<string, number>();
	const keyedSteps = steps.map((step) => {
		const count = (stepCounts.get(step) ?? 0) + 1;
		stepCounts.set(step, count);
		return { step, key: `${step}-${count}` };
	});
	const lastStepKey = keyedSteps.at(-1)?.key;
	return (
		<div className="flex gap-3">
			<AssistantAvatar className="mt-0.5" />
			<div className="min-w-0 flex-1 space-y-2">
				{keyedSteps.length > 0 && (
					<ul className="space-y-1 text-xs text-ink-3">
						{keyedSteps.map(({ step, key }) => {
							const active = waiting && key === lastStepKey;
							return (
								<li key={key} className="flex items-center gap-1.5">
									{active ? (
										<Loader2 className="size-3 animate-spin" aria-hidden />
									) : (
										<Check className="size-3 text-ok" aria-hidden />
									)}
									{step}
									{active && "…"}
								</li>
							);
						})}
					</ul>
				)}
				{waiting && steps.length === 0 && (
					<output className="flex h-6 items-center gap-1" aria-label="Pensando">
						{[0, 150, 300].map((delay) => (
							<span
								key={delay}
								className="size-1.5 animate-bounce rounded-full bg-ink-3/60"
								style={{ animationDelay: `${delay}ms` }}
							/>
						))}
					</output>
				)}
				{message.error ? (
					<div className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-destructive">
						<p>{message.content}</p>
						{onRetry && (
							<Button
								type="button"
								variant="link"
								size="sm"
								className="h-auto p-0 text-destructive"
								onClick={onRetry}
							>
								Reintentar
							</Button>
						)}
					</div>
				) : (
					message.content && (
						<div className="rounded-2xl rounded-tl-md border bg-card px-3.5 py-2.5 leading-relaxed text-ink-2">
							<RichText text={message.content} />
							{message.streaming && (
								<span
									aria-hidden
									className="ml-0.5 inline-block h-4 w-1.5 translate-y-0.5 animate-pulse rounded-sm bg-seal/70"
								/>
							)}
						</div>
					)
				)}
				{!message.streaming && !message.error && message.content && (
					<div className="flex flex-wrap items-center gap-1.5">
						{message.sources?.map((s) => (
							<span
								key={s.title}
								title={s.title}
								className="inline-flex max-w-full items-center gap-1 truncate rounded-full border bg-card px-2 py-0.5 text-[11px] text-ink-3"
							>
								<BookOpen className="size-3 shrink-0" aria-hidden />
								<span className="truncate">{s.title.split(" — ").pop()}</span>
							</span>
						))}
						<CopyButton text={message.content} />
					</div>
				)}
			</div>
		</div>
	);
}

/**
 * Adjunta al historial el borrador vigente con sus IDs verificados, para que
 * el asistente pueda modificarlo sin volver a buscar cliente ni vehículo. El
 * usuario nunca ve esta línea; el servidor vuelve a validar todo al preparar
 * y al guardar.
 */
function withProposal(content: string, proposal: ChatMessage["proposal"]) {
	const context = proposal
		? `\nBorrador verificado: ${JSON.stringify(proposal)}`
		: "";
	if (context.length > MAX_LENGTH / 2) return content.slice(0, MAX_LENGTH);
	return content.slice(0, MAX_LENGTH - context.length) + context;
}

const storageKey = (mode: string) => `kilora-assistant-${mode}`;

function loadMessages(mode: string): ChatMessage[] {
	try {
		const raw = sessionStorage.getItem(storageKey(mode));
		const parsed = raw ? (JSON.parse(raw) as Partial<ChatMessage>[]) : [];
		return Array.isArray(parsed)
			? parsed
					.filter((m): m is ChatMessage => !m.streaming && !m.error)
					.map((m) => (m.id ? m : { ...m, id: createMessageId() }))
			: [];
	} catch {
		return [];
	}
}

function useIsMobileViewport() {
	const [isMobile, setIsMobile] = useState(false);
	useEffect(() => {
		const media = window.matchMedia("(max-width: 767px)");
		const sync = () => setIsMobile(media.matches);
		sync();
		media.addEventListener("change", sync);
		return () => media.removeEventListener("change", sync);
	}, []);
	return isMobile;
}

function hasMobileStickyActionBar(
	mode: "taller" | "propietario",
	page: string,
): boolean {
	if (mode !== "taller") return false;
	return (
		page === "/taller/ordenes/nueva" ||
		page === "/taller/cotizaciones/nueva" ||
		page.endsWith("/nueva") ||
		page.endsWith("/nuevo")
	);
}

function buildRequestMessages(history: ChatMessage[]) {
	const current = [...history].reverse().find((m) => m.proposal)?.proposal;
	return history
		.filter((m) => !m.error && m.content)
		.slice(-MAX_HISTORY)
		.map(({ role, content, service, proposal }) => ({
			role,
			content: service
				? `${content}\nContexto del servicio: vehicle_id=${service.vehicleID}, record_id=${service.recordID}.`
				: withProposal(content, proposal === current ? proposal : undefined),
		}));
}

function applyStreamEvent(
	event: AssistantEvent,
	update: (fn: (m: ChatMessage) => ChatMessage) => void,
) {
	if (event.type === "status" && event.text) {
		const step = event.text;
		update((m) => ({ ...m, steps: [...(m.steps ?? []), step] }));
		return;
	}
	if (event.type === "delta" && event.text) {
		const delta = event.text;
		update((m) => ({ ...m, content: m.content + delta }));
		return;
	}
	if (event.type === "done" && event.reply) {
		const content = event.reply;
		update((m) => ({ ...m, content, proposal: event.proposal }));
		return;
	}
	if (event.type === "sources") {
		update((m) => ({ ...m, sources: event.sources }));
	}
}

async function fetchServiceExplanation(
	queryClient: ReturnType<typeof useQueryClient>,
	service: ServiceQuestion,
) {
	return queryClient.fetchQuery({
		queryKey: queryKeys.owner.explain(
			service.vehicleID,
			service.recordID,
			service.corrections,
		),
		queryFn: async () =>
			unwrap(
				await api.POST(
					"/api/v1/me/vehicles/{vehicleID}/history/{recordID}/ai/explain",
					{
						params: {
							path: {
								vehicleID: service.vehicleID,
								recordID: service.recordID,
							},
						},
					},
				),
			),
		staleTime: Number.POSITIVE_INFINITY,
		retry: false,
	});
}

function useAutoScrollToBottom(
	scrollRef: React.RefObject<HTMLDivElement | null>,
	stickRef: React.RefObject<boolean>,
	messages: ChatMessage[],
	open: boolean,
) {
	const scrollRafRef = useRef<number | null>(null);
	useEffect(() => {
		void messages;
		void open;
		if (!scrollRef.current || !stickRef.current) return;
		if (scrollRafRef.current !== null) {
			cancelAnimationFrame(scrollRafRef.current);
		}
		scrollRafRef.current = requestAnimationFrame(() => {
			scrollRafRef.current = null;
			if (scrollRef.current && stickRef.current) {
				scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
			}
		});
		return () => {
			if (scrollRafRef.current !== null) {
				cancelAnimationFrame(scrollRafRef.current);
				scrollRafRef.current = null;
			}
		};
	}, [scrollRef, stickRef, messages, open]);
}

function useAutoResizeTextarea(
	inputRef: React.RefObject<HTMLTextAreaElement | null>,
	draft: string,
	open: boolean,
) {
	useEffect(() => {
		void draft;
		void open;
		const el = inputRef.current;
		if (!el) return;
		el.style.height = "auto";
		el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
	}, [inputRef, draft, open]);
}

function useMobileSheetViewport(
	isMobile: boolean,
	scrollRef: React.RefObject<HTMLDivElement | null>,
	stickRef: React.RefObject<boolean>,
) {
	return useCallback(
		(sheet: HTMLDivElement | null) => {
			if (!sheet) return;
			const viewport = window.visualViewport;
			const clear = () => {
				sheet.style.height = "";
				sheet.style.top = "";
				sheet.style.bottom = "";
			};
			if (!viewport || !isMobile) {
				clear();
				return clear;
			}
			const resize = () => {
				const keyboardOpen = viewport.height < window.innerHeight * 0.78;
				const height = keyboardOpen
					? Math.max(260, Math.round(viewport.height - 12))
					: Math.round(viewport.height * 0.88);
				const top = Math.round(viewport.offsetTop + (viewport.height - height));
				sheet.style.height = `${height}px`;
				sheet.style.top = `${top}px`;
				sheet.style.bottom = "auto";
				if (stickRef.current && scrollRef.current) {
					scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
				}
			};
			resize();
			viewport.addEventListener("resize", resize);
			viewport.addEventListener("scroll", resize);
			return () => {
				viewport.removeEventListener("resize", resize);
				viewport.removeEventListener("scroll", resize);
				clear();
			};
		},
		[isMobile, scrollRef, stickRef],
	);
}

function FloatingAssistantTrigger({
	mode,
	hasMobileStickyBar,
	onOpen,
}: {
	mode: "taller" | "propietario";
	hasMobileStickyBar: boolean;
	onOpen: () => void;
}) {
	const positionClass =
		mode === "taller"
			? hasMobileStickyBar
				? "bottom-[calc(9rem+env(safe-area-inset-bottom,0px))] lg:bottom-6"
				: "bottom-[calc(5rem+env(safe-area-inset-bottom,0px))] lg:bottom-6"
			: "bottom-[calc(5rem+env(safe-area-inset-bottom,0px))] md:bottom-6";
	return (
		<Button
			type="button"
			onClick={onOpen}
			className={cn(
				"fixed right-4 z-40 h-11 touch-manipulation select-none gap-2 rounded-xl border border-white/15 bg-seal px-3.5 text-primary-foreground shadow-lg shadow-seal/25 transition-colors hover:bg-seal/90 print:hidden sm:right-6 sm:h-12 sm:px-4",
				positionClass,
			)}
			aria-label="Abrir asistente"
		>
			<Sparkles className="size-4" aria-hidden />
			<span className="font-medium sm:hidden">Chat</span>
			<span className="hidden font-medium sm:inline">Pregúntale a Kilora</span>
		</Button>
	);
}

function AssistantSheetHeader({
	isMobile,
	hasMessages,
	saving,
	onReset,
}: {
	isMobile: boolean;
	hasMessages: boolean;
	saving: boolean;
	onReset: () => void;
}) {
	return (
		<header
			className={cn(
				"flex shrink-0 flex-col border-b bg-card",
				isMobile
					? "pt-2 pb-3"
					: "pt-[max(0.75rem,env(safe-area-inset-top))] pb-3",
			)}
		>
			{isMobile && (
				<span
					aria-hidden
					className="mx-auto mb-2 h-1 w-10 rounded-full bg-border"
				/>
			)}
			<div className="flex items-center gap-2 px-4 sm:gap-3">
				<AssistantAvatar className="size-9" />
				<div className="min-w-0 flex-1">
					<SheetTitle className="text-base">Asistente Kilora</SheetTitle>
					<SheetDescription className="text-xs">
						Tu historial y tus dudas, en un solo lugar
					</SheetDescription>
				</div>
				{hasMessages && (
					<Button
						type="button"
						variant="ghost"
						size="icon-sm"
						className="size-11 shrink-0 touch-manipulation"
						aria-label="Nueva conversación"
						title="Nueva conversación"
						disabled={saving}
						onClick={onReset}
					>
						<RotateCcw className="size-4" />
					</Button>
				)}
				<SheetClose asChild>
					<Button
						type="button"
						variant="ghost"
						size="icon-sm"
						className="size-11 shrink-0 touch-manipulation"
						aria-label="Cerrar"
					>
						<X className="size-4" />
					</Button>
				</SheetClose>
			</div>
		</header>
	);
}

function AssistantEmptyState({
	mode,
	firstName,
	onSelectPrompt,
}: {
	mode: "taller" | "propietario";
	firstName: string;
	onSelectPrompt: (prompt: string) => void;
}) {
	return (
		<div className="flex min-h-full flex-col justify-center gap-5 pb-2">
			<div className="space-y-2 text-center">
				<AssistantAvatar className="mx-auto size-12 [&_svg]:size-5" />
				<h2 className="font-display text-xl font-semibold">
					{firstName ? `Hola, ${firstName}` : "Hola"}
				</h2>
				<p className="mx-auto max-w-xs text-ink-3">
					{mode === "taller"
						? "Pregúntame por órdenes, vehículos, cotizaciones o cómo usar Kilora."
						: "Pregúntame por el historial de tus vehículos o cómo usar Kilora."}
				</p>
			</div>
			<div className="grid grid-cols-2 gap-2">
				{suggestions[mode].map((s) => (
					<button
						key={s.prompt}
						type="button"
						onClick={() => onSelectPrompt(s.prompt)}
						className="group touch-manipulation rounded-xl border bg-card p-3 text-left transition-colors hover:border-seal/40 hover:bg-seal-soft/40 focus-visible:outline-2 focus-visible:outline-ring"
					>
						<span className="block text-xs font-medium text-seal">
							{s.title}
						</span>
						<span className="mt-0.5 block text-[13px] leading-snug text-ink-2 sm:text-sm">
							{s.prompt}
						</span>
					</button>
				))}
			</div>
		</div>
	);
}

function AssistantMessageList({
	messages,
	mode,
	busy,
	saving,
	error,
	onRetry,
	onConfirmProposal,
}: {
	messages: ChatMessage[];
	mode: "taller" | "propietario";
	busy: boolean;
	saving: boolean;
	error: string | null;
	onRetry: () => void;
	onConfirmProposal: () => void;
}) {
	const lastMessage = messages.at(-1);
	return (
		<div className="space-y-6" aria-live="polite">
			{messages.map((m) =>
				m.role === "user" ? (
					<div key={m.id} className="flex justify-end">
						<p className="max-w-[85%] rounded-2xl rounded-br-md bg-seal px-3.5 py-2 whitespace-pre-wrap text-primary-foreground">
							{m.content}
						</p>
					</div>
				) : (
					<AssistantMessage
						key={m.id}
						message={m}
						onRetry={m.id === lastMessage?.id ? onRetry : undefined}
					/>
				),
			)}
			{lastMessage?.proposal && !busy && (
				<div className="flex flex-col gap-2">
					<Button
						type="button"
						loading={saving}
						loadingLabel="Guardando…"
						onClick={onConfirmProposal}
					>
						{mode === "taller" ? "Guardar cotización" : "Guardar servicio"}
					</Button>
					{error && (
						<p role="alert" className="text-destructive text-sm">
							{error} Pedime los cambios o volvé a intentarlo.
						</p>
					)}
				</div>
			)}
		</div>
	);
}

function AssistantComposer({
	inputRef,
	draft,
	busy,
	saving,
	onDraftChange,
	onSend,
	onStop,
}: {
	inputRef: React.RefObject<HTMLTextAreaElement | null>;
	draft: string;
	busy: boolean;
	saving: boolean;
	onDraftChange: (value: string) => void;
	onSend: (text: string) => void;
	onStop: () => void;
}) {
	return (
		<form
			className="shrink-0 border-t bg-background px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
			onSubmit={(e) => {
				e.preventDefault();
				onSend(draft);
			}}
		>
			<div className="flex items-end gap-2 rounded-2xl border bg-card p-1.5 pl-3.5 shadow-xs transition-colors focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20">
				<textarea
					ref={inputRef}
					value={draft}
					onChange={(e) => onDraftChange(e.target.value)}
					onKeyDown={(e) => {
						if (
							e.key === "Enter" &&
							!e.shiftKey &&
							!e.nativeEvent.isComposing
						) {
							e.preventDefault();
							onSend(draft);
						}
					}}
					enterKeyHint="send"
					maxLength={MAX_LENGTH}
					rows={1}
					placeholder="Escribe tu pregunta…"
					aria-label="Pregunta para el asistente"
					className="max-h-40 min-h-11 min-w-0 flex-1 resize-none bg-transparent py-2.5 text-base sm:text-sm outline-none placeholder:text-ink-3"
				/>
				{busy ? (
					<Button
						type="button"
						size="icon-sm"
						variant="secondary"
						className="size-11 shrink-0 touch-manipulation rounded-xl"
						aria-label="Detener respuesta"
						onClick={onStop}
					>
						<Square className="size-3 fill-current" />
					</Button>
				) : (
					<Button
						type="submit"
						size="icon-sm"
						className="size-11 shrink-0 touch-manipulation rounded-xl bg-seal text-primary-foreground hover:bg-seal/90"
						aria-label="Enviar"
						disabled={!draft.trim() || saving}
					>
						<ArrowUp className="size-4" />
					</Button>
				)}
			</div>
			<p className="mt-1.5 text-center text-[11px] text-ink-3">
				Puede equivocarse. Verifica los datos importantes en su ficha.
			</p>
		</form>
	);
}

export function AssistantChat({
	mode,
	userName,
	userID,
	branchId,
	workshopId,
	open: controlledOpen,
	onOpenChange: controlledOnOpenChange,
	hideFloatingTrigger = false,
}: {
	mode: "taller" | "propietario";
	userName: string;
	userID: string;
	branchId?: string;
	workshopId?: string;
	open?: boolean;
	onOpenChange?: (open: boolean) => void;
	hideFloatingTrigger?: boolean;
}) {
	const scope = JSON.stringify([mode, userID, workshopId, branchId]);
	const assistant = useAssistantRequest();
	const queryClient = useQueryClient();
	const handledRequest = useRef<ServiceQuestion | null>(null);
	const isMobile = useIsMobileViewport();
	const [internalOpen, setInternalOpen] = useState(false);
	const open = controlledOpen ?? internalOpen;
	const setOpen = controlledOnOpenChange ?? setInternalOpen;
	const [messages, setMessages] = useState<ChatMessage[]>([]);
	const [draft, setDraft] = useState("");
	const page = useRouterState({ select: (s) => s.location.pathname });
	const scrollRef = useRef<HTMLDivElement>(null);
	const inputRef = useRef<HTMLTextAreaElement>(null);
	const abortRef = useRef<AbortController | null>(null);
	const stickRef = useRef(true);
	const busy = messages.some((m) => m.streaming);
	const firstName = userName.trim().split(/\s+/)[0] ?? "";
	const hasMobileStickyBar = hasMobileStickyActionBar(mode, page);

	useEffect(() => setMessages(loadMessages(scope)), [scope]);
	useEffect(() => {
		if (busy) return;
		try {
			sessionStorage.setItem(storageKey(scope), JSON.stringify(messages));
		} catch {}
	}, [messages, busy, scope]);

	useEffect(() => () => abortRef.current?.abort(), []);
	useAutoScrollToBottom(scrollRef, stickRef, messages, open);
	useAutoResizeTextarea(inputRef, draft, open);
	const fitViewport = useMobileSheetViewport(isMobile, scrollRef, stickRef);

	const updateLast = useCallback(
		(fn: (m: ChatMessage) => ChatMessage) =>
			setMessages((current) => {
				const last = current[current.length - 1];
				if (!last || last.role !== "assistant") return current;
				return [...current.slice(0, -1), fn(last)];
			}),
		[],
	);

	const { saving, duplicate, error, confirmProposal, cancelDuplicate } =
		useAssistantConfirmation(
			messages.at(-1)?.proposal,
			mode,
			workshopId,
			(message) => {
				updateLast((m) => ({
					...m,
					proposal: undefined,
					content: `${m.content}\n\n${message}`,
				}));
			},
		);

	const run = useCallback(
		async (
			history: ChatMessage[],
			options?: { openSheet?: boolean; clearDraft?: boolean },
		) => {
			abortRef.current?.abort();
			const controller = new AbortController();
			abortRef.current = controller;
			stickRef.current = true;
			if (options?.openSheet) setOpen(true);
			if (options?.clearDraft) setDraft("");
			setMessages([
				...history,
				{
					id: createMessageId(),
					role: "assistant",
					content: "",
					steps: [],
					streaming: true,
				},
			]);
			const update = (fn: (m: ChatMessage) => ChatMessage) => {
				if (abortRef.current === controller) updateLast(fn);
			};
			try {
				const service = history.at(-1)?.service;
				if (service) {
					update((m) => ({ ...m, steps: ["Leyendo el servicio"] }));
					const result = await fetchServiceExplanation(queryClient, service);
					update((m) => ({
						...m,
						content: result.explanation,
						streaming: false,
					}));
					return;
				}
				await streamAssistant(
					{
						messages: buildRequestMessages(history),
						workshop_id: workshopId || undefined,
						branch_id: branchId,
						page,
					},
					(event) => applyStreamEvent(event, update),
					controller.signal,
				);
				update((m) => ({ ...m, streaming: false }));
			} catch (err) {
				if (controller.signal.aborted) {
					update((m) => ({
						...m,
						streaming: false,
						content: m.content || "Respuesta detenida.",
					}));
				} else {
					update((m) => ({
						...m,
						streaming: false,
						error: true,
						proposal: undefined,
						content: errorMessage(err),
					}));
				}
			} finally {
				if (abortRef.current === controller) abortRef.current = null;
			}
		},
		[page, queryClient, setOpen, updateLast, workshopId, branchId],
	);

	const startServiceRequest = useEffectEvent((request: ServiceQuestion) => {
		const history = messages.filter((m) => !m.streaming && !m.error);
		void run(
			[
				...history,
				{
					id: createMessageId(),
					role: "user",
					content: `¿Qué me hicieron en el servicio «${request.summary}» del ${request.performedOn}? Explícamelo en palabras simples.`,
					service: request,
				},
			],
			{ openSheet: true, clearDraft: true },
		);
	});

	useEffect(() => {
		const request = assistant?.request;
		if (saving || !request || handledRequest.current === request) return;
		handledRequest.current = request;
		startServiceRequest(request);
	}, [assistant?.request, saving]);

	const send = (text: string) => {
		const content = text.trim().slice(0, MAX_LENGTH);
		if (!content || abortRef.current || saving) return;
		setDraft("");
		void run([...messages, { id: createMessageId(), role: "user", content }]);
	};

	const retry = () => {
		const history = messages.slice(0, -1);
		if (history[history.length - 1]?.role === "user") void run(history);
	};

	const stop = () => {
		abortRef.current?.abort();
		abortRef.current = null;
		updateLast((m) => ({
			...m,
			streaming: false,
			proposal: undefined,
			content: m.content || "Respuesta detenida.",
		}));
	};

	const reset = () => {
		abortRef.current?.abort();
		abortRef.current = null;
		setMessages([]);
		inputRef.current?.focus();
	};

	return (
		<>
			{!open && !hideFloatingTrigger && (
				<FloatingAssistantTrigger
					mode={mode}
					hasMobileStickyBar={hasMobileStickyBar}
					onOpen={() => setOpen(true)}
				/>
			)}
			<DuplicateServiceDialog
				duplicates={duplicate?.duplicates ?? null}
				pending={saving}
				onCancel={cancelDuplicate}
				onConfirm={() => void confirmProposal(true)}
			/>
			<Sheet open={open} onOpenChange={setOpen}>
				<SheetContent
					ref={fitViewport}
					side={isMobile ? "bottom" : "right"}
					showCloseButton={false}
					onOpenAutoFocus={(e) => {
						e.preventDefault();
						if (
							window.matchMedia("(hover: hover) and (pointer: fine)").matches
						) {
							inputRef.current?.focus();
						}
					}}
					className={cn(
						"flex w-full flex-col gap-0 overflow-hidden p-0 data-[state=open]:duration-300",
						isMobile
							? "h-[88dvh] max-h-[calc(100dvh-1.5rem)] rounded-t-2xl border-t shadow-2xl"
							: "h-dvh max-w-lg border-l sm:max-w-lg",
					)}
				>
					<AssistantSheetHeader
						isMobile={isMobile}
						hasMessages={messages.length > 0}
						saving={saving}
						onReset={reset}
					/>
					<div
						ref={scrollRef}
						onScroll={(e) => {
							const el = e.currentTarget;
							stickRef.current =
								el.scrollHeight - el.scrollTop - el.clientHeight < 48;
						}}
						className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 text-[15px] [overflow-wrap:anywhere] sm:text-sm"
					>
						{messages.length === 0 ? (
							<AssistantEmptyState
								mode={mode}
								firstName={firstName}
								onSelectPrompt={send}
							/>
						) : (
							<AssistantMessageList
								messages={messages}
								mode={mode}
								busy={busy}
								saving={saving}
								error={error}
								onRetry={retry}
								onConfirmProposal={() => void confirmProposal()}
							/>
						)}
					</div>
					<AssistantComposer
						inputRef={inputRef}
						draft={draft}
						busy={busy}
						saving={saving}
						onDraftChange={setDraft}
						onSend={send}
						onStop={stop}
					/>
				</SheetContent>
			</Sheet>
		</>
	);
}
