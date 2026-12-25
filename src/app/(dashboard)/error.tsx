"use client";

import { AlertTriangle, RefreshCw } from "lucide-react";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const msg = (error?.message || "").toLowerCase();
  const isStaleDeploy =
    msg.includes("server action") ||
    msg.includes("unrecognizedactionerror") ||
    msg.includes("was not found on the server");

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center p-6">
      <div className="max-w-lg w-full border border-amber-500/40 bg-zinc-900/70 p-6 space-y-4">
        <div className="flex items-center gap-3 text-amber-400">
          <AlertTriangle className="h-6 w-6 shrink-0" />
          <h1 className="text-base font-semibold text-zinc-100">
            {isStaleDeploy
              ? "Nova versão do painel publicada"
              : "Falha ao conectar no servidor / banco de dados"}
          </h1>
        </div>
        <p className="text-xs text-zinc-300 leading-relaxed">
          {isStaleDeploy
            ? "O painel recebeu uma atualização enquanto esta aba estava aberta. Recarregue a página para sincronizar com a versão mais recente."
            : "O painel não conseguiu carregar os dados do banco PostgreSQL. Isso normalmente ocorre quando a cota mensal do provedor de banco (ex.: Neon / Supabase) foi atingida ou o serviço está temporariamente indisponível."}
        </p>
        {!isStaleDeploy && (
          <div className="border border-zinc-800 bg-zinc-950 p-3 text-[11px] text-zinc-400 space-y-1">
            <div>
              Verifique o endpoint{" "}
              <a
                href="/api/v1/health"
                target="_blank"
                rel="noopener noreferrer"
                className="text-amber-300 underline"
              >
                /api/v1/health
              </a>{" "}
              para conferir o status da conexão.
            </div>
            {error?.digest && (
              <div className="text-zinc-500">Código do erro: {error.digest}</div>
            )}
          </div>
        )}
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => (isStaleDeploy ? window.location.reload() : reset())}
            className="inline-flex items-center gap-1.5 bg-amber-400 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-300 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {isStaleDeploy ? "Atualizar página" : "Tentar novamente"}
          </button>
        </div>
      </div>
    </div>
  );
}
