"use client";

import { useState, useTransition } from "react";
import { Ban, Check, Copy, KeyRound, Plus } from "lucide-react";
import type { ApiKey, Project } from "@/db/schema";
import { createApiKeyAction, revokeApiKeyAction } from "@/app/actions/admin";

interface ApiKeyRow extends ApiKey {
  projectName: string;
}

export function ApiKeysManager({
  projectsList,
  initialKeys,
}: {
  projectsList: Project[];
  initialKeys: ApiKeyRow[];
}) {
  const [isPending, startTransition] = useTransition();
  const [projectId, setProjectId] = useState(projectsList[0]?.id ?? "");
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
        projectId,
        name,
        scopes: ["read", "write"],
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setNewRawKey(res.rawKey);
      setName("");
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
    <div className="space-y-8">
      <form
        onSubmit={handleCreate}
        className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6 space-y-4"
      >
        <h2 className="text-base font-semibold flex items-center gap-2">
          <Plus className="h-4 w-4 text-emerald-400" />
          Gerar Nova API Key
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Projeto</label>
            <select
              required
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm"
            >
              {projectsList.length === 0 && <option value="">Cadastre um projeto primeiro</option>}
              {projectsList.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.slug})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-zinc-400 mb-1">Nome da Chave</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Produção Vercel"
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm"
            />
          </div>
        </div>

        {error && (
          <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={isPending || projectsList.length === 0}
          className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500 disabled:opacity-50 cursor-pointer"
        >
          {isPending ? "Gerando..." : "Gerar API Key"}
        </button>
      </form>

      {newRawKey && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-5 space-y-2">
          <p className="text-sm font-semibold text-emerald-300">
            API Key gerada com sucesso — copie agora!
          </p>
          <p className="text-xs text-zinc-300">
            Por segurança, esta chave não será exibida novamente. Armazene-a nas variáveis de
            ambiente do projeto cliente e envie no header{" "}
            <code className="rounded bg-zinc-900 px-1.5 py-0.5">x-api-key</code>.
          </p>
          <div className="flex items-center gap-2 pt-1">
            <code className="flex-1 rounded-lg bg-zinc-950 border border-zinc-800 px-3 py-2 text-xs font-mono text-emerald-200 break-all">
              {newRawKey}
            </code>
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 rounded-lg bg-zinc-800 px-3 py-2 text-xs font-medium text-zinc-100 hover:bg-zinc-700 cursor-pointer"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
              {copied ? "Copiado" : "Copiar"}
            </button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        <h2 className="text-base font-semibold flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-zinc-400" />
          Chaves Cadastradas ({initialKeys.length})
        </h2>

        {initialKeys.length === 0 ? (
          <p className="text-sm text-zinc-400">Nenhuma API Key gerada ainda.</p>
        ) : (
          <div className="space-y-2">
            {initialKeys.map((key) => {
              const revoked = Boolean(key.revokedAt);
              return (
                <div
                  key={key.id}
                  className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-zinc-100">{key.name}</span>
                      <span className="text-xs text-indigo-300 bg-indigo-500/15 px-2 py-0.5 rounded">
                        {key.projectName}
                      </span>
                      {revoked && (
                        <span className="text-xs text-red-300 bg-red-500/15 px-2 py-0.5 rounded">
                          Revogada
                        </span>
                      )}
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
                      onClick={() => handleRevoke(key.id)}
                      disabled={isPending}
                      className="flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-300 hover:bg-red-500/20 cursor-pointer"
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
