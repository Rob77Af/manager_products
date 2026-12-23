import { NextResponse } from "next/server";
import {
  extractOpenAiUsage,
  recordAiUsage,
  resolveActiveProjectId,
} from "@/lib/ai-metrics";

const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";
const OPENROUTER_MODEL = "recursive/flint-v1.0:free";

export async function POST(req: Request) {
  const startedAt = Date.now();
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "OPENROUTER_API_KEY não configurada no servidor." },
      { status: 500 }
    );
  }

  try {
    const body = await req.json();
    const messages = body?.messages;

    if (!Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json(
        { error: "O campo 'messages' deve ser uma lista não vazia." },
        { status: 400 }
      );
    }

    const response = await fetch(`${OPENROUTER_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": req.headers.get("origin") || "",
        "X-Title": "Manager Products",
      },
      body: JSON.stringify({
        model: OPENROUTER_MODEL, // ou 'deepseek/deepseek-v4.1-flash:free'
        messages,
        max_tokens: 4096,
      }),
    });

    const data = await response.json();
    const usage = extractOpenAiUsage(data);
    const projectId = await resolveActiveProjectId();

    await recordAiUsage({
      projectId,
      source: "api",
      feature: "ai_chat",
      provider: "openrouter",
      model: OPENROUTER_MODEL,
      usedFallback: !response.ok,
      httpStatus: response.status,
      errorCode: response.ok ? null : response.status === 429 ? "rate_limit" : "http_error",
      latencyMs: Date.now() - startedAt,
      ...usage,
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: data.error?.message || "Request failed" },
        { status: response.status }
      );
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("[api/chat]", error);
    const projectId = await resolveActiveProjectId();
    await recordAiUsage({
      projectId,
      source: "api",
      feature: "ai_chat",
      provider: "openrouter",
      model: OPENROUTER_MODEL,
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