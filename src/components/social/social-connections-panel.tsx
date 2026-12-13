"use client";

import { useState, useTransition } from "react";
import {
  BookOpen,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  ExternalLink,
  Link2,
  Save,
} from "lucide-react";
import type { SocialConnection } from "@/db/schema";
import { saveSocialConnectionAction } from "@/app/actions/social";

const PLATFORMS: Array<{
  id: "instagram" | "tiktok" | "youtube" | "x";
  label: string;
  subtitle: string;
}> = [
  { id: "instagram", label: "Instagram", subtitle: "Reels / Feed" },
  { id: "tiktok", label: "TikTok", subtitle: "Vídeos 9:16" },
  { id: "youtube", label: "YouTube", subtitle: "Shorts / Vídeos" },
  { id: "x", label: "X / Twitter", subtitle: "Posts / Threads" },
];

const AUTOMATION_DOCS = [
  {
    id: "make",
    name: "Make (Integromat) — Custom Webhooks",
    url: "https://www.make.com/en/help/tools/webhooks",
    summary: "Crie um cenário com gatilho Custom Webhook e conecte ao módulo Instagram, TikTok ou YouTube.",
  },
  {
    id: "n8n",
    name: "n8n — Webhook Trigger Node",
    url: "https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.webhook/",
    summary: "Adicione um nó Webhook (POST) no seu workflow n8n para receber o vídeo e publicar nas redes.",
  },
  {
    id: "zapier",
    name: "Zapier — Catch Hook (Webhooks by Zapier)",
    url: "https://help.zapier.com/hc/en-us/articles/8496288690317-Trigger-Zaps-from-webhooks",
    summary: "Use Webhooks by Zapier → Catch Hook como gatilho para disparar sua automação social.",
  },
] as const;

const SAMPLE_PAYLOAD = `{
  "event": "social.publish",
  "postId": "uuid-do-post",
  "projectId": "uuid-do-projeto",
  "platform": "instagram",
  "format": "reel",
  "title": "GP da Austrália: Análise de Estratégia",
  "caption": "Resumo completo da corrida e telemetria...",
  "hashtags": ["#F1", "#Formula1", "#TS1"],
  "fullCaption": "Resumo completo...\\n\\n#F1 #Formula1 #TS1",
  "mediaUrl": "https://pub-...r2.dev/videos/ts1-video.mp4",
  "subtitlesSrt": "1\\n00:00:00,000 --> 00:00:04,500\\n...",
  "accountLabel": "@ts1fantasy",
  "externalAccountId": "",
  "sentAt": "2026-12-13T12:00:00.000Z"
}`;

export function SocialConnectionsPanel({
  projectId,
  connections,
}: {
  projectId: string;
  connections: SocialConnection[];
}) {
  const [platform, setPlatform] = useState<"instagram" | "tiktok" | "youtube" | "x">("instagram");
  const current = connections.find((c) => c.platform === platform);
  const [accountLabel, setAccountLabel] = useState(current?.accountLabel ?? "");
  const [webhookUrl, setWebhookUrl] = useState(current?.webhookUrl ?? "");
  const [webhookSecret, setWebhookSecret] = useState(current?.webhookSecret ?? "");
  const [isActive, setIsActive] = useState(current?.isActive ?? true);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [copiedPayload, setCopiedPayload] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleSelectPlatform(next: "instagram" | "tiktok" | "youtube" | "x") {
    setPlatform(next);
    const found = connections.find((c) => c.platform === next);
    setAccountLabel(found?.accountLabel ?? "");
    setWebhookUrl(found?.webhookUrl ?? "");
    setWebhookSecret(found?.webhookSecret ?? "");
    setIsActive(found?.isActive ?? true);
    setFeedback(null);
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await saveSocialConnectionAction({
        projectId,
        platform,
        accountLabel,
        webhookUrl,
        webhookSecret,
        isActive,
      });
      if (!res.ok) setFeedback({ ok: false, text: res.error });
      else
        setFeedback({
          ok: true,
          text: `Conexão de ${platform.toUpperCase()} salva com sucesso!`,
        });
    });
  }

  function handleCopyPayload() {
    void navigator.clipboard.writeText(SAMPLE_PAYLOAD);
    setCopiedPayload(true);
    setTimeout(() => setCopiedPayload(false), 1800);
  }

  const activeCount = connections.filter((c) => c.isActive && Boolean(c.webhookUrl)).length;

  return (
    <div className="space-y-6">
      {/* Cards de Seleção de Rede */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
            <Link2 className="h-4 w-4 text-teal-400" />
            Conexões de Publicação Automática (Make / n8n / Zapier)
          </h2>
          <span className="text-xs text-zinc-400">
            {activeCount}/4 redes conectadas
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {PLATFORMS.map((p) => {
            const conn = connections.find((c) => c.platform === p.id);
            const connected = Boolean(conn?.isActive && conn?.webhookUrl);
            const selected = platform === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => handleSelectPlatform(p.id)}
                className={`border p-3.5 text-left transition-colors cursor-pointer ${
                  selected
                    ? "border-teal-500 bg-teal-950/20"
                    : "border-zinc-800 bg-zinc-900/50 hover:border-zinc-700"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-zinc-100">{p.label}</span>
                  {connected ? (
                    <span className="inline-flex items-center gap-1 border border-emerald-500/30 bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                      <CheckCircle2 className="h-3 w-3" />
                      Conectada
                    </span>
                  ) : (
                    <span className="border border-zinc-700 bg-zinc-950 px-1.5 py-0.5 text-[10px] text-zinc-400">
                      Não configurada
                    </span>
                  )}
                </div>
                <p className="text-xs text-zinc-400 mt-1">
                  {conn?.accountLabel ? `${conn.accountLabel} · ` : ""}
                  {p.subtitle}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Formulário da Rede Selecionada */}
      <form
        onSubmit={handleSave}
        className="border border-zinc-800 bg-zinc-900/50 p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-zinc-100">
            Configurar Webhook para{" "}
            <span className="text-teal-300 uppercase">{platform}</span>
          </h3>
          <span className="text-[11px] text-zinc-400">
            Agendamentos disparam automaticamente via cron a cada 30 min.
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-zinc-400 mb-1">
              Identificação da Conta (opcional)
            </label>
            <input
              type="text"
              placeholder="@conta (ex: @ts1fantasy)"
              value={accountLabel}
              onChange={(e) => setAccountLabel(e.target.value)}
              className="w-full border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">
              Segredo HMAC SHA-256 (opcional, enviado em x-manager-signature)
            </label>
            <input
              type="text"
              placeholder="Segredo para validar assinatura no Make/n8n"
              value={webhookSecret}
              onChange={(e) => setWebhookSecret(e.target.value)}
              className="w-full border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs text-zinc-400 mb-1">
            URL do Webhook (Make / n8n / Zapier)
          </label>
          <input
            type="url"
            placeholder="https://hook.us1.make.com/... ou https://seu-n8n.com/webhook/..."
            value={webhookUrl}
            onChange={(e) => setWebhookUrl(e.target.value)}
            className="w-full border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="accent-teal-400"
            />
            Conexão ativa para publicação automática
          </label>

          <button
            type="submit"
            disabled={isPending}
            className="bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-500 disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            {isPending ? "Salvando..." : "Salvar Conexão"}
          </button>
        </div>

        {feedback && (
          <p className={`text-xs ${feedback.ok ? "text-teal-300" : "text-red-400"}`}>
            {feedback.text}
          </p>
        )}
      </form>

      {/* Passo a Passo & Documentação Oficial */}
      <section className="border border-zinc-800 bg-zinc-900/40 p-5 space-y-4">
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-indigo-400" />
            Passo a Passo &amp; Documentação Oficial (Make, n8n e Zapier)
          </h3>
          <p className="text-xs text-zinc-400">
            Consulte o guia oficial da ferramenta que preferir para criar seu gatilho Webhook e conectar às suas redes sociais:
          </p>
        </div>

        <ol className="grid grid-cols-1 md:grid-cols-3 gap-2 text-xs text-zinc-300">
          <li className="border border-zinc-800 bg-zinc-950/70 p-3">
            <span className="text-[10px] font-semibold uppercase text-teal-400 block mb-1">
              Passo 1
            </span>
            Crie um cenário/workflow usando um gatilho <strong>Webhook (POST)</strong> e copie a URL gerada.
          </li>
          <li className="border border-zinc-800 bg-zinc-950/70 p-3">
            <span className="text-[10px] font-semibold uppercase text-teal-400 block mb-1">
              Passo 2
            </span>
            Cole a URL do Webhook acima para a rede desejada (Instagram, TikTok, YouTube ou X) e salve.
          </li>
          <li className="border border-zinc-800 bg-zinc-950/70 p-3">
            <span className="text-[10px] font-semibold uppercase text-teal-400 block mb-1">
              Passo 3
            </span>
            Clique em <strong>Enviar Rede</strong> na fila ou agende um horário (o cron dispara automaticamente).
          </li>
        </ol>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {AUTOMATION_DOCS.map((doc) => (
            <a
              key={doc.id}
              href={doc.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group border border-zinc-800 bg-zinc-950 p-3.5 hover:border-teal-500/50 transition-colors flex flex-col justify-between gap-2"
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-zinc-100 group-hover:text-teal-300">
                    {doc.name}
                  </span>
                  <ExternalLink className="h-3.5 w-3.5 text-zinc-400 group-hover:text-teal-300 shrink-0" />
                </div>
                <p className="text-[11px] text-zinc-400">{doc.summary}</p>
              </div>
              <span className="text-[11px] font-medium text-teal-400">
                Abrir documentação oficial →
              </span>
            </a>
          ))}
        </div>

        <details className="border border-zinc-800 bg-zinc-950/80 p-3">
          <summary className="flex items-center justify-between cursor-pointer text-xs font-medium text-zinc-300">
            <span className="flex items-center gap-2">
              <Code2 className="h-3.5 w-3.5 text-amber-400" />
              Ver exemplo de JSON enviado ao Webhook (Payload POST)
            </span>
            <span className="text-[11px] text-zinc-500">
              Inclui título, legenda completa, hashtags, mediaUrl (.mp4 R2) e legendas SRT
            </span>
          </summary>
          <div className="mt-3 space-y-2">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleCopyPayload}
                className="border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-[11px] text-zinc-200 hover:bg-zinc-800 inline-flex items-center gap-1 cursor-pointer"
              >
                {copiedPayload ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-400" />
                    JSON copiado
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    Copiar exemplo JSON
                  </>
                )}
              </button>
            </div>
            <pre className="overflow-x-auto border border-zinc-800 bg-black/70 p-3 text-[11px] font-mono text-zinc-300">
              {SAMPLE_PAYLOAD}
            </pre>
          </div>
        </details>
      </section>
    </div>
  );
}
