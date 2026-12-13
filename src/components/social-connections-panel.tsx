"use client";

import { useState, useTransition } from "react";
import { Link2, Save } from "lucide-react";
import type { SocialConnection } from "@/db/schema";
import { saveSocialConnectionAction } from "@/app/actions/social";

const PLATFORMS: Array<{ id: "instagram" | "tiktok" | "youtube" | "x"; label: string }> = [
  { id: "instagram", label: "Instagram (Reels / Feed)" },
  { id: "tiktok", label: "TikTok (Vídeos 9:16)" },
  { id: "youtube", label: "YouTube (Shorts / Vídeos)" },
  { id: "x", label: "X / Twitter" },
];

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
  const [feedback, setFeedback] = useState<string | null>(null);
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
      if (!res.ok) setFeedback(res.error);
      else setFeedback(`Conexão de ${platform.toUpperCase()} salva com sucesso!`);
    });
  }

  const activeCount = connections.filter((c) => c.isActive && c.webhookUrl).length;

  return (
    <details className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
      <summary className="flex items-center justify-between cursor-pointer text-sm font-semibold text-zinc-100">
        <span className="flex items-center gap-2">
          <Link2 className="h-4 w-4 text-teal-400" />
          Conexões de Publicação Automática (Make / n8n / Zapier)
        </span>
        <span className="text-xs font-normal text-zinc-400">
          {activeCount}/4 redes conectadas
        </span>
      </summary>

      <form onSubmit={handleSave} className="mt-4 space-y-3 border-t border-zinc-800 pt-4">
        <p className="text-xs text-zinc-400">
          Cole a URL do Webhook do seu cenário no <strong>Make</strong>, <strong>n8n</strong> ou{" "}
          <strong>Zapier</strong>. Quando você clicar em <strong>Publicar via Webhook</strong> ou
          quando um post <code>scheduled</code> chegar na hora marcada, o Manager envia título,
          legenda, hashtags e a URL pública do <code>.mp4</code> no Cloudflare R2.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <select
            value={platform}
            onChange={(e) =>
              handleSelectPlatform(e.target.value as "instagram" | "tiktok" | "youtube" | "x")
            }
            className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100"
          >
            {PLATFORMS.map((p) => {
              const connected = connections.some(
                (c) => c.platform === p.id && c.isActive && c.webhookUrl
              );
              return (
                <option key={p.id} value={p.id}>
                  {p.label} {connected ? "✓" : ""}
                </option>
              );
            })}
          </select>

          <input
            type="text"
            placeholder="@conta (ex: @ts1fantasy)"
            value={accountLabel}
            onChange={(e) => setAccountLabel(e.target.value)}
            className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100"
          />

          <input
            type="text"
            placeholder="Segredo HMAC opcional"
            value={webhookSecret}
            onChange={(e) => setWebhookSecret(e.target.value)}
            className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100"
          />
        </div>

        <input
          type="url"
          placeholder="https://hook.us1.make.com/..."
          value={webhookUrl}
          onChange={(e) => setWebhookUrl(e.target.value)}
          className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="rounded accent-teal-400"
            />
            Conexão ativa para publicação automática
          </label>

          <button
            type="submit"
            disabled={isPending}
            className="rounded-lg bg-teal-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-teal-500 disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            {isPending ? "Salvando..." : "Salvar Conexão"}
          </button>
        </div>

        {feedback && <p className="text-xs text-teal-300">{feedback}</p>}
      </form>
    </details>
  );
}
