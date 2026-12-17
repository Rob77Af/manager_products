import { createHash } from "node:crypto";
import { selectPriorityClippingItems, type ClippingItem, type PrioritizedClippingItem } from "./f1-clipping";
import { sanitizeEditorialText } from "./editorial-sanitizer";
import { extractGeminiUsage, type AiUsageTelemetry } from "@/lib/ai-metrics";
import { buildEnglishImageSearchQuery } from "@/lib/media/image-utils";

export interface IndividualClippingItem {
  id: string;
  titulo_original: string;
  resumo: string;
  link_original: string;
  fonte: string;
  data_publicacao: string;
  impacto: string;
  slug: string;
  deck: string;
  contentMd: string;
  metaDescription: string;
  primaryKeyword: string;
  secondaryKeywords: string[];
  category: string;
  coverImageUrl: string;
  sources: Array<{ label: string; url: string }>;
  socialSnippets: { x?: string; newsletter?: string };
  usedAi: boolean;
  telemetry: AiUsageTelemetry;
}

export interface GeneratedBlogDraft {
  title: string;
  slug: string;
  deck: string;
  contentMd: string;
  metaDescription: string;
  primaryKeyword: string;
  secondaryKeywords: string[];
  category: string;
  coverImageUrl: string;
  sources: Array<{ label: string; url: string }>;
  socialSnippets: { x?: string; newsletter?: string };
  usedAi: boolean;
  telemetry: AiUsageTelemetry;
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
}

function buildDeterministicDraft(
  items: ClippingItem[],
  topic: string | undefined,
  telemetry: AiUsageTelemetry
): GeneratedBlogDraft {
  const dateLabel = new Date().toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
  const top = items.slice(0, 6);
  const official = top.filter((i) => i.sourceTier === "official_f1");
  const teams = top.filter((i) => i.sourceTier === "team_official");
  const portals = top.filter((i) => i.sourceTier === "specialist_portal");

  const headline = topic?.trim()
    ? `Briefing de Paddock: ${topic.trim()} (${dateLabel})`
    : `Briefing de Paddock F1 — Principais Destaques de ${dateLabel}`;

  const sections: string[] = [];
  sections.push(
    `Resumo editorial compilado automaticamente a partir do site oficial da Fórmula 1, canais oficiais das equipes e portais especializados.`
  );

  if (official.length > 0) {
    sections.push(`## Destaques Oficiais da F1\n`);
    for (const item of official) {
      sections.push(
        `### ${item.title}\n${item.summary || "Atualização publicada no portal oficial da Fórmula 1."}\n\n[Ler na fonte oficial](${item.link})\n`
      );
    }
  }

  if (teams.length > 0) {
    sections.push(`## Bastidores das Equipes\n`);
    for (const item of teams) {
      sections.push(
        `- **${item.sourceName}:** [${item.title}](${item.link})${item.summary ? ` — ${item.summary}` : ""}`
      );
    }
  }

  if (portals.length > 0) {
    sections.push(`## Giro pelos Portais Especializados\n`);
    for (const item of portals) {
      sections.push(
        `- **${item.sourceName}:** [${item.title}](${item.link})${item.summary ? ` — ${item.summary}` : ""}`
      );
    }
  }

  const coverImageUrl = top.find((i) => i.imageUrl)?.imageUrl ?? "";
  const sources = top.map((i) => ({ label: `${i.sourceName}: ${i.title}`, url: i.link }));

  return {
    title: sanitizeEditorialText(headline),
    slug: `${slugify(headline)}-${Date.now().toString().slice(-4)}`,
    deck: sanitizeEditorialText(
      `Compilação automatizada com ${top.length} notícias recentes do paddock da Fórmula 1.`
    ),
    contentMd: sanitizeEditorialText(sections.join("\n\n")),
    metaDescription: sanitizeEditorialText(
      `Resumo editorial de Fórmula 1 (${dateLabel}) com notícias oficiais da F1, equipes e portais especializados.`
    ),
    primaryKeyword: "Formula 1",
    secondaryKeywords: ["F1", "Paddock", "Notícias F1", "Editorial F1"],
    category: "Editorial F1",
    coverImageUrl,
    sources,
    socialSnippets: {
      x: `Briefing de Paddock no ar: ${top[0]?.title ?? "Principais novidades da F1 hoje"}. Confira a curadoria completa.`,
      newsletter: `Confira os principais destaques do paddock da F1 coletados hoje (${dateLabel}).`,
    },
    usedAi: false,
    telemetry,
  };
}

export async function generateBlogDraftFromClipping(
  items: ClippingItem[],
  topic?: string
): Promise<GeneratedBlogDraft> {
  const startedAt = Date.now();
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-4-hydrogen";
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || items.length === 0) {
    return buildDeterministicDraft(items, topic, {
      provider: "deterministic",
      model: "deterministic",
      usedFallback: true,
      errorCode: !apiKey ? "missing_api_key" : "empty_clipping",
      latencyMs: Date.now() - startedAt,
      inputTokens: 0,
      outputTokens: 0,
      totalTokens: 0,
    });
  }

  const top = items.slice(0, 8);
  const clippingText = top
    .map(
      (item, idx) =>
        `[${idx + 1}] (${item.sourceName} | ${item.sourceTier}) ${item.title}\nResumo: ${item.summary}\nURL: ${item.link}`
    )
    .join("\n\n");

  const prompt = [
    "Você é um editor-chefe de Fórmula 1 escrevendo em Português do Brasil em estilo editorial FOM/FIA direto, técnico e analítico.",
    "REGRAS OBRIGATÓRIAS DE ESTILO:",
    "- Sempre formate QUALQUER nome de pessoa citada (pilotos, engenheiros, chefes de equipe, dirigentes da FIA e jornalistas — sem exceção) no padrão MAIÚSCULO 'INICIAL.SOBRENOME' sem espaço após o ponto (ex.: A.NEWEY, J.WHEATLEY, L.BARRETTO, M.VERSTAPPEN, L.HAMILTON, C.LECLERC, F.VASSEUR).",
    "- Nunca use emojis, símbolos de terminal (>_ // [ ] ») ou jargão de IA.",
    "- Estruture o content_md com subtítulos claros (##), parágrafos curtos e listas objetivas quando útil.",
    "Com base EXCLUSIVAMENTE no clipping real abaixo (não invente números, tempos ou citações que não estejam no clipping), produza um JSON válido com as chaves:",
    '{"title": string, "deck": string, "content_md": string, "meta_description": string, "primary_keyword": string, "secondary_keywords": string[], "category": string, "social_x": string, "social_newsletter": string}',
    "- OBRIGATÓRIO: 'primary_keyword' e 'secondary_keywords' DEVEM ser escritos EXCLUSIVAMENTE EM INGLÊS (English), com termos objetivos de Fórmula 1/automobilismo otimizados para busca de imagens da matéria (ex.: 'Formula 1 Ferrari aerodynamics upgrade', ['Lewis Hamilton', 'Silverstone', 'F1 pit stop']).",
    topic?.trim() ? `Foco editorial solicitado: ${topic.trim()}` : "",
    "Clipping coletado:\n" + clippingText,
  ]
    .filter(Boolean)
    .join("\n\n");

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.4,
          },
        }),
      }
    );

    if (!res.ok) {
      return buildDeterministicDraft(items, topic, {
        provider: "gemini",
        model,
        usedFallback: true,
        httpStatus: res.status,
        errorCode: res.status === 429 ? "rate_limit" : "http_error",
        latencyMs: Date.now() - startedAt,
        inputTokens: 0,
        outputTokens: 0,
        totalTokens: 0,
      });
    }

    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      usageMetadata?: Record<string, unknown>;
    };
    const usage = extractGeminiUsage(data);
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return buildDeterministicDraft(items, topic, {
        provider: "gemini",
        model,
        usedFallback: true,
        httpStatus: res.status,
        errorCode: "empty_response",
        latencyMs: Date.now() - startedAt,
        ...usage,
      });
    }

    const parsed = JSON.parse(rawText) as {
      title?: string;
      deck?: string;
      content_md?: string;
      meta_description?: string;
      primary_keyword?: string;
      secondary_keywords?: string[];
      category?: string;
      social_x?: string;
      social_newsletter?: string;
    };

    if (!parsed.title || !parsed.content_md) {
      return buildDeterministicDraft(items, topic, {
        provider: "gemini",
        model,
        usedFallback: true,
        httpStatus: res.status,
        errorCode: "invalid_json_shape",
        latencyMs: Date.now() - startedAt,
        ...usage,
      });
    }

    const coverImageUrl = top.find((i) => i.imageUrl)?.imageUrl ?? "";
    const sources = top.map((i) => ({ label: `${i.sourceName}: ${i.title}`, url: i.link }));

    return {
      title: sanitizeEditorialText(parsed.title.trim().slice(0, 220)),
      slug: `${slugify(parsed.title)}-${Date.now().toString().slice(-4)}`,
      deck: sanitizeEditorialText((parsed.deck ?? "").trim().slice(0, 500)),
      contentMd: sanitizeEditorialText(parsed.content_md.trim()),
      metaDescription: sanitizeEditorialText((parsed.meta_description ?? "").trim().slice(0, 320)),
      primaryKeyword: buildEnglishImageSearchQuery({
        primaryKeyword: (parsed.primary_keyword ?? "Formula 1").trim().slice(0, 120),
        title: parsed.title,
      }),
      secondaryKeywords: Array.isArray(parsed.secondary_keywords)
        ? parsed.secondary_keywords
            .filter((s) => typeof s === "string")
            .map((s) => buildEnglishImageSearchQuery({ imageSearchQuery: s }))
            .slice(0, 10)
        : ["Formula 1", "F1"],
      category: (parsed.category ?? "Editorial F1").trim().slice(0, 80),
      coverImageUrl,
      sources,
      socialSnippets: {
        ...(parsed.social_x ? { x: parsed.social_x.trim().slice(0, 280) } : {}),
        ...(parsed.social_newsletter
          ? { newsletter: parsed.social_newsletter.trim().slice(0, 600) }
          : {}),
      },
      usedAi: true,
      telemetry: {
        provider: "gemini",
        model,
        usedFallback: false,
        httpStatus: res.status,
        latencyMs: Date.now() - startedAt,
        ...usage,
      },
    };
  } catch (err) {
    return buildDeterministicDraft(items, topic, {
      provider: "gemini",
      model,
      usedFallback: true,
      errorCode: err instanceof Error ? err.name : "exception",
      latencyMs: Date.now() - startedAt,
      inputTokens: 0,
      outputTokens: 0,
      totalTokens: 0,
    });
  }
}

function makeClippingId(linkOriginal: string): string {
  return createHash("sha256").update(linkOriginal).digest("hex").slice(0, 16);
}

function buildSingleDeterministicItem(
  item: PrioritizedClippingItem,
  telemetry: AiUsageTelemetry
): IndividualClippingItem {
  const cleanTitle = sanitizeEditorialText(item.title.trim());
  const cleanSummary = sanitizeEditorialText((item.summary || "").trim());
  const resumo = cleanSummary
    ? `${cleanTitle} ganha atenção no paddock segundo apuração publicada pela fonte ${item.sourceName}. ${cleanSummary.slice(0, 220)}.`
    : `Nova atualização publicada por ${item.sourceName} sobre ${cleanTitle}. Confira os detalhes completos diretamente na matéria original.`;

  const id = makeClippingId(item.normalizedLink);
  const contentMd = [
    resumo,
    "",
    `Fonte: ${item.sourceName} · Impacto: ${item.impacto}`,
    `[Ler matéria original](${item.normalizedLink})`,
  ].join("\n");

  return {
    id,
    titulo_original: cleanTitle,
    resumo,
    link_original: item.normalizedLink,
    fonte: item.sourceName,
    data_publicacao: item.publishedAt,
    impacto: item.impacto,
    slug: `${slugify(cleanTitle)}-${id.slice(0, 6)}`,
    deck: resumo.slice(0, 240),
    contentMd,
    metaDescription: resumo.slice(0, 300),
    primaryKeyword: buildEnglishImageSearchQuery({ title: cleanTitle, primaryKeyword: "Formula 1" }),
    secondaryKeywords: ["Formula 1", "F1", item.sourceName],
    category: `Clipping · ${item.impacto}`,
    coverImageUrl: item.imageUrl ?? "",
    sources: [{ label: item.sourceName, url: item.normalizedLink }],
    socialSnippets: {
      x: `${cleanTitle} — ${resumo.slice(0, 180)}`,
      newsletter: resumo,
    },
    usedAi: false,
    telemetry,
  };
}

/**
 * Summarizes each RSS item individually (1 LLM call per item, never combining items).
 */
export async function generateIndividualClippings(
  items: ClippingItem[],
  limit = 5
): Promise<IndividualClippingItem[]> {
  const selected = selectPriorityClippingItems(items, limit);
  if (selected.length === 0) return [];

  const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const output: IndividualClippingItem[] = [];

  for (const item of selected) {
    const startedAt = Date.now();
    if (!apiKey) {
      output.push(
        buildSingleDeterministicItem(item, {
          provider: "deterministic",
          model: "deterministic",
          usedFallback: true,
          errorCode: "missing_api_key",
          latencyMs: Date.now() - startedAt,
          inputTokens: 0,
          outputTokens: 0,
          totalTokens: 0,
        })
      );
      continue;
    }

    const prompt = [
      "Você é um editor-chefe de Fórmula 1 escrevendo em Português do Brasil no tom Pitwall Broadcast Noir (direto, técnico, sem emojis e sem símbolos de terminal como >_ // [ ] »).",
      "Formate nomes de pessoas no padrão INICIAL.SOBRENOME em maiúsculas (ex.: L.HAMILTON, M.VERSTAPPEN).",
      "Com base APENAS nesta única matéria abaixo, escreva um resumo de EXATAMENTE 2 frases em PT-BR sem copiar o texto original.",
      'Responda apenas JSON válido: {"resumo": string, "primary_keyword_en": string}',
      `Título: ${item.title}`,
      `Descrição: ${item.summary || "(sem descrição)"}`,
      `Link: ${item.normalizedLink}`,
    ].join("\n");

    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              responseMimeType: "application/json",
              temperature: 0.3,
            },
          }),
        }
      );

      if (!res.ok) {
        output.push(
          buildSingleDeterministicItem(item, {
            provider: "gemini",
            model,
            usedFallback: true,
            httpStatus: res.status,
            errorCode: res.status === 429 ? "rate_limit" : "http_error",
            latencyMs: Date.now() - startedAt,
            inputTokens: 0,
            outputTokens: 0,
            totalTokens: 0,
          })
        );
        continue;
      }

      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        usageMetadata?: Record<string, unknown>;
      };
      const usage = extractGeminiUsage(data);
      const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
      const parsed = rawText
        ? (JSON.parse(rawText) as { resumo?: string; primary_keyword_en?: string })
        : null;
      const resumo = parsed?.resumo ? sanitizeEditorialText(parsed.resumo.trim()) : "";

      if (!resumo) {
        output.push(
          buildSingleDeterministicItem(item, {
            provider: "gemini",
            model,
            usedFallback: true,
            httpStatus: res.status,
            errorCode: "empty_response",
            latencyMs: Date.now() - startedAt,
            ...usage,
          })
        );
        continue;
      }

      const id = makeClippingId(item.normalizedLink);
      const cleanTitle = sanitizeEditorialText(item.title.trim().slice(0, 220));
      const contentMd = [
        resumo,
        "",
        `Fonte: ${item.sourceName} · Impacto: ${item.impacto}`,
        `[Ler matéria original](${item.normalizedLink})`,
      ].join("\n");

      output.push({
        id,
        titulo_original: cleanTitle,
        resumo,
        link_original: item.normalizedLink,
        fonte: item.sourceName,
        data_publicacao: item.publishedAt,
        impacto: item.impacto,
        slug: `${slugify(cleanTitle)}-${id.slice(0, 6)}`,
        deck: resumo.slice(0, 240),
        contentMd,
        metaDescription: resumo.slice(0, 300),
        primaryKeyword: buildEnglishImageSearchQuery({
          primaryKeyword: (parsed?.primary_keyword_en || "Formula 1").trim(),
          title: cleanTitle,
        }),
        secondaryKeywords: ["Formula 1", "F1", item.sourceName],
        category: `Clipping · ${item.impacto}`,
        coverImageUrl: item.imageUrl ?? "",
        sources: [{ label: item.sourceName, url: item.normalizedLink }],
        socialSnippets: {
          x: `${cleanTitle} — ${resumo.slice(0, 180)}`,
          newsletter: resumo,
        },
        usedAi: true,
        telemetry: {
          provider: "gemini",
          model,
          usedFallback: false,
          httpStatus: res.status,
          latencyMs: Date.now() - startedAt,
          ...usage,
        },
      });
    } catch (err) {
      output.push(
        buildSingleDeterministicItem(item, {
          provider: "gemini",
          model,
          usedFallback: true,
          errorCode: err instanceof Error ? err.name : "exception",
          latencyMs: Date.now() - startedAt,
          inputTokens: 0,
          outputTokens: 0,
          totalTokens: 0,
        })
      );
    }
  }

  return output;
}
