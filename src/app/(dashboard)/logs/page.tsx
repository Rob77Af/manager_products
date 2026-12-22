import { desc, eq } from "drizzle-orm";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Flame,
  Gauge,
  ScrollText,
  TrendingUp,
} from "lucide-react";
import { getDb, isDatabaseConfigured } from "@/db";
import { auditLogs, projects } from "@/db/schema";
import { getActiveProjectContext } from "@/lib/active-project";
import { formatTokenCount, getWeeklyAiSummary } from "@/lib/ai-metrics";
import { AiProvidersTable } from "@/components/layout/ai-providers-table";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { EmptyState } from "@/components/ui/empty-state";

export const dynamic = "force-dynamic";

export default async function LogsPage() {
  if (!isDatabaseConfigured()) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold tracking-tight">Logs &amp; Eventos</h1>
        <p className="text-sm text-zinc-400">
          Configure a variável DATABASE_URL no .env.local para visualizar os logs.
        </p>
      </div>
    );
  }

  const { activeProject } = await getActiveProjectContext();
  if (!activeProject) {
    return (
      <div className="text-sm text-zinc-400">
        Cadastre e selecione um projeto em <strong>Projetos</strong> para visualizar logs.
      </div>
    );
  }

  const db = getDb();
  const [logs, aiSummary] = await Promise.all([
    db
      .select({
        log: auditLogs,
        projectName: projects.name,
      })
      .from(auditLogs)
      .leftJoin(projects, eq(auditLogs.projectId, projects.id))
      .where(eq(auditLogs.projectId, activeProject.id))
      .orderBy(desc(auditLogs.createdAt))
      .limit(50),
    getWeeklyAiSummary(activeProject.id),
  ]);

  const barPercent = Math.min(100, Math.max(0, aiSummary.usedPercent));
  const maxDailyTokens = Math.max(
    1,
    aiSummary.baselineDailyAvgTokens,
    ...aiSummary.dailySeries.map((d) => d.totalTokens)
  );

  const alertStyles =
    aiSummary.alert.level === "critical"
      ? "border-red-500/40 bg-red-950/30 text-red-100"
      : aiSummary.alert.level === "warning"
        ? "border-amber-500/40 bg-amber-950/25 text-amber-100"
        : "border-emerald-500/30 bg-emerald-950/20 text-emerald-100";

  const barFillClass =
    aiSummary.alert.level === "critical"
      ? "bg-red-500"
      : aiSummary.alert.level === "warning"
        ? "bg-amber-400"
        : "bg-indigo-500";

  return (
    <div className="space-y-8">
      <PageHeader
        title="Logs, Telemetria & Consumo de IA"
        description={`Consumo semanal de tokens por feature, comparação contra a média diária recente e últimos 50 eventos de ${activeProject.name}.`}
        projectBadge={{
          name: activeProject.name,
          slug: activeProject.slug,
          status: activeProject.status,
        }}
      />

      <section id="ai-metrics" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-200 flex items-center gap-2">
              <Cpu className="h-4 w-4 text-indigo-400" />
              Métricas de IA · Janela Semanal (7 dias)
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Meta semanal interna configurada em{" "}
              <code className="text-zinc-300">AI_WEEKLY_TOKEN_BUDGET</code>:{" "}
              {formatTokenCount(aiSummary.weeklyTokenBudget)} tokens (não é o saldo oficial do provedor).
            </p>
          </div>
          <span className="text-xs text-zinc-400">
            Restam {formatTokenCount(aiSummary.remainingWeekTokens)} tokens nesta semana
          </span>
        </div>

        <div className={`border p-4 ${alertStyles}`}>
          <div className="flex items-start gap-3">
            {aiSummary.alert.level === "critical" ? (
              <Flame className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
            ) : aiSummary.alert.level === "warning" ? (
              <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
            )}
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider">
                {aiSummary.alert.title}
              </p>
              <p className="text-sm">{aiSummary.alert.message}</p>
              {aiSummary.alert.reasons.length > 1 && (
                <ul className="list-disc pl-4 text-xs opacity-85 space-y-0.5 pt-1">
                  {aiSummary.alert.reasons.slice(1).map((reason) => (
                    <li key={reason}>{reason}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="border border-zinc-800 bg-zinc-900/50 p-4 space-y-2">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Tokens na Semana</span>
              <Gauge className="h-4 w-4 text-indigo-400" />
            </div>
            <p className="text-2xl font-bold text-zinc-100">
              {formatTokenCount(aiSummary.weekTokens)}
            </p>
            <div className="h-1.5 w-full bg-zinc-800 overflow-hidden">
              <div className={`h-full ${barFillClass}`} style={{ width: `${barPercent}%` }} />
            </div>
            <p className="text-[11px] text-zinc-400">
              {aiSummary.usedPercent}% de {formatTokenCount(aiSummary.weeklyTokenBudget)} disponíveis
            </p>
          </div>

          <div className="border border-zinc-800 bg-zinc-900/50 p-4 space-y-2">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Hoje vs. Média Recente</span>
              <TrendingUp className="h-4 w-4 text-teal-400" />
            </div>
            <p className="text-2xl font-bold text-zinc-100">
              {formatTokenCount(aiSummary.todayTokens)}
            </p>
            <p className="text-[11px] text-zinc-400">
              Média ({aiSummary.activePriorDays}d anteriores):{" "}
              {aiSummary.baselineDailyAvgTokens > 0
                ? `${formatTokenCount(aiSummary.baselineDailyAvgTokens)}/dia`
                : "sem histórico prévio"}
            </p>
            <p className="text-[11px] font-medium text-zinc-300">
              {aiSummary.spikeRatio !== null
                ? `${aiSummary.spikeRatio}x em relação à média diária`
                : "Coletando base comparativa"}
            </p>
          </div>

          <div className="border border-zinc-800 bg-zinc-900/50 p-4 space-y-2">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Projeção Semanal</span>
              <Activity className="h-4 w-4 text-amber-400" />
            </div>
            <p className="text-2xl font-bold text-zinc-100">
              {formatTokenCount(aiSummary.projectedWeekTokens)}
            </p>
            <p className="text-[11px] text-zinc-400">
              {aiSummary.projectedPercent}% da cota semanal no ritmo atual
            </p>
            <p className="text-[11px] text-zinc-500">
              429 hoje: {aiSummary.rateLimitCountToday} · Fallback hoje: {aiSummary.fallbackRateToday}%
            </p>
          </div>

          <div className="border border-zinc-800 bg-zinc-900/50 p-4 space-y-2">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Chamadas &amp; Áudio TTS</span>
              <Cpu className="h-4 w-4 text-sky-400" />
            </div>
            <p className="text-2xl font-bold text-zinc-100">{aiSummary.totalWeekCalls}</p>
            <p className="text-[11px] text-zinc-400">
              execuções registradas nos últimos 7 dias
            </p>
            <p className="text-[11px] text-zinc-300">
              TTS sintetizado: {formatTokenCount(aiSummary.totalWeekTtsChars)} caracteres
            </p>
          </div>
        </div>

        <div className="border border-zinc-800 bg-zinc-900/30 p-4 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold uppercase tracking-wider text-zinc-300">
              Distribuição Diária (Últimos 7 dias · BRT)
            </span>
            {aiSummary.baselineDailyAvgTokens > 0 && (
              <span className="text-zinc-400">
                Referência média diária: {formatTokenCount(aiSummary.baselineDailyAvgTokens)} tokens
              </span>
            )}
          </div>
          <div className="grid grid-cols-7 gap-2 items-end h-24 pt-2">
            {aiSummary.dailySeries.map((point) => {
              const heightPct =
                point.totalTokens > 0
                  ? Math.max(8, Math.round((point.totalTokens / maxDailyTokens) * 100))
                  : 4;
              const isAboveAvg =
                aiSummary.baselineDailyAvgTokens > 0 &&
                point.totalTokens > aiSummary.baselineDailyAvgTokens * 1.5;

              return (
                <div key={point.date} className="flex flex-col items-center gap-1 h-full justify-end">
                  <span className="text-[10px] text-zinc-400 tabular-nums">
                    {point.totalTokens > 0 ? formatTokenCount(point.totalTokens) : "0"}
                  </span>
                  <div className="w-full flex-1 flex items-end bg-zinc-950/60 border border-zinc-800/70">
                    <div
                      className={`w-full transition-all ${
                        isAboveAvg ? "bg-amber-400" : point.totalTokens > 0 ? "bg-indigo-500" : "bg-zinc-800"
                      }`}
                      style={{ height: `${heightPct}%` }}
                      title={`${point.date}: ${formatTokenCount(point.totalTokens)} tokens (${point.calls} chamadas)`}
                    />
                  </div>
                  <span className="text-[10px] text-zinc-500">{point.date.slice(5)}</span>
                </div>
              );
            })}
          </div>
        </div>

        <AiProvidersTable providers={aiSummary.perProvider} />

        <div className="overflow-x-auto border border-zinc-800 bg-zinc-900/30">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-900/80 text-xs uppercase text-zinc-400 border-b border-zinc-800">
              <tr>
                <th className="px-4 py-3">Feature</th>
                <th className="px-4 py-3 text-right">Chamadas (7d)</th>
                <th className="px-4 py-3 text-right">Input</th>
                <th className="px-4 py-3 text-right">Output</th>
                <th className="px-4 py-3 text-right">Total Tokens</th>
                <th className="px-4 py-3 text-right">% Semana</th>
                <th className="px-4 py-3 text-right">Chars TTS</th>
                <th className="px-4 py-3 text-right">Latência Média</th>
                <th className="px-4 py-3 text-right">Fallbacks / 429</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {aiSummary.perFeature.map((row) => (
                <tr key={row.feature} className="hover:bg-zinc-900/40">
                  <td className="px-4 py-3 font-medium text-zinc-100">{row.label}</td>
                  <td className="px-4 py-3 text-right text-zinc-300 tabular-nums">{row.calls}</td>
                  <td className="px-4 py-3 text-right text-zinc-400 tabular-nums">
                    {formatTokenCount(row.inputTokens)}
                  </td>
                  <td className="px-4 py-3 text-right text-zinc-400 tabular-nums">
                    {formatTokenCount(row.outputTokens)}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-zinc-100 tabular-nums">
                    {formatTokenCount(row.totalTokens)}
                  </td>
                  <td className="px-4 py-3 text-right text-zinc-300 tabular-nums">
                    {row.sharePercent}%
                  </td>
                  <td className="px-4 py-3 text-right text-zinc-400 tabular-nums">
                    {row.ttsChars > 0 ? formatTokenCount(row.ttsChars) : "—"}
                  </td>
                  <td className="px-4 py-3 text-right text-zinc-400 tabular-nums">
                    {row.avgLatencyMs > 0 ? `${row.avgLatencyMs} ms` : "—"}
                  </td>
                  <td className="px-4 py-3 text-right text-xs tabular-nums">
                    <span className={row.rateLimitCount > 0 ? "text-red-300 font-semibold" : "text-zinc-400"}>
                      {row.fallbackCount} / {row.rateLimitCount}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-300 flex items-center gap-2">
          <ScrollText className="h-4 w-4 text-indigo-400" />
          Eventos Recentes de Auditoria (Últimos 50)
        </h2>

        {logs.length === 0 ? (
          <EmptyState
            icon={<ScrollText className="h-5 w-5" />}
            title="Nenhum evento registrado"
            description="As chamadas da API, execuções de IA e ações executadas neste projeto aparecerão aqui."
          />
        ) : (
          <div className="overflow-x-auto border border-zinc-800 bg-zinc-900/30">
            <table className="w-full text-left text-sm">
              <thead className="bg-zinc-900/80 text-xs uppercase text-zinc-400 border-b border-zinc-800">
                <tr>
                  <th className="px-4 py-3">Data</th>
                  <th className="px-4 py-3">Origem</th>
                  <th className="px-4 py-3">Ação</th>
                  <th className="px-4 py-3">Detalhes</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {logs.map(({ log }) => {
                  const payloadFeature =
                    log.action === "ai_usage" && log.payload?.feature
                      ? String(log.payload.feature)
                      : null;
                  const payloadTokens =
                    log.action === "ai_usage" && typeof log.payload?.totalTokens === "number"
                      ? `${formatTokenCount(log.payload.totalTokens)} tok`
                      : null;
                  const payloadModel =
                    log.action === "ai_usage" && log.payload?.model
                      ? String(log.payload.model)
                      : null;

                  return (
                    <tr key={log.id} className="hover:bg-zinc-900/40">
                      <td className="px-4 py-3 text-xs text-zinc-400 whitespace-nowrap">
                        {new Date(log.createdAt).toLocaleString("pt-BR")}
                      </td>
                      <td className="px-4 py-3">
                        <span className="bg-zinc-800 px-2 py-0.5 text-[10px] font-semibold uppercase text-zinc-300">
                          {log.source}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-zinc-200">{log.action}</td>
                      <td className="px-4 py-3 text-xs text-zinc-400">
                        {payloadFeature
                          ? [payloadFeature, payloadModel, payloadTokens].filter(Boolean).join(" · ")
                          : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={log.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
