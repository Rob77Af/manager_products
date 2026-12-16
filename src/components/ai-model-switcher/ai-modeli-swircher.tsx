"use client";

/**
 * components/ai-model-switcher/ai-modeli-swircher.tsx
 * Uso: <AiModelSwitcher endpoint="/api/chat" />
 * Ou integrado ao Blog: <AiModelSwitcher mode="blog-rewrite" blogContext={...} onApplyContent={...} />
 * Não lê variáveis de ambiente: só conversa com a rota /api/chat.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Copy,
  Loader2,
  Send,
  Sparkles,
  Square,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import {
  CATALOG,
  MAX_CHARS,
  type ChatMessage,
  type ChatRequest,
  type ProviderId,
} from "@/lib/ai/catalogs";

const STORAGE_KEY = "ai-model-switcher:selection";
const CUSTOM = "__custom__";

interface Selection {
  providerId: ProviderId;
  modelId: string; // id do modelo ou CUSTOM
  customModel: string;
}

export interface BlogRewriteContext {
  title?: string;
  deck?: string;
  contentMd?: string;
}

export interface AiModelSwitcherProps {
  endpoint?: string;
  mode?: "chat" | "blog-rewrite";
  blogContext?: BlogRewriteContext;
  onApplyContent?: (content: string) => void;
  onClose?: () => void;
}

const DEFAULT_SELECTION: Selection = {
  providerId: "nvidia",
  modelId: CATALOG.nvidia.models[0].id,
  customModel: "",
};

const BLOG_REWRITE_PRESETS = [
  {
    label: "Reescrever completa",
    prompt:
      "Reescreva a matéria completa em português mantendo todos os fatos, com abertura mais forte, ritmo fluido e intertítulos claros em Markdown.",
  },
  {
    label: "Tom jornalístico",
    prompt:
      "Reescreva o texto em tom jornalístico objetivo e editorial, removendo redundâncias e frases genéricas, mantendo o formato Markdown.",
  },
  {
    label: "Revisar clareza",
    prompt:
      "Revise gramática, coesão e clareza do conteúdo em Markdown sem alterar a estrutura principal nem inventar fatos.",
  },
  {
    label: "Versão enxuta",
    prompt:
      "Reescreva uma versão mais direta e enxuta (cerca de 40% menor) em Markdown, preservando os dados e argumentos essenciais.",
  },
] as const;

function loadSelection(): Selection {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SELECTION;
    const parsed = JSON.parse(raw) as Selection;
    return CATALOG[parsed.providerId] ? parsed : DEFAULT_SELECTION;
  } catch {
    return DEFAULT_SELECTION;
  }
}

function buildBlogSystemMessage(ctx?: BlogRewriteContext): ChatMessage {
  const title = ctx?.title?.trim() || "(sem título)";
  const deck = ctx?.deck?.trim() || "(sem subtítulo)";
  const rawBody = ctx?.contentMd?.trim() || "(conteúdo ainda vazio)";
  const maxBodyChars = Math.max(1000, MAX_CHARS - 2000);
  const body =
    rawBody.length > maxBodyChars
      ? `${rawBody.slice(0, maxBodyChars)}\n\n[conteúdo truncado por limite de tamanho]`
      : rawBody;

  return {
    role: "system",
    content: [
      "Você é um editor sênior especialista em reescrita de artigos de blog em português (PT-BR).",
      "Regras:",
      "- Retorne APENAS o conteúdo reescrito em Markdown limpo (usando ##, ###, parágrafos e listas quando fizer sentido), sem preâmbulos como 'Aqui está' ou explicações extras.",
      "- Preserve rigorosamente fatos, datas, números e nomes presentes no texto original. Nunca invente informações.",
      "- Se o conteúdo original estiver vazio, escreva um rascunho estruturado baseado no título, subtítulo e instrução do usuário.",
      "",
      `TÍTULO ATUAL: ${title}`,
      `SUBTÍTULO/DECK ATUAL: ${deck}`,
      "CONTEÚDO ATUAL (MARKDOWN):",
      body,
    ].join("\n"),
  };
}

export default function AiModelSwitcher({
  endpoint = "/api/chat",
  mode = "chat",
  blogContext,
  onApplyContent,
  onClose,
}: AiModelSwitcherProps) {
  const [selection, setSelection] = useState<Selection>(DEFAULT_SELECTION);
  const [hydrated, setHydrated] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [appliedIdx, setAppliedIdx] = useState<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const isBlogMode = mode === "blog-rewrite";
  const provider = CATALOG[selection.providerId];
  const activeModel = useMemo(
    () => (selection.modelId === CUSTOM ? selection.customModel.trim() : selection.modelId),
    [selection],
  );

  useEffect(() => {
    setSelection(loadSelection());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(selection));
    } catch {
      /* armazenamento indisponível: segue sem persistir */
    }
  }, [selection, hydrated]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const changeProvider = (providerId: ProviderId) =>
    setSelection({
      providerId,
      modelId: CATALOG[providerId].models[0]?.id ?? CUSTOM,
      customModel: "",
    });

  const sendMessage = useCallback(
    async (overrideText?: string) => {
      const text = (overrideText ?? input).trim();
      if (!text || loading) return;
      if (!activeModel) {
        setError("Informe o ID do modelo.");
        return;
      }

      const next: ChatMessage[] = [...messages, { role: "user", content: text }];
      const payloadMessages: ChatMessage[] = isBlogMode
        ? [buildBlogSystemMessage(blogContext), ...next]
        : next;

      setMessages(next);
      if (!overrideText) setInput("");
      setError(null);
      setLoading(true);

      abortRef.current = new AbortController();
      try {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: abortRef.current.signal,
          body: JSON.stringify({
            providerId: selection.providerId,
            model: activeModel,
            messages: payloadMessages,
          } satisfies ChatRequest),
        });
        const data = (await res.json()) as { content?: string; error?: string };
        if (!res.ok || !data.content) {
          throw new Error(data.error ?? "Falha na requisição.");
        }
        setMessages([...next, { role: "assistant", content: data.content }]);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setError(err instanceof Error ? err.message : "Erro desconhecido.");
        }
      } finally {
        setLoading(false);
      }
    },
    [input, loading, activeModel, messages, isBlogMode, blogContext, endpoint, selection.providerId],
  );

  async function handleCopy(content: string, idx: number) {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx((curr) => (curr === idx ? null : curr)), 2000);
    } catch {
      /* clipboard indisponível */
    }
  }

  function handleApply(content: string, idx: number) {
    if (!onApplyContent) return;
    onApplyContent(content);
    setAppliedIdx(idx);
    setTimeout(() => setAppliedIdx((curr) => (curr === idx ? null : curr)), 2500);
  }

  return (
    <section
      className={`border border-indigo-500/30 bg-zinc-950/90 text-zinc-100 flex flex-col gap-3 ${
        isBlogMode ? "p-4" : "p-5 max-w-4xl"
      }`}
      aria-label={isBlogMode ? "Assistente de reescrita do Blog com IA" : "Chat com seleção de modelo"}
    >
      {/* Cabeçalho + Seleção de Provedor / Modelo */}
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-zinc-800 pb-3">
        <div className="flex flex-wrap items-end gap-3">
          {isBlogMode && (
            <div className="w-full flex items-center justify-between gap-2 pb-1">
              <div className="flex items-center gap-2">
                <Wand2 className="h-4 w-4 text-indigo-400" />
                <span className="text-xs font-semibold uppercase tracking-wider text-indigo-200">
                  Reescrita Editorial com Modelos Gratuitos
                </span>
              </div>
              {onClose && (
                <button
                  type="button"
                  onClick={onClose}
                  className="p-1 text-zinc-400 hover:text-zinc-200 cursor-pointer"
                  title="Fechar assistente de IA"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          )}

          <label className="flex flex-col gap-1 text-[11px] font-medium uppercase tracking-wider text-zinc-400">
            Provedor
            <select
              value={selection.providerId}
              onChange={(e) => changeProvider(e.target.value as ProviderId)}
              className="border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-100 focus:border-indigo-500 outline-none cursor-pointer"
            >
              {Object.values(CATALOG).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-[11px] font-medium uppercase tracking-wider text-zinc-400">
            Modelo
            <select
              value={selection.modelId}
              onChange={(e) => setSelection({ ...selection, modelId: e.target.value })}
              className="border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-100 focus:border-indigo-500 outline-none cursor-pointer"
            >
              {provider.models.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
              <option value={CUSTOM}>Outro (digitar ID)</option>
            </select>
          </label>

          {selection.modelId === CUSTOM && (
            <label className="flex flex-col gap-1 text-[11px] font-medium uppercase tracking-wider text-zinc-400">
              ID do modelo
              <input
                type="text"
                value={selection.customModel}
                placeholder="ex.: vendor/modelo:free"
                onChange={(e) => setSelection({ ...selection, customModel: e.target.value })}
                className="border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100 placeholder-zinc-500 focus:border-indigo-500 outline-none min-w-[200px]"
              />
            </label>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            setMessages([]);
            setError(null);
          }}
          className="inline-flex items-center gap-1.5 border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-300 hover:bg-zinc-800 hover:text-zinc-100 cursor-pointer"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Limpar
        </button>
      </header>

      {/* Atalhos rápidos de reescrita no modo Blog */}
      {isBlogMode && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-zinc-500 mr-1 inline-flex items-center gap-1">
            <Sparkles className="h-3 w-3 text-indigo-400" />
            Ações rápidas:
          </span>
          {BLOG_REWRITE_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              disabled={loading}
              onClick={() => void sendMessage(preset.prompt)}
              className="border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1 text-[11px] font-medium text-indigo-200 hover:bg-indigo-500/20 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>
      )}

      {/* Histórico de mensagens */}
      <div
        className={`flex flex-col gap-2.5 overflow-y-auto border border-zinc-800 bg-zinc-900/50 p-3 ${
          isBlogMode ? "min-h-[180px] max-h-[340px]" : "min-h-[320px] max-h-[58vh]"
        }`}
        role="log"
        aria-live="polite"
      >
        {messages.length === 0 && (
          <p className="text-xs text-zinc-400 leading-relaxed">
            {isBlogMode
              ? "Escolha o provedor e modelo acima, clique em uma ação rápida ou digite como deseja reescrever esta matéria. O texto atual do editor é enviado automaticamente como contexto."
              : "Escolha o provedor e modelo acima e envie sua primeira mensagem. Você pode trocar de modelo a qualquer momento, inclusive no meio da conversa."}
          </p>
        )}

        {messages.map((m, i) => (
          <div
            key={i}
            className={`px-3 py-2.5 text-xs leading-relaxed max-w-[95%] ${
              m.role === "user"
                ? "self-end border border-indigo-500/30 bg-indigo-600/20 text-indigo-100"
                : "self-start border border-zinc-800 bg-zinc-950 text-zinc-200 w-full"
            }`}
          >
            <pre className="m-0 whitespace-pre-wrap break-words font-sans">{m.content}</pre>

            {m.role === "assistant" && (
              <div className="mt-2.5 pt-2 border-t border-zinc-800/80 flex flex-wrap items-center gap-2">
                {onApplyContent && (
                  <button
                    type="button"
                    onClick={() => handleApply(m.content, i)}
                    className="inline-flex items-center gap-1.5 border border-emerald-500/40 bg-emerald-600/20 px-2.5 py-1 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-600/30 cursor-pointer"
                  >
                    <Check className="h-3 w-3" />
                    {appliedIdx === i ? "Aplicado na matéria!" : "Aplicar na matéria"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void handleCopy(m.content, i)}
                  className="inline-flex items-center gap-1.5 border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-[11px] font-medium text-zinc-300 hover:bg-zinc-800 cursor-pointer"
                >
                  {copiedIdx === i ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-400" />
                      Copiado
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      Copiar
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="inline-flex items-center gap-2 text-xs text-indigo-300">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span>Aguardando {activeModel || "modelo"}…</span>
          </div>
        )}

        {error && (
          <p
            className="text-xs text-red-300 bg-red-500/10 border border-red-500/30 px-3 py-2"
            role="alert"
          >
            {error}
          </p>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Campo de envio (usa div em vez de form quando embutido no form do Blog) */}
      <div className="flex gap-2 items-end">
        <textarea
          value={input}
          rows={isBlogMode ? 2 : 3}
          placeholder={
            isBlogMode
              ? "Instrução de reescrita (ex.: deixe o texto mais analítico e destaque o impacto no campeonato)... Ctrl+Enter para enviar"
              : "Descreva a tarefa (Ctrl+Enter para enviar). Não cole chaves, .env nem dados sensíveis."
          }
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              void sendMessage();
            }
          }}
          className="flex-1 border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-500 focus:border-indigo-500 outline-none resize-y"
        />

        {loading ? (
          <button
            type="button"
            onClick={() => abortRef.current?.abort()}
            className="inline-flex items-center gap-1.5 border border-red-500/40 bg-red-500/15 px-3.5 py-2 text-xs font-semibold text-red-200 hover:bg-red-500/25 cursor-pointer"
          >
            <Square className="h-3.5 w-3.5" />
            Parar
          </button>
        ) : (
          <button
            type="button"
            disabled={!input.trim()}
            onClick={() => void sendMessage()}
            className="inline-flex items-center gap-1.5 bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50 cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" />
            Enviar
          </button>
        )}
      </div>
    </section>
  );
}
