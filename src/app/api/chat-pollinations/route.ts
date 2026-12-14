import { NextResponse } from "next/server";
import {
  extractOpenAiUsage,
  recordAiUsage,
  resolveActiveProjectId,
} from "@/lib/ai-metrics";

const POLLINATIONS_BASE_URL = "https://text.pollinations.ai";

const DEFAULT_MODEL = "openai/gpt-6.1-terra";

const ALLOWED_MODELS = new Set([
  "openai/gpt-6.1-terra", // Mais recente
  "openai/gpt-5.6-sol", // Excelente para código
  "openai/gpt-5.6-terra", // Bom custo-benefício
  "meta/llama-3.3-70b-instruct", // Llama 70B
  "stealth/glyph-cluster", // Experimental
]);

export async function POST(req: Request) {
  const startedAt = Date.now();
  let selectedModel = DEFAULT_MODEL;

  try {
    const body = await req.json();
    const messages = body?.messages;

    if (!Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json(
        { error: "O campo 'messages' deve ser uma lista não vazia." },
        { status: 400 }
      );
    }

    selectedModel =
      typeof body?.model === "string" && ALLOWED_MODELS.has(body.model)
        ? body.model
        : DEFAULT_MODEL;

    const response = await fetch(`${POLLINATIONS_BASE_URL}/openai/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages,
        model: selectedModel,
        seed: Math.floor(Math.random() * 10000),
      }),
    });

    const rawText = await response.text();
    let data: { error?: { message?: string } | string } & Record<string, unknown>;

    try {
      data = JSON.parse(rawText);
    } catch {
      const projectId = await resolveActiveProjectId();
      await recordAiUsage({
        projectId,
        source: "api",
        feature: "ai_chat",
        provider: "pollinations",
        model: selectedModel,
        usedFallback: true,
        httpStatus: response.ok ? 502 : response.status,
        errorCode: "invalid_json",
        latencyMs: Date.now() - startedAt,
        inputTokens: 0,
        outputTokens: 0,
        totalTokens: 0,
      });
      return NextResponse.json(
        { error: rawText || "Resposta inválida da Pollinations API." },
        { status: response.ok ? 502 : response.status }
      );
    }

    const usage = extractOpenAiUsage(data);
    const projectId = await resolveActiveProjectId();
    await recordAiUsage({
      projectId,
      source: "api",
      feature: "ai_chat",
      provider: "pollinations",
      model: selectedModel,
      usedFallback: !response.ok,
      httpStatus: response.status,
      errorCode: response.ok ? null : response.status === 429 ? "rate_limit" : "http_error",
      latencyMs: Date.now() - startedAt,
      ...usage,
    });

    if (!response.ok) {
      const errorMessage =
        typeof data.error === "string"
          ? data.error
          : data.error?.message || "Request failed";

      return NextResponse.json(
        { error: errorMessage },
        { status: response.status }
      );
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("[api/chat-pollinations]", error);
    const projectId = await resolveActiveProjectId();
    await recordAiUsage({
      projectId,
      source: "api",
      feature: "ai_chat",
      provider: "pollinations",
      model: selectedModel,
      usedFallback: true,
      errorCode: error instanceof Error ? error.name : "exception",
      latencyMs: Date.now() - startedAt,
      inputTokens: 0,
      outputTokens: 0,
      totalTokens: 0,
    });
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}