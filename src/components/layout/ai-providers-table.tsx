import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Cpu,
  Flame,
  KeyRound,
  PauseCircle,
} from "lucide-react";
import {
  formatTokenCount,
  type AiProviderHealthStatus,
  type AiProviderStatusRow,
} from "@/lib/ai-metrics";

interface AiProvidersTableProps {
  providers: AiProviderStatusRow[];
  compact?: boolean;
}

const STATUS_BADGE_MAP: Record<
  AiProviderHealthStatus,
  { label: string; className: string; icon: "active" | "rate_limited" | "degraded" | "standby" | "unconfigured" }
> = {
  active: {
    label: "Ativo",
    className: "border-emerald-500/40 bg-emerald-950/50 text-emerald-300",
    icon: "active",
  },
  rate_limited: {
    label: "Rate Limit (429)",
    className: "border-red-500/40 bg-red-950/50 text-red-300",
    icon: "rate_limited",
  },
  degraded: {
    label: "Degradado",
    className: "border-amber-500/40 bg-amber-950/50 text-amber-300",
    icon: "degraded",
  },
  standby: {
    label: "Standby",
    className: "border-zinc-700 bg-zinc-900 text-zinc-300",
    icon: "standby",
  },
  unconfigured: {
    label: "Sem Chave",
    className: "border-zinc-800 bg-zinc-950 text-zinc-500",
    icon: "unconfigured",
  },
};

function StatusIcon({ type }: { type: AiProviderHealthStatus }) {
  switch (type) {
    case "active":
      return <CheckCircle2 className="h-3 w-3" />;
    case "rate_limited":
      return <Flame className="h-3 w-3" />;
    case "degraded":
      return <AlertTriangle className="h-3 w-3" />;
    case "standby":
      return <PauseCircle className="h-3 w-3" />;
    case "unconfigured":
      return <KeyRound className="h-3 w-3" />;
  }
}

export function AiProvidersTable({ providers, compact = false }: AiProvidersTableProps) {
  const configuredCount = providers.filter((p) => p.configured).length;
  const activeCount = providers.filter((p) => p.status === "active").length;
  const issueCount = providers.filter(
    (p) => p.status === "rate_limited" || p.status === "degraded"
  ).length;

  return (
    <div className="border border-zinc-800 bg-zinc-900/30">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 bg-zinc-900/70 px-4 py-3">
        <div className="flex items-center gap-2">
          <Cpu className="h-4 w-4 text-indigo-400" />
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-200">
            Provedores &amp; Modelos de IA (Últimos 7 dias)
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-zinc-400">
          <span>
            Configurados: <strong className="text-zinc-200">{configuredCount}/{providers.length}</strong>
          </span>
          <span>
            Em uso: <strong className="text-emerald-300">{activeCount}</strong>
          </span>
          {issueCount > 0 && (
            <span className="text-amber-300">
              Alertas: <strong>{issueCount}</strong>
            </span>
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-zinc-800 bg-zinc-950/60 text-[10px] uppercase tracking-wider text-zinc-400">
            <tr>
              <th className="px-4 py-2.5">Provedor / Função</th>
              <th className="px-4 py-2.5">Estado</th>
              <th className="px-4 py-2.5">Modelos</th>
              <th className="px-4 py-2.5 text-right">Chamadas (7d)</th>
              <th className="px-4 py-2.5 text-right">Tokens / TTS</th>
              {!compact && <th className="px-4 py-2.5 text-right">Latência</th>}
              <th className="px-4 py-2.5 text-right">Erros / 429 / Fallback</th>
              {!compact && <th className="px-4 py-2.5 text-right">Último Uso</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/80">
            {providers.map((row) => {
              const badge = STATUS_BADGE_MAP[row.status];
              return (
                <tr key={row.provider} className="hover:bg-zinc-900/60 transition-colors">
                  <td className="px-4 py-3">
                    <div className="font-semibold text-zinc-100">{row.label}</div>
                    <div className="text-[11px] text-zinc-400">{row.role}</div>
                    <div className="text-[10px] text-zinc-500 mt-0.5">
                      Env: <code className="text-zinc-400">{row.envVarHint}</code>
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1.5 border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${badge.className}`}
                    >
                      <StatusIcon type={row.status} />
                      {badge.label}
                    </span>
                    {row.lastHttpStatus !== null && (
                      <div className="text-[10px] text-zinc-500 mt-1">
                        HTTP {row.lastHttpStatus}
                        {row.lastErrorCode ? ` · ${row.lastErrorCode}` : ""}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1 max-w-[240px]">
                      {row.models.slice(0, 3).map((model) => (
                        <span
                          key={model}
                          className="border border-zinc-800 bg-zinc-950 px-1.5 py-0.5 font-mono text-[10px] text-zinc-300"
                        >
                          {model}
                        </span>
                      ))}
                      {row.models.length > 3 && (
                        <span className="text-[10px] text-zinc-500">
                          +{row.models.length - 3}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-zinc-200 font-medium">
                    {row.calls}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    <div className="text-zinc-100 font-medium">
                      {formatTokenCount(row.totalTokens)} tok
                    </div>
                    {row.ttsChars > 0 && (
                      <div className="text-[10px] text-sky-400">
                        {formatTokenCount(row.ttsChars)} chars TTS
                      </div>
                    )}
                  </td>
                  {!compact && (
                    <td className="px-4 py-3 text-right tabular-nums text-zinc-300">
                      {row.avgLatencyMs > 0 ? `${row.avgLatencyMs} ms` : "—"}
                    </td>
                  )}
                  <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap">
                    <span className={row.errorCount > 0 ? "text-amber-300 font-semibold" : "text-zinc-500"}>
                      {row.errorCount} err
                    </span>
                    {" · "}
                    <span className={row.rateLimitCount > 0 ? "text-red-400 font-semibold" : "text-zinc-500"}>
                      {row.rateLimitCount} 429
                    </span>
                    {" · "}
                    <span className={row.fallbackCount > 0 ? "text-indigo-300" : "text-zinc-500"}>
                      {row.fallbackCount} fb
                    </span>
                  </td>
                  {!compact && (
                    <td className="px-4 py-3 text-right text-zinc-400 whitespace-nowrap">
                      {row.lastUsedAt ? (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3 text-zinc-500" />
                          {new Date(row.lastUsedAt).toLocaleString("pt-BR")}
                        </span>
                      ) : (
                        <span className="text-zinc-600">Sem uso recente</span>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
