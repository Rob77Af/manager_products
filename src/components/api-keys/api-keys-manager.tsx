"use client";

import { useState, useTransition } from "react";
import { Ban, Check, Copy, KeyRound, Plus, X } from "lucide-react";
import type { ApiKey, Project } from "@/db/schema";
import { createApiKeyAction, revokeApiKeyAction } from "@/app/actions/admin";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { BRAND_CONFIG } from "@/lib/brand-config";

interface ApiKeyRow extends ApiKey {
  projectName: string;
}

export function ApiKeysManager({
  project,
  initialKeys,
}: {
  project: Project;
  initialKeys: ApiKeyRow[];
}) {
  const [isPending, startTransition] = useTransition();
  const [showForm, setShowForm] = useState(initialKeys.length === 0);
  const [name, setName] = useState("");
  const [newRawKey, setNewRawKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNewRawKey(null);
    startTransition(async () => {
      const res = await createApiKeyAction({
        projectId: project.id,
        name,
        scopes: ["read", "write"],
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setNewRawKey(res.rawKey);
      setName("");
      setShowForm(false);
    });
  }

  function handleRevoke(keyId: string) {
    if (!confirm("Revogar esta API Key? O projeto deixará de conseguir autenticar com ela.")) {
      return;
    }
    startTransition(async () => {
      await revokeApiKeyAction(keyId);
    });
  }

  async function handleCopy() {
    if (!newRawKey) return;
    await navigator.clipboard.writeText(newRawKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="API Keys"
        description={`Chaves de acesso exclusivas para autenticar ${project.name} nas rotas /api/v1/* via header x-api-key.`}
        projectBadge={{ name: project.name, slug: project.slug, status: project.status }}
        actions={
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              showForm
                ? "border border-zinc-700 bg-zinc-900 text-zinc-200 hover:bg-zinc-800"
                : "bg-emerald-600 text-white hover:bg-emerald-500"
            }`}
          >
            {showForm ? (
              <>
                <X className="h-3.5 w-3.5" />
                Fechar
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" />
                Gerar API Key
              </>
            )}
          </button>
        }
      />

      {error && (
        <p className="text-sm text-red-300 bg-red-500/10 border border-red-500/30 px-4 py-2.5">
          {error}
        </p>
      )}

      {newRawKey && (
        <div className="border border-emerald-500/40 bg-emerald-500/10 p-5 space-y-2">
          <p className="text-sm font-semibold text-emerald-300">
            API Key gerada com sucesso — copie agora!
          </p>
          <p className="text-xs text-zinc-300">
            Por segurança, esta chave não será exibida novamente. Armazene-a nas variáveis de ambiente de{" "}
            <strong>{project.name}</strong> e envie no header{" "}
            <code className="bg-zinc-900 px-1.5 py-0.5">x-api-key</code>.
          </p>
          <div className="flex items-center gap-2 pt-1">
            <code className="flex-1 bg-zinc-950 border border-zinc-800 px-3 py-2 text-xs font-mono text-emerald-200 break-all">
              {newRawKey}
            </code>
            <button
              type="button"
              onClick={handleCopy}
              className="flex items-center gap-1.5 bg-zinc-800 px-3 py-2 text-xs font-medium text-zinc-100 hover:bg-zinc-700 cursor-pointer shrink-0"
            >
              {copied ? (
                <Check className="h-4 w-4 text-emerald-400" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              {copied ? "Copiado" : "Copiar"}
            </button>
          </div>
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="border border-emerald-500/30 bg-zinc-900/60 p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold flex items-center gap-2">
              <Plus className="h-4 w-4 text-emerald-400" />
              Nova Chave para {project.name}
            </h2>
            {initialKeys.length > 0 && (
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="text-xs text-zinc-400 hover:text-zinc-200 cursor-pointer"
              >
                Fechar
              </button>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nome da chave (ex: Produção Vercel, GitHub Actions)"
              className="flex-1 border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
            />
            <button
              type="submit"
              disabled={isPending}
              className="bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500 disabled:opacity-50 cursor-pointer shrink-0"
            >
              {isPending ? "Gerando..." : "Gerar API Key"}
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-zinc-400" />
          Chaves Cadastradas ({initialKeys.length})
        </h2>

        {initialKeys.length === 0 ? (
          <EmptyState
            icon={<KeyRound className="h-5 w-5" />}
            title="Nenhuma API Key gerada"
            description={`Gere uma chave acima para integrar seu aplicativo ou workflow com o ${BRAND_CONFIG.name}.`}
          />
        ) : (
          <div className="space-y-2">
            {initialKeys.map((key) => {
              const revoked = Boolean(key.revokedAt);
              return (
                <div
                  key={key.id}
                  className="border border-zinc-800 bg-zinc-900/50 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-zinc-100">{key.name}</span>
                      <StatusBadge status={revoked ? "revoked" : "active"} />
                    </div>
                    <p className="text-xs font-mono text-zinc-400">
                      {key.keyPrefix}•••••••••••••••• • Último uso:{" "}
                      {key.lastUsedAt
                        ? new Date(key.lastUsedAt).toLocaleString("pt-BR")
                        : "Nunca"}
                    </p>
                  </div>

                  {!revoked && (
                    <button
                      type="button"
                      onClick={() => handleRevoke(key.id)}
                      disabled={isPending}
                      className="flex items-center gap-1.5 border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-300 hover:bg-red-500/20 cursor-pointer"
                    >
                      <Ban className="h-3.5 w-3.5" />
                      Revogar
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
