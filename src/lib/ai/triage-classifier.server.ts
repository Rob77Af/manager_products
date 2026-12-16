/**
 * lib/ai/triage-classifier.server.ts
 * Usa os modelos gratuitos configurados no Adapter (NVIDIA NIM / OpenRouter)
 * para analisar uma requisição de Roadmap ou Triagem e atribuir uma etiqueta de categoria.
 */
import { CATALOG, MODEL_ID_PATTERN, type ProviderId } from "./catalogs";
import { ADAPTERS } from "./providers.server";
import {
  ROADMAP_TAG_LIST,
  ROADMAP_TAGS,
  normalizeRoadmapTag,
  type RoadmapTagId,
  type RoadmapTagMeta,
} from "@/lib/roadmap-tags";

export interface ClassifyRequestInput {
  title: string;
  details?: string | null;
  providerId?: ProviderId;
  model?: string;
}

export interface ClassifyRequestResult {
  tag: RoadmapTagMeta;
  source: "ai" | "fallback";
  providerLabel?: string;
  model?: string;
  reason?: string;
}

function pickAvailableProvider(preferred?: ProviderId): {
  providerId: ProviderId;
  model: string;
} | null {
  const candidates: ProviderId[] = preferred
    ? [preferred, ...((Object.keys(CATALOG) as ProviderId[]).filter((p) => p !== preferred))]
    : ["nvidia", "openrouter"];

  for (const id of candidates) {
    const envVar = id === "nvidia" ? "NVIDIA_API_KEY" : "OPENROUTER_API_KEY";
    if (process.env[envVar]) {
      return {
        providerId: id,
        model: CATALOG[id].models[0].id,
      };
    }
  }
  return null;
}

function classifyByKeywords(text: string): RoadmapTagId {
  const t = text.toLowerCase();
  if (/(bug|erro|error|quebr|falha|crash|corrigir|fix|500|404|401)/.test(t)) return "bug";
  if (/(ui|ux|layout|design|cor|cores|botão|botao|modal|responsiv|mobile|tema|sidebar|css|tailwind|tipografia|visual)/.test(t)) {
    return "ui-ux";
  }
  if (/(react|component|página|pagina|tela|formulário|formulario|hook|state|hydration|next\.js|front)/.test(t)) {
    return "frontend";
  }
  if (/(sql|postgres|neon|drizzle|tabela|coluna|schema|migra|query|índice|indice|banco)/.test(t)) {
    return "database";
  }
  if (/(api|endpoint|webhook|rest|json|integra|oauth|token|cors)/.test(t)) return "api";
  if (/(ia|ai|llm|prompt|gemini|openai|openrouter|nvidia|agente|modelo|classific|reescrev)/.test(t)) {
    return "ai";
  }
  if (/(deploy|vercel|ci\/cd|github action|docker|env|log|monitor|cron|infra|devops)/.test(t)) {
    return "devops";
  }
  if (/(lento|performance|cache|latência|latencia|otimiz|velocidade|lcp|bundle)/.test(t)) {
    return "performance";
  }
  if (/(seguran|auth|login|sessão|sessao|senha|permiss|rls|csrf|xss|secret)/.test(t)) {
    return "security";
  }
  if (/(blog|artigo|matéria|materia|seo|copy|roteiro|social|post|editorial|vídeo|video)/.test(t)) {
    return "content";
  }
  if (/(server action|serviço|servico|backend|rota|fila|worker|processamento)/.test(t)) {
    return "backend";
  }
  return "product";
}

export async function classifyRequestWithFreeAI(
  input: ClassifyRequestInput
): Promise<ClassifyRequestResult> {
  const title = input.title.trim();
  const details = input.details?.trim() ?? "";
  const combinedText = details ? `${title}\n${details}` : title;

  const picked = pickAvailableProvider(input.providerId);
  if (!picked) {
    const fallbackId = classifyByKeywords(combinedText);
    return {
      tag: ROADMAP_TAGS[fallbackId],
      source: "fallback",
      reason: "Nenhuma chave gratuita (NVIDIA_API_KEY ou OPENROUTER_API_KEY) configurada no servidor.",
    };
  }

  const providerId = picked.providerId;
  const model =
    input.model && MODEL_ID_PATTERN.test(input.model.trim())
      ? input.model.trim()
      : picked.model;

  const categoriesGuide = ROADMAP_TAG_LIST.map(
    (c) => `- ${c.id} (${c.label}): ${c.description}`
  ).join("\n");

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);

  try {
    const adapter = ADAPTERS[providerId];
    const rawResponse = await adapter.chat(
      model,
      [
        {
          role: "system",
          content: [
            "Você é um classificador técnico de triagem de produto.",
            "Analise a requisição do usuário e escolha EXATAMENTE UMA categoria da lista abaixo para informar a outros agentes de IA qual é o domínio da solicitação.",
            "",
            "Categorias permitidas (use o ID exato):",
            categoriesGuide,
            "",
            "Regras:",
            "- Responda APENAS com o ID exato da categoria (ex.: ui-ux, frontend, backend, database, api, ai, devops, bug, performance, security, content, product).",
            "- Não escreva explicações, pontuação ou texto extra.",
          ].join("\n"),
        },
        {
          role: "user",
          content: `Título: ${title}${details ? `\nDetalhes: ${details}` : ""}`,
        },
      ],
      controller.signal
    );

    const firstToken = rawResponse.trim().split(/[\s,;]+/)[0] ?? "";
    const parsedTag = normalizeRoadmapTag(firstToken) ?? normalizeRoadmapTag(rawResponse);

    if (parsedTag) {
      return {
        tag: ROADMAP_TAGS[parsedTag],
        source: "ai",
        providerLabel: CATALOG[providerId].label,
        model,
      };
    }

    const fallbackId = classifyByKeywords(combinedText);
    return {
      tag: ROADMAP_TAGS[fallbackId],
      source: "fallback",
      providerLabel: CATALOG[providerId].label,
      model,
      reason: "Resposta fora do padrão esperado; aplicado fallback local.",
    };
  } catch (err) {
    const fallbackId = classifyByKeywords(combinedText);
    return {
      tag: ROADMAP_TAGS[fallbackId],
      source: "fallback",
      providerLabel: CATALOG[providerId].label,
      model,
      reason: err instanceof Error ? err.message : "Erro ao consultar modelo gratuito.",
    };
  } finally {
    clearTimeout(timeout);
  }
}
