import Link from "next/link";
import { AlertTriangle, ArrowRight, Flame } from "lucide-react";
import { formatTokenCount, type WeeklyAiSummary } from "@/lib/ai-metrics";

interface AiConsumptionBannerProps {
  summary: WeeklyAiSummary;
  projectName?: string | null;
}

/** Displays a global top reminder when weekly token usage exceeds safe thresholds or recent daily averages. */
export function AiConsumptionBanner({ summary, projectName }: AiConsumptionBannerProps) {
  if (summary.alert.level === "ok") {
    return null;
  }

  const isCritical = summary.alert.level === "critical";
  const containerClass = isCritical
    ? "border-red-500/40 bg-red-950/40 text-red-100"
    : "border-amber-500/40 bg-amber-950/35 text-amber-100";
  const accentTextClass = isCritical ? "text-red-300" : "text-amber-300";
  const buttonClass = isCritical
    ? "border-red-400/50 bg-red-500/20 text-red-100 hover:bg-red-500/30"
    : "border-amber-400/50 bg-amber-500/20 text-amber-100 hover:bg-amber-500/30";

  return (
    <div className={`mb-5 border px-4 py-3 ${containerClass}`}>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3">
          {isCritical ? (
            <Flame className={`h-5 w-5 shrink-0 mt-0.5 ${accentTextClass}`} />
          ) : (
            <AlertTriangle className={`h-5 w-5 shrink-0 mt-0.5 ${accentTextClass}`} />
          )}
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`text-xs font-semibold uppercase tracking-wider ${accentTextClass}`}>
                {summary.alert.title}
              </span>
              {projectName && (
                <span className="border border-current/25 px-1.5 py-0.5 text-[10px] uppercase tracking-wider opacity-85">
                  {projectName}
                </span>
              )}
            </div>
            <p className="text-sm leading-snug">{summary.alert.message}</p>
            {summary.alert.reasons.length > 1 && (
              <p className="text-xs opacity-90">{summary.alert.reasons[1]}</p>
            )}
            <p className="text-xs opacity-80">
              Meta semanal: {formatTokenCount(summary.weekTokens)} /{" "}
              {formatTokenCount(summary.weeklyTokenBudget)} tokens ({summary.usedPercent}%) · Hoje:{" "}
              {formatTokenCount(summary.todayTokens)} tokens
              {summary.baselineDailyAvgTokens > 0
                ? ` vs. média recente de ${formatTokenCount(summary.baselineDailyAvgTokens)}/dia`
                : ""}
            </p>
          </div>
        </div>

        <Link
          href="/logs#ai-metrics"
          className={`inline-flex items-center gap-1.5 self-start border px-3 py-1.5 text-xs font-semibold transition-colors shrink-0 lg:self-center ${buttonClass}`}
        >
          Ver detalhes em Logs
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
