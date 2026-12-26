import { and, desc, eq, gte, isNull } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { auditLogs } from "@/db/schema";
import { getActiveProjectContext } from "@/lib/active-project";

export type AiFeatureId =
  | "blog_clipping"
  | "social_pack"
  | "video_kit_script"
  | "video_kit_tts"
  | "ai_chat";

export type AiProviderId = "gemini" | "openrouter" | "nvidia" | "pollinations" | "deterministic";

export type AiProviderHealthStatus =
  | "active"
  | "rate_limited"
  | "degraded"
  | "standby"
  | "unconfigured";

export interface AiProviderStatusRow {
  provider: AiProviderId;
  label: string;
  role: string;
  envVarHint: string;
  configured: boolean;
  status: AiProviderHealthStatus;
  models: string[];
  calls: number;
  totalTokens: number;
  ttsChars: number;
  avgLatencyMs: number;
  errorCount: number;
  rateLimitCount: number;
  fallbackCount: number;
  lastHttpStatus: number | null;
  lastErrorCode: string | null;
  lastUsedAt: string | null;
}

export type AiAlertLevel = "ok" | "warning" | "critical";

export interface AiUsageTelemetry {
  provider: AiProviderId;
  model: string;
  usedFallback: boolean;
  httpStatus?: number | null;
  errorCode?: string | null;
  latencyMs: number;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  ttsChars?: number;
}

export interface RecordAiUsageInput extends AiUsageTelemetry {
  projectId: string | null;
  source: "admin" | "api" | "connector";
  feature: AiFeatureId;
  meta?: Record<string, unknown>;
}

export interface AiFeatureBreakdown {
  feature: AiFeatureId;
  label: string;
  calls: number;
  fallbackCount: number;
  errorCount: number;
  rateLimitCount: number;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  ttsChars: number;
  avgLatencyMs: number;
  sharePercent: number;
}

export interface AiConsumptionAlert {
  level: AiAlertLevel;
  title: string;
  message: string;
  reasons: string[];
}

export interface DailyTokenPoint {
  date: string;
  totalTokens: number;
  calls: number;
}

export interface WeeklyAiSummary {
  weeklyTokenBudget: number;
  weekTokens: number;
  remainingWeekTokens: number;
  usedPercent: number;
  todayTokens: number;
  baselineDailyAvgTokens: number;
  activePriorDays: number;
  spikeRatio: number | null;
  projectedWeekTokens: number;
  projectedPercent: number;
  totalWeekCalls: number;
  totalWeekTtsChars: number;
  rateLimitCountToday: number;
  fallbackRateToday: number;
  alert: AiConsumptionAlert;
  perFeature: AiFeatureBreakdown[];
  perProvider: AiProviderStatusRow[];
  dailySeries: DailyTokenPoint[];
}

export const AI_FEATURE_LABELS: Record<AiFeatureId, string> = {
  blog_clipping: "Blog & Clipping",
  social_pack: "Social Pack",
  video_kit_script: "Roteiro Vídeo 9:16",
  video_kit_tts: "Narração TTS",
  ai_chat: "Chat IA / Assistente",
};

const ALL_FEATURES: AiFeatureId[] = [
  "blog_clipping",
  "social_pack",
  "video_kit_script",
  "video_kit_tts",
  "ai_chat",
];

const ALL_PROVIDERS: AiProviderId[] = [
  "gemini",
  "openrouter",
  "nvidia",
  "pollinations",
  "deterministic",
];

const AI_PROVIDER_META: Record<
  AiProviderId,
  { label: string; role: string; envVarHint: string; defaultModels: string[] }
> = {
  gemini: {
    label: "Google Gemini",
    role: "Blog, Clipping, Roteiro & TTS",
    envVarHint: "GEMINI_API_KEY",
    defaultModels: ["gemini-2.5-flash", "gemini-2.5-flash-preview-tts"],
  },
  openrouter: {
    label: "OpenRouter",
    role: "Chat IA & Modelos Gratuitos",
    envVarHint: "OPENROUTER_API_KEY",
    defaultModels: ["recursive/flint-v1.0:free"],
  },
  nvidia: {
    label: "NVIDIA NIM",
    role: "Chat IA (GLM / Kimi)",
    envVarHint: "NVIDIA_API_KEY",
    defaultModels: ["z-ai/glm-5.3-flash", "moonshotai/kimi-k2.6"],
  },
  pollinations: {
    label: "Pollinations",
    role: "Chat & Mídia (Sem Chave)",
    envVarHint: "Público / Sem chave",
    defaultModels: ["openai", "flux"],
  },
  deterministic: {
    label: "Motor Determinístico",
    role: "Fallback Local (Zero Token)",
    envVarHint: "Interno",
    defaultModels: ["rule-based-v1"],
  },
};

function isProviderConfigured(provider: AiProviderId): boolean {
  switch (provider) {
    case "gemini":
      return Boolean(process.env.GEMINI_API_KEY?.trim() || process.env.GOOGLE_API_KEY?.trim());
    case "openrouter":
      return Boolean(process.env.OPENROUTER_API_KEY?.trim());
    case "nvidia":
      return Boolean(process.env.NVIDIA_API_KEY?.trim());
    case "pollinations":
    case "deterministic":
      return true;
  }
}

const DEFAULT_WEEKLY_TOKEN_BUDGET = 500_000;
const BRT_FORMATTER = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Sao_Paulo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Returns the configured weekly token budget from env or the safe default. */
export function getWeeklyTokenBudget(): number {
  const raw = Number(process.env.AI_WEEKLY_TOKEN_BUDGET);
  if (Number.isFinite(raw) && raw > 0) {
    return Math.round(raw);
  }
  return DEFAULT_WEEKLY_TOKEN_BUDGET;
}

/** Extracts normalized token counts from a Gemini REST response payload. */
export function extractGeminiUsage(data: unknown): {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
} {
  const usage =
    data && typeof data === "object" && "usageMetadata" in data
      ? (data as { usageMetadata?: Record<string, unknown> }).usageMetadata
      : undefined;
  const inputTokens = toNonNegativeInt(usage?.promptTokenCount);
  const candidatesTokens = toNonNegativeInt(usage?.candidatesTokenCount);
  const thoughtsTokens = toNonNegativeInt(usage?.thoughtsTokenCount);
  const outputTokens = candidatesTokens + thoughtsTokens;
  const rawTotal = toNonNegativeInt(usage?.totalTokenCount);
  const totalTokens = rawTotal > 0 ? rawTotal : inputTokens + outputTokens;

  return { inputTokens, outputTokens, totalTokens };
}

/** Extracts normalized token counts from an OpenAI-compatible response payload. */
export function extractOpenAiUsage(data: unknown): {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
} {
  const usage =
    data && typeof data === "object" && "usage" in data
      ? (data as { usage?: Record<string, unknown> }).usage
      : undefined;
  const inputTokens = toNonNegativeInt(usage?.prompt_tokens ?? usage?.input_tokens);
  const outputTokens = toNonNegativeInt(usage?.completion_tokens ?? usage?.output_tokens);
  const rawTotal = toNonNegativeInt(usage?.total_tokens);
  const totalTokens = rawTotal > 0 ? rawTotal : inputTokens + outputTokens;

  return { inputTokens, outputTokens, totalTokens };
}

function toNonNegativeInt(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
}

function toBrtDateKey(date: Date): string {
  return BRT_FORMATTER.format(date);
}

function addDaysToKey(baseDate: Date, deltaDays: number): string {
  const copy = new Date(baseDate.getTime() + deltaDays * 86_400_000);
  return toBrtDateKey(copy);
}

/** Resolves the active project ID safely without throwing when DB or cookies are unavailable. */
export async function resolveActiveProjectId(): Promise<string | null> {
  try {
    const { activeProject } = await getActiveProjectContext();
    return activeProject?.id ?? null;
  } catch {
    return null;
  }
}

/** Persists a single AI telemetry event into `audit_logs` without throwing on failures. */
export async function recordAiUsage(input: RecordAiUsageInput): Promise<void> {
  if (!isDatabaseConfigured()) return;

  const isError =
    (typeof input.httpStatus === "number" && input.httpStatus >= 400) ||
    Boolean(input.errorCode && input.usedFallback);
  const status = input.usedFallback ? (isError ? "error" : "degraded") : "ok";

  try {
    const db = getDb();
    await db.insert(auditLogs).values({
      projectId: input.projectId,
      source: input.source,
      action: "ai_usage",
      status,
      payload: {
        feature: input.feature,
        provider: input.provider,
        model: input.model,
        usedFallback: input.usedFallback,
        httpStatus: input.httpStatus ?? null,
        errorCode: input.errorCode ?? null,
        latencyMs: toNonNegativeInt(input.latencyMs),
        inputTokens: toNonNegativeInt(input.inputTokens),
        outputTokens: toNonNegativeInt(input.outputTokens),
        totalTokens: toNonNegativeInt(input.totalTokens),
        ttsChars: toNonNegativeInt(input.ttsChars),
        ...(input.meta ? { meta: input.meta } : {}),
      },
    });
  } catch {
    // Telemetry must never interrupt content workflows.
  }
}

export interface AuditLogRowLike {
  action: string;
  status: string;
  payload: Record<string, unknown> | null;
  createdAt: Date | string;
}

/** Formats large token counts cleanly for PT-BR dashboard copy. */
export function formatTokenCount(tokens: number): string {
  return new Intl.NumberFormat("pt-BR").format(Math.max(0, Math.round(tokens)));
}

/** Computes weekly AI resource metrics, per-feature breakdown, and anomaly alerts. */
export function summarizeAiUsageLogs(
  rows: AuditLogRowLike[],
  weeklyTokenBudget = getWeeklyTokenBudget(),
  now = new Date()
): WeeklyAiSummary {
  const todayKey = toBrtDateKey(now);
  const weekKeysList = Array.from({ length: 7 }, (_, i) => addDaysToKey(now, i - 6));
  const weekKeySet = new Set(weekKeysList);

  const dayTotals = new Map<string, { totalTokens: number; calls: number }>();
  const featureStats = new Map<
    AiFeatureId,
    {
      calls: number;
      fallbackCount: number;
      errorCount: number;
      rateLimitCount: number;
      inputTokens: number;
      outputTokens: number;
      totalTokens: number;
      ttsChars: number;
      latencySum: number;
    }
  >();

  const providerStats = new Map<
    AiProviderId,
    {
      calls: number;
      fallbackCount: number;
      errorCount: number;
      rateLimitCount: number;
      totalTokens: number;
      ttsChars: number;
      latencySum: number;
      models: Set<string>;
      lastHttpStatus: number | null;
      lastErrorCode: string | null;
      lastUsedAtMs: number | null;
    }
  >();

  for (const provider of ALL_PROVIDERS) {
    providerStats.set(provider, {
      calls: 0,
      fallbackCount: 0,
      errorCount: 0,
      rateLimitCount: 0,
      totalTokens: 0,
      ttsChars: 0,
      latencySum: 0,
      models: new Set<string>(),
      lastHttpStatus: null,
      lastErrorCode: null,
      lastUsedAtMs: null,
    });
  }

  for (const feature of ALL_FEATURES) {
    featureStats.set(feature, {
      calls: 0,
      fallbackCount: 0,
      errorCount: 0,
      rateLimitCount: 0,
      inputTokens: 0,
      outputTokens: 0,
      totalTokens: 0,
      ttsChars: 0,
      latencySum: 0,
    });
  }

  let weekTokens = 0;
  let totalWeekCalls = 0;
  let totalWeekTtsChars = 0;
  let todayTokens = 0;
  let todayCalls = 0;
  let todayFallbackCount = 0;
  let rateLimitCountToday = 0;
  let lastTodayFallbackMs: number | null = null;
  let lastTodayFallbackDetail: string | null = null;

  for (const row of rows) {
    if (row.action !== "ai_usage" || !row.payload) continue;
    const payload = row.payload;
    const rawFeature = String(payload.feature ?? "");
    const feature = ALL_FEATURES.includes(rawFeature as AiFeatureId)
      ? (rawFeature as AiFeatureId)
      : "ai_chat";

    const createdDate = row.createdAt instanceof Date ? row.createdAt : new Date(row.createdAt);
    if (Number.isNaN(createdDate.getTime())) continue;

    const dateKey = toBrtDateKey(createdDate);
    const totalTokens = toNonNegativeInt(payload.totalTokens);
    const inputTokens = toNonNegativeInt(payload.inputTokens);
    const outputTokens = toNonNegativeInt(payload.outputTokens);
    const ttsChars = toNonNegativeInt(payload.ttsChars);
    const latencyMs = toNonNegativeInt(payload.latencyMs);
    const usedFallback = Boolean(payload.usedFallback);
    const httpStatus = typeof payload.httpStatus === "number" ? payload.httpStatus : null;
    const isRateLimit = httpStatus === 429 || payload.errorCode === "rate_limit";
    const isError = row.status === "error" || (httpStatus !== null && httpStatus >= 400);

    const existingDay = dayTotals.get(dateKey) ?? { totalTokens: 0, calls: 0 };
    existingDay.totalTokens += totalTokens;
    existingDay.calls += 1;
    dayTotals.set(dateKey, existingDay);

    if (dateKey === todayKey) {
      todayTokens += totalTokens;
      todayCalls += 1;
      if (usedFallback) {
        todayFallbackCount += 1;
        const createdMs = createdDate.getTime();
        if (lastTodayFallbackMs === null || createdMs >= lastTodayFallbackMs) {
          lastTodayFallbackMs = createdMs;
          const rawProv = String(payload.provider ?? "").toLowerCase();
          const provId: AiProviderId = ALL_PROVIDERS.includes(rawProv as AiProviderId)
            ? (rawProv as AiProviderId)
            : "deterministic";
          const provLabel = AI_PROVIDER_META[provId].label;
          const reasonText = describeFallbackReason(
            httpStatus,
            typeof payload.errorCode === "string" ? payload.errorCode : null
          );
          lastTodayFallbackDetail = `Último fallback hoje (${provLabel}): ${reasonText}`;
        }
      }
      if (isRateLimit) rateLimitCountToday += 1;
    }

    if (weekKeySet.has(dateKey)) {
      weekTokens += totalTokens;
      totalWeekCalls += 1;
      totalWeekTtsChars += ttsChars;

      const stat = featureStats.get(feature)!;
      stat.calls += 1;
      if (usedFallback) stat.fallbackCount += 1;
      if (isError) stat.errorCount += 1;
      if (isRateLimit) stat.rateLimitCount += 1;
      stat.inputTokens += inputTokens;
      stat.outputTokens += outputTokens;
      stat.totalTokens += totalTokens;
      stat.ttsChars += ttsChars;
      stat.latencySum += latencyMs;

      const rawProvider = String(payload.provider ?? "").toLowerCase();
      const provider: AiProviderId = ALL_PROVIDERS.includes(rawProvider as AiProviderId)
        ? (rawProvider as AiProviderId)
        : "deterministic";
      const pStat = providerStats.get(provider)!;
      pStat.calls += 1;
      if (usedFallback) pStat.fallbackCount += 1;
      if (isError) pStat.errorCount += 1;
      if (isRateLimit) pStat.rateLimitCount += 1;
      pStat.totalTokens += totalTokens;
      pStat.ttsChars += ttsChars;
      pStat.latencySum += latencyMs;

      const modelName = typeof payload.model === "string" ? payload.model.trim() : "";
      if (modelName) pStat.models.add(modelName);

      const createdMs = createdDate.getTime();
      if (pStat.lastUsedAtMs === null || createdMs >= pStat.lastUsedAtMs) {
        pStat.lastUsedAtMs = createdMs;
        pStat.lastHttpStatus = httpStatus;
        pStat.lastErrorCode = typeof payload.errorCode === "string" ? payload.errorCode : null;
      }
    }
  }

  // Rolling baseline from prior days (< today) with recorded token/call activity
  let priorTokens = 0;
  let activePriorDays = 0;
  let activeWeekDays = 0;

  for (const [dateKey, entry] of dayTotals.entries()) {
    if (dateKey < todayKey && (entry.totalTokens > 0 || entry.calls > 0)) {
      priorTokens += entry.totalTokens;
      activePriorDays += 1;
    }
    if (weekKeySet.has(dateKey) && (entry.totalTokens > 0 || entry.calls > 0)) {
      activeWeekDays += 1;
    }
  }

  const baselineDailyAvgTokens =
    activePriorDays > 0 ? Math.round(priorTokens / activePriorDays) : 0;
  const remainingWeekTokens = Math.max(0, weeklyTokenBudget - weekTokens);
  const usedPercent = weeklyTokenBudget > 0 ? (weekTokens / weeklyTokenBudget) * 100 : 0;
  const spikeRatio =
    baselineDailyAvgTokens > 0 ? Number((todayTokens / baselineDailyAvgTokens).toFixed(2)) : null;

  const dailyRateInWeek = activeWeekDays > 0 ? weekTokens / activeWeekDays : 0;
  const projectedWeekTokens =
    weekTokens > 0 ? Math.max(weekTokens, Math.round(dailyRateInWeek * 7)) : 0;
  const projectedPercent =
    weeklyTokenBudget > 0 ? (projectedWeekTokens / weeklyTokenBudget) * 100 : 0;
  const fallbackRateToday = todayCalls > 0 ? (todayFallbackCount / todayCalls) * 100 : 0;

  const alert = evaluateAiConsumptionAlert({
    weeklyTokenBudget,
    weekTokens,
    usedPercent,
    todayTokens,
    baselineDailyAvgTokens,
    activePriorDays,
    spikeRatio,
    projectedWeekTokens,
    projectedPercent,
    rateLimitCountToday,
    fallbackRateToday,
    todayCalls,
    lastTodayFallbackDetail,
  });

  const perFeature: AiFeatureBreakdown[] = ALL_FEATURES.map((feature) => {
    const stat = featureStats.get(feature)!;
    return {
      feature,
      label: AI_FEATURE_LABELS[feature],
      calls: stat.calls,
      fallbackCount: stat.fallbackCount,
      errorCount: stat.errorCount,
      rateLimitCount: stat.rateLimitCount,
      inputTokens: stat.inputTokens,
      outputTokens: stat.outputTokens,
      totalTokens: stat.totalTokens,
      ttsChars: stat.ttsChars,
      avgLatencyMs: stat.calls > 0 ? Math.round(stat.latencySum / stat.calls) : 0,
      sharePercent: weekTokens > 0 ? Number(((stat.totalTokens / weekTokens) * 100).toFixed(1)) : 0,
    };
  }).sort((a, b) => b.totalTokens - a.totalTokens || b.calls - a.calls);

  const perProvider: AiProviderStatusRow[] = ALL_PROVIDERS.map((provider) => {
    const meta = AI_PROVIDER_META[provider];
    const stat = providerStats.get(provider)!;
    const configured = isProviderConfigured(provider);

    let status: AiProviderHealthStatus = "standby";
    if (!configured) {
      status = "unconfigured";
    } else if (stat.rateLimitCount > 0 || stat.lastHttpStatus === 429) {
      status = "rate_limited";
    } else if (
      stat.errorCount > 0 ||
      (stat.lastHttpStatus !== null && stat.lastHttpStatus >= 400)
    ) {
      status = "degraded";
    } else if (stat.calls > 0) {
      status = "active";
    }

    return {
      provider,
      label: meta.label,
      role: meta.role,
      envVarHint: meta.envVarHint,
      configured,
      status,
      models: stat.models.size > 0 ? Array.from(stat.models) : meta.defaultModels,
      calls: stat.calls,
      totalTokens: stat.totalTokens,
      ttsChars: stat.ttsChars,
      avgLatencyMs: stat.calls > 0 ? Math.round(stat.latencySum / stat.calls) : 0,
      errorCount: stat.errorCount,
      rateLimitCount: stat.rateLimitCount,
      fallbackCount: stat.fallbackCount,
      lastHttpStatus: stat.lastHttpStatus,
      lastErrorCode: stat.lastErrorCode,
      lastUsedAt: stat.lastUsedAtMs ? new Date(stat.lastUsedAtMs).toISOString() : null,
    };
  });

  const dailySeries: DailyTokenPoint[] = weekKeysList.map((date) => {
    const entry = dayTotals.get(date);
    return {
      date,
      totalTokens: entry?.totalTokens ?? 0,
      calls: entry?.calls ?? 0,
    };
  });

  return {
    weeklyTokenBudget,
    weekTokens,
    remainingWeekTokens,
    usedPercent: Number(usedPercent.toFixed(1)),
    todayTokens,
    baselineDailyAvgTokens,
    activePriorDays,
    spikeRatio,
    projectedWeekTokens,
    projectedPercent: Number(projectedPercent.toFixed(1)),
    totalWeekCalls,
    totalWeekTtsChars,
    rateLimitCountToday,
    fallbackRateToday: Number(fallbackRateToday.toFixed(1)),
    alert,
    perFeature,
    perProvider,
    dailySeries,
  };
}

function describeFallbackReason(httpStatus: number | null, errorCode: string | null): string {
  const code = (errorCode ?? "").trim().toLowerCase();

  if (httpStatus === 401 || httpStatus === 403 || code.includes("auth") || code.includes("invalid_key")) {
    return httpStatus
      ? `erro de autenticação ou chave inválida (HTTP ${httpStatus}).`
      : "erro de autenticação ou chave inválida.";
  }
  if (httpStatus === 402 || code.includes("insufficient") || code.includes("credit") || code.includes("quota")) {
    return httpStatus
      ? `créditos ou cota esgotados no provedor (HTTP ${httpStatus}).`
      : "créditos ou cota esgotados no provedor.";
  }
  if (httpStatus === 404 || code.includes("not_found") || code.includes("model")) {
    return httpStatus
      ? `modelo ou endpoint não encontrado (HTTP ${httpStatus}).`
      : "modelo ou endpoint não encontrado.";
  }
  if (httpStatus === 429 || code === "rate_limit") {
    return "limite de requisições atingido (HTTP 429).";
  }
  if (httpStatus !== null && httpStatus >= 500) {
    return `instabilidade no provedor de IA (HTTP ${httpStatus}).`;
  }
  if (code.includes("missing") || code.includes("no_key") || code.includes("unconfigured") || code.includes("no_api_key")) {
    return "chave de API não configurada no servidor.";
  }
  if (code.includes("timeout") || code.includes("abort")) {
    return "tempo de resposta esgotado (timeout).";
  }
  if (code.includes("network") || code.includes("fetch")) {
    return "falha de conexão com o provedor.";
  }
  if (httpStatus !== null && httpStatus >= 400) {
    return `provedor retornou HTTP ${httpStatus}${code ? ` (${code})` : ""}.`;
  }
  if (code) {
    return `código "${errorCode}" registrado no log.`;
  }
  return "provedor indisponível ou sem chave configurada — verifique os eventos recentes em Logs.";
}

function evaluateAiConsumptionAlert(metrics: {
  weeklyTokenBudget: number;
  weekTokens: number;
  usedPercent: number;
  todayTokens: number;
  baselineDailyAvgTokens: number;
  activePriorDays: number;
  spikeRatio: number | null;
  projectedWeekTokens: number;
  projectedPercent: number;
  rateLimitCountToday: number;
  fallbackRateToday: number;
  todayCalls: number;
  lastTodayFallbackDetail?: string | null;
}): AiConsumptionAlert {
  const reasons: string[] = [];
  let level: AiAlertLevel = "ok";
  let hasConsumptionWarning = false;
  let hasRateLimitWarning = false;
  let hasFallbackWarning = false;

  const budgetText = formatTokenCount(metrics.weeklyTokenBudget);
  const weekText = formatTokenCount(metrics.weekTokens);
  const avgText = formatTokenCount(metrics.baselineDailyAvgTokens);
  const todayText = formatTokenCount(metrics.todayTokens);

  // Critical triggers
  if (metrics.usedPercent >= 90) {
    level = "critical";
    reasons.push(
      `Consumo semanal atingiu ${metrics.usedPercent.toFixed(1)}% da meta (${weekText} / ${budgetText} tokens).`
    );
  }
  if (metrics.projectedPercent >= 115 && metrics.usedPercent >= 35) {
    level = "critical";
    reasons.push(
      `Ritmo atual projeta ${formatTokenCount(metrics.projectedWeekTokens)} tokens na semana (${metrics.projectedPercent.toFixed(0)}% da meta).`
    );
  }
  if (metrics.spikeRatio !== null && metrics.spikeRatio >= 2.5 && metrics.usedPercent >= 40) {
    level = "critical";
    reasons.push(
      `Uso de hoje (${todayText}) está ${metrics.spikeRatio}x acima da média dos últimos ${metrics.activePriorDays} dias (${avgText}/dia).`
    );
  }
  if (metrics.rateLimitCountToday >= 2) {
    level = "critical";
    reasons.push(
      `${metrics.rateLimitCountToday} respostas HTTP 429 (limite de taxa) detectadas hoje.`
    );
  }

  // Warning triggers
  if (level === "ok") {
    if (metrics.usedPercent >= 70) {
      level = "warning";
      hasConsumptionWarning = true;
      reasons.push(
        `Consumo semanal já ocupa ${metrics.usedPercent.toFixed(1)}% da meta semanal (${weekText} / ${budgetText} tokens).`
      );
    }
    if (metrics.projectedPercent >= 85 && metrics.usedPercent >= 25) {
      level = "warning";
      hasConsumptionWarning = true;
      reasons.push(
        `Projeção semanal (${formatTokenCount(metrics.projectedWeekTokens)} tokens) se aproxima da meta semanal.`
      );
    }
    if (metrics.spikeRatio !== null && metrics.spikeRatio >= 1.6 && metrics.usedPercent >= 20) {
      level = "warning";
      hasConsumptionWarning = true;
      reasons.push(
        `Uso hoje (${todayText}) está ${metrics.spikeRatio}x acima da média dos últimos ${metrics.activePriorDays} dias (${avgText}/dia).`
      );
    }
    if (metrics.rateLimitCountToday === 1) {
      level = "warning";
      hasRateLimitWarning = true;
      reasons.push("1 resposta HTTP 429 (rate limit) registrada hoje.");
    } else if (metrics.todayCalls >= 3 && metrics.fallbackRateToday >= 50) {
      level = "warning";
      hasFallbackWarning = true;
      reasons.push(
        `${metrics.fallbackRateToday.toFixed(0)}% das chamadas de hoje caíram em fallback sem IA.`
      );
      if (metrics.lastTodayFallbackDetail) {
        reasons.push(metrics.lastTodayFallbackDetail);
      }
    }
  }

  if (level === "critical") {
    return {
      level,
      title: "Alerta Crítico de Consumo de IA",
      message: reasons[0] ?? "O consumo semanal de tokens está em nível crítico.",
      reasons,
    };
  }

  if (level === "warning") {
    let title = "Lembrete: Consumo de IA Elevado";
    if (!hasConsumptionWarning && hasFallbackWarning) {
      title = "Alerta: Chamadas em fallback sem IA";
    } else if (!hasConsumptionWarning && hasRateLimitWarning) {
      title = "Alerta: Limite de taxa atingido (HTTP 429)";
    }

    return {
      level,
      title,
      message: reasons[0] ?? "O uso recente de tokens está acima da média esperada.",
      reasons,
    };
  }

  return {
    level: "ok",
    title: "Consumo de IA dentro do esperado",
    message:
      metrics.weekTokens === 0
        ? "Ainda não há consumo registrado nesta semana."
        : `${weekText} de ${budgetText} tokens semanais usados (${metrics.usedPercent.toFixed(1)}%).`,
    reasons,
  };
}

/** Loads the last 14 days of AI usage telemetry for a project, global ("all"), or unassigned (null). */
export async function getWeeklyAiSummary(
  projectId: string | "all" | null
): Promise<WeeklyAiSummary> {
  const weeklyBudget = getWeeklyTokenBudget();
  if (!isDatabaseConfigured()) {
    return summarizeAiUsageLogs([], weeklyBudget);
  }

  const since = new Date(Date.now() - 14 * 86_400_000);
  const db = getDb();

  const condition =
    projectId === "all"
      ? and(eq(auditLogs.action, "ai_usage"), gte(auditLogs.createdAt, since))
      : projectId
        ? and(
            eq(auditLogs.projectId, projectId),
            eq(auditLogs.action, "ai_usage"),
            gte(auditLogs.createdAt, since)
          )
        : and(
            isNull(auditLogs.projectId),
            eq(auditLogs.action, "ai_usage"),
            gte(auditLogs.createdAt, since)
          );

  const rows = await db
    .select({
      action: auditLogs.action,
      status: auditLogs.status,
      payload: auditLogs.payload,
      createdAt: auditLogs.createdAt,
    })
    .from(auditLogs)
    .where(condition)
    .orderBy(desc(auditLogs.createdAt))
    .limit(1000);

  return summarizeAiUsageLogs(rows, weeklyBudget);
}
