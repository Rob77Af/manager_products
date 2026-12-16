/**
 * app/api/chat/route.ts
 */
import { ADAPTERS } from "@/lib/ai/providers.server";
import {
  MAX_CHARS,
  MAX_MESSAGES,
  MODEL_ID_PATTERN,
  type ChatRequest,
} from "@/lib/ai/catalogs";

export const runtime = "nodejs";

function json(body: unknown, status = 200): Response {
  return Response.json(body, { status });
}

export async function POST(req: Request): Promise<Response> {
  let body: Partial<ChatRequest>;
  try {
    body = (await req.json()) as Partial<ChatRequest>;
  } catch {
    return json({ error: "Corpo da requisição inválido." }, 400);
  }

  const adapter = body.providerId ? ADAPTERS[body.providerId] : undefined;
  if (!adapter) return json({ error: "Provedor inválido." }, 400);

  if (!body.model || !MODEL_ID_PATTERN.test(body.model)) {
    return json({ error: "ID de modelo inválido." }, 400);
  }

  const messages = body.messages;
  const valid =
    Array.isArray(messages) &&
    messages.length > 0 &&
    messages.length <= MAX_MESSAGES &&
    messages.every(
      (m) =>
        (m.role === "user" || m.role === "assistant" || m.role === "system") &&
        typeof m.content === "string" &&
        m.content.length <= MAX_CHARS,
    );
  if (!valid) return json({ error: "Mensagens inválidas." }, 400);

  try {
    const content = await adapter.chat(body.model, messages, req.signal);
    return json({ content });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erro desconhecido.";
    return json({ error: message }, 502);
  }
}