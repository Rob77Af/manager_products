import { sanitizeEditorialText } from "./editorial-sanitizer";
import { extractGeminiUsage, type AiUsageTelemetry } from "@/lib/ai-metrics";
import { buildEnglishImageSearchQuery, buildEnglishVisualPrompt } from "@/lib/media/image-utils";

export interface VideoScene {
  startSec: number;
  endSec: number;
  narration: string;
  visualPrompt: string;
  imageSearchQuery?: string;
  onScreenText: string;
}

export interface ReporterProfile {
  id: "male" | "female";
  name: string;
  role: string;
  voiceName: string;
  stylePrompt: string;
}

export const TS1_REPORTERS: Record<"male" | "female", ReporterProfile> = {
  male: {
    id: "male",
    name: "R.VALENTE",
    role: "Âncora de Pitwall · TS1",
    voiceName: "Charon",
    stylePrompt:
      "Portuguese (Brazil), authoritative and analytical male Formula 1 broadcast anchor tone, steady journalistic pacing",
  },
  female: {
    id: "female",
    name: "C.MENDES",
    role: "Correspondente de Paddock · TS1",
    voiceName: "Aoede",
    stylePrompt:
      "Portuguese (Brazil), crisp and agile female Formula 1 paddock correspondent tone, energetic broadcast pacing",
  },
};

export interface GeneratedVideoKit {
  title: string;
  caption: string;
  scriptMd: string;
  scenes: VideoScene[];
  subtitlesSrt: string;
  audioDataUrl: string;
  hashtags: string[];
  reporterName: string;
  reporterGender: "male" | "female";
  usedAi: boolean;
  usedTts: boolean;
  telemetry: {
    script: AiUsageTelemetry;
    tts: AiUsageTelemetry;
  };
}

function formatSrtTime(totalSeconds: number): string {
  const sec = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const secs = sec % 60;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")},000`;
}

function buildSrtFromScenes(scenes: VideoScene[]): string {
  return scenes
    .map((scene, idx) => {
      const start = formatSrtTime(scene.startSec);
      const end = formatSrtTime(scene.endSec);
      const text = scene.onScreenText || scene.narration;
      return `${idx + 1}\n${start} --> ${end}\n${text}`;
    })
    .join("\n\n");
}

function pcmBase64ToWavDataUrl(pcmBase64: string, sampleRate = 24000): string {
  const pcmBuffer = Buffer.from(pcmBase64, "base64");
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = pcmBuffer.length;
  const header = Buffer.alloc(44);

  header.write("RIFF", 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write("data", 36);
  header.writeUInt32LE(dataSize, 40);

  const wavBuffer = Buffer.concat([header, pcmBuffer]);
  return `data:audio/wav;base64,${wavBuffer.toString("base64")}`;
}

function encodeInlineAudio(base64Data: string, mimeType?: string): string {
  const mime = (mimeType || "audio/wav").toLowerCase();
  if (mime.includes("pcm") || mime.includes("l16")) {
    return pcmBase64ToWavDataUrl(base64Data, 24000);
  }
  return `data:${mimeType || "audio/wav"};base64,${base64Data}`;
}

async function synthesizeNarrationTts(
  narrationText: string,
  apiKey: string,
  reporter: ReporterProfile
): Promise<{ audioDataUrl: string; telemetry: AiUsageTelemetry }> {
  const startedAt = Date.now();
  const ttsChars = narrationText.length;
  const model = "gemini-3.8-flash-tts";
  let lastStatus: number | null = null;
  let lastErrorCode: string | null = null;

  if (!apiKey) {
    return {
      audioDataUrl: "",
      telemetry: {
        provider: "deterministic",
        model,
        usedFallback: true,
        errorCode: "missing_api_key",
        latencyMs: Date.now() - startedAt,
        inputTokens: 0,
        outputTokens: 0,
        totalTokens: 0,
        ttsChars,
      },
    };
  }

  // Interactions API v1beta separa o estilo em speech_metadata.style para que o modelo
  // nunca leia instruções de voz em voz alta — apenas a narração literal em `text`.
  try {
    const interactionsRes = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/interactions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          model,
          input: [
            {
              type: "user_input",
              content: [
                {
                  type: "text",
                  text: narrationText,
                  annotations: [
                    {
                      type: "speech_metadata",
                      style: reporter.stylePrompt,
                    },
                  ],
                },
              ],
            },
          ],
          response_format: {
            type: "audio",
          },
          generation_config: {
            speech_config: [{ voice: reporter.voiceName }],
          },
        }),
      }
    );
    lastStatus = interactionsRes.status;

    if (interactionsRes.ok) {
      const data = (await interactionsRes.json()) as {
        output_audio?: { data?: string; mime_type?: string };
        steps?: Array<{
          type?: string;
          content?: Array<{ type?: string; data?: string; mime_type?: string }>;
        }>;
        outputs?: Array<{ type?: string; data?: string; mime_type?: string }>;
        usageMetadata?: Record<string, unknown>;
      };

      const stepAudio = data.steps
        ?.filter((s) => s.type === "model_output")
        .flatMap((s) => s.content ?? [])
        .find((c) => c.type === "audio" && c.data);
      const outputAudio = data.outputs?.find((o) => o.type === "audio" && o.data);
      const picked = stepAudio ?? outputAudio ?? data.output_audio;

      if (picked?.data) {
        const usage = extractGeminiUsage(data);
        return {
          audioDataUrl: encodeInlineAudio(picked.data, picked.mime_type),
          telemetry: {
            provider: "gemini",
            model,
            usedFallback: false,
            httpStatus: interactionsRes.status,
            latencyMs: Date.now() - startedAt,
            ...usage,
            ttsChars,
          },
        };
      }
      lastErrorCode = "empty_audio";
    } else {
      lastErrorCode = interactionsRes.status === 429 ? "rate_limit" : "http_error";
    }
  } catch (err) {
    lastErrorCode = err instanceof Error ? err.name : "exception";
    // Continua para fallback abaixo
  }

  // Fallback para generateContent clássico passando SOMENTE narrationText (zero direções no texto)
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash-tts:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: narrationText }],
            },
          ],
          generationConfig: {
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: reporter.voiceName },
              },
            },
          },
        }),
      }
    );
    lastStatus = res.status;

    if (!res.ok) {
      return {
        audioDataUrl: "",
        telemetry: {
          provider: "gemini",
          model,
          usedFallback: true,
          httpStatus: res.status,
          errorCode: res.status === 429 ? "rate_limit" : "http_error",
          latencyMs: Date.now() - startedAt,
          inputTokens: 0,
          outputTokens: 0,
          totalTokens: 0,
          ttsChars,
        },
      };
    }

    const data = (await res.json()) as {
      candidates?: Array<{
        content?: {
          parts?: Array<{
            inlineData?: { mimeType?: string; data?: string };
          }>;
        };
      }>;
      usageMetadata?: Record<string, unknown>;
    };
    const usage = extractGeminiUsage(data);

    const inline = data.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)?.inlineData;
    if (!inline?.data) {
      return {
        audioDataUrl: "",
        telemetry: {
          provider: "gemini",
          model,
          usedFallback: true,
          httpStatus: res.status,
          errorCode: "empty_audio",
          latencyMs: Date.now() - startedAt,
          ...usage,
          ttsChars,
        },
      };
    }

    return {
      audioDataUrl: encodeInlineAudio(inline.data, inline.mimeType),
      telemetry: {
        provider: "gemini",
        model,
        usedFallback: false,
        httpStatus: res.status,
        latencyMs: Date.now() - startedAt,
        ...usage,
        ttsChars,
      },
    };
  } catch (err) {
    return {
      audioDataUrl: "",
      telemetry: {
        provider: "gemini",
        model,
        usedFallback: true,
        httpStatus: lastStatus,
        errorCode: lastErrorCode ?? (err instanceof Error ? err.name : "exception"),
        latencyMs: Date.now() - startedAt,
        inputTokens: 0,
        outputTokens: 0,
        totalTokens: 0,
        ttsChars,
      },
    };
  }
}

export async function generateVideoKitFromBlog(input: {
  title: string;
  deck: string;
  contentMd: string;
  reporterGender?: "male" | "female";
}): Promise<GeneratedVideoKit> {
  const reporter = TS1_REPORTERS[input.reporterGender ?? "male"];
  const cleanTitle = sanitizeEditorialText(input.title);
  const cleanDeck = sanitizeEditorialText(input.deck);

  let scenes: VideoScene[] = [
    {
      startSec: 0,
      endSec: 4,
      narration: cleanTitle,
      visualPrompt: "Cinematic dark F1 pitwall broadcast shot, dramatic lighting, vertical 9:16",
      imageSearchQuery: buildEnglishImageSearchQuery({ title: cleanTitle }),
      onScreenText: cleanTitle.slice(0, 80),
    },
    {
      startSec: 4,
      endSec: 20,
      narration: cleanDeck || sanitizeEditorialText(input.contentMd.slice(0, 260)),
      visualPrompt: "Close-up Formula 1 telemetry screens and paddock garage, noir aesthetic, 9:16",
      imageSearchQuery: buildEnglishImageSearchQuery({ title: `${cleanTitle} paddock garage` }),
      onScreenText: (cleanDeck || cleanTitle).slice(0, 90),
    },
    {
      startSec: 20,
      endSec: 35,
      narration:
        "Os detalhes completos, fontes oficiais e impactos na temporada já estão no ar no Strategic Daily do TS1.",
      visualPrompt: "Formula 1 car speeding down pit straight at dusk, gold accents, vertical 9:16",
      imageSearchQuery: "Formula 1 race car track dusk",
      onScreenText: "Leia a matéria completa no Strategic Daily",
    },
  ];
  let caption = `${cleanTitle}\n\n${cleanDeck}\n\nAcompanhe a cobertura completa no Strategic Daily do TS1.`;
  let hashtags = ["#F1", "#Formula1", "#Shorts", "#TS1"];
  let usedAi = false;

  const apiKey = process.env.GEMINI_API_KEY?.trim() ?? "";
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-4-hydrogen";
  const scriptStartedAt = Date.now();
  let scriptTelemetry: AiUsageTelemetry = {
    provider: apiKey ? "gemini" : "deterministic",
    model: apiKey ? model : "deterministic",
    usedFallback: true,
    errorCode: apiKey ? null : "missing_api_key",
    latencyMs: 0,
    inputTokens: 0,
    outputTokens: 0,
    totalTokens: 0,
  };

  if (apiKey) {
    try {
      const prompt = [
        "Você é um roteirista de vídeos curtos verticais (9:16, 30 a 45 segundos) de Fórmula 1 para TikTok, YouTube Shorts e Reels.",
        "REGRAS OBRIGATÓRIAS:",
        "- Escreva em Português do Brasil direto, dinâmico, exclusivo para o público e sem emojis.",
        "- Na Cena 1, comece imediatamente com um gancho forte da notícia para prender a atenção do público; NUNCA inclua instruções de voz ou narração (como 'narre em português') dentro do texto falado.",
        "- Formate QUALQUER nome de pessoa no padrão MAIÚSCULO INICIAL.SOBRENOME (ex.: A.NEWEY, M.VERSTAPPEN, L.HAMILTON, J.WHEATLEY).",
        `- O vídeo será apresentado pelo repórter oficial ${reporter.name} (${reporter.role}). Inclua uma assinatura curta natural no fechamento.`,
        "- Crie entre 4 e 5 cenas sequenciais somando entre 30 e 45 segundos.",
        "- OBRIGATÓRIO: os campos 'visualPrompt' e 'imageSearchQuery' DEVEM ser escritos EXCLUSIVAMENTE EM INGLÊS (English). 'visualPrompt' deve ser uma descrição visual detalhada em inglês para geração/busca de imagem 9:16 sem texto; 'imageSearchQuery' deve ter de 3 a 6 palavras-chave objetivas em inglês para busca em bancos de imagens (ex.: 'Formula 1 Ferrari pit stop').",
        'Retorne JSON válido: {"caption": string, "hashtags": string[], "scenes": [{"startSec": number, "endSec": number, "narration": string, "visualPrompt": string, "imageSearchQuery": string, "onScreenText": string}]}',
        `Título: ${cleanTitle}`,
        `Deck: ${cleanDeck}`,
        `Matéria: ${sanitizeEditorialText(input.contentMd).slice(0, 2800)}`,
      ].join("\n\n");

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: "application/json", temperature: 0.4 },
          }),
        }
      );

      if (res.ok) {
        const data = (await res.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
          usageMetadata?: Record<string, unknown>;
        };
        const usage = extractGeminiUsage(data);
        const raw = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (raw) {
          const parsed = JSON.parse(raw) as {
            caption?: string;
            hashtags?: string[];
            scenes?: VideoScene[];
          };
          if (Array.isArray(parsed.scenes) && parsed.scenes.length >= 2) {
            scenes = parsed.scenes.map((s) => {
              const rawVisual = String(s.visualPrompt || "").trim();
              const rawSearch = String(s.imageSearchQuery || "").trim();
              return {
                startSec: Number(s.startSec) || 0,
                endSec: Number(s.endSec) || 8,
                narration: sanitizeEditorialText(String(s.narration || "")),
                visualPrompt: buildEnglishVisualPrompt({
                  visualPrompt: rawVisual,
                  title: cleanTitle,
                  aspectRatio: "9:16",
                }),
                imageSearchQuery: buildEnglishImageSearchQuery({
                  imageSearchQuery: rawSearch,
                  visualPrompt: rawVisual,
                  title: cleanTitle,
                }),
                onScreenText: sanitizeEditorialText(String(s.onScreenText || "")),
              };
            });
            usedAi = true;
          }
          if (parsed.caption) caption = sanitizeEditorialText(parsed.caption);
          if (Array.isArray(parsed.hashtags) && parsed.hashtags.length > 0) {
            hashtags = parsed.hashtags
              .filter((h) => typeof h === "string")
              .map((h) => (h.startsWith("#") ? h : `#${h}`))
              .slice(0, 10);
          }
        }
        scriptTelemetry = {
          provider: "gemini",
          model,
          usedFallback: !usedAi,
          httpStatus: res.status,
          errorCode: usedAi ? null : "invalid_json_shape",
          latencyMs: Date.now() - scriptStartedAt,
          ...usage,
        };
      } else {
        scriptTelemetry = {
          provider: "gemini",
          model,
          usedFallback: true,
          httpStatus: res.status,
          errorCode: res.status === 429 ? "rate_limit" : "http_error",
          latencyMs: Date.now() - scriptStartedAt,
          inputTokens: 0,
          outputTokens: 0,
          totalTokens: 0,
        };
      }
    } catch (err) {
      scriptTelemetry = {
        provider: "gemini",
        model,
        usedFallback: true,
        errorCode: err instanceof Error ? err.name : "exception",
        latencyMs: Date.now() - scriptStartedAt,
        inputTokens: 0,
        outputTokens: 0,
        totalTokens: 0,
      };
      // Usa fallback determinístico
    }
  }

  const fullNarration = scenes.map((s) => s.narration).join(" ");
  const scriptMd = scenes
    .map(
      (s, i) =>
        `### Cena ${i + 1} (${s.startSec}s–${s.endSec}s)\n**Texto na tela:** ${s.onScreenText}\n**Narração:** ${s.narration}\n**Visual (prompt):** ${s.visualPrompt}`
    )
    .join("\n\n");
  const subtitlesSrt = buildSrtFromScenes(scenes);
  const ttsResult = await synthesizeNarrationTts(fullNarration, apiKey, reporter);

  return {
    title: `Video Kit 9:16 (${reporter.name}): ${cleanTitle}`,
    caption,
    scriptMd,
    scenes,
    subtitlesSrt,
    audioDataUrl: ttsResult.audioDataUrl,
    hashtags,
    reporterName: reporter.name,
    reporterGender: reporter.id,
    usedAi,
    usedTts: Boolean(ttsResult.audioDataUrl),
    telemetry: {
      script: scriptTelemetry,
      tts: ttsResult.telemetry,
    },
  };
}

/** Re-synthesizes narration audio for edited subtitle/script text without regenerating the script. */
export async function resynthesizeVideoNarration(input: {
  narrationText: string;
  reporterGender: "male" | "female";
}): Promise<{
  audioDataUrl: string;
  reporterName: string;
  reporterGender: "male" | "female";
  telemetry: AiUsageTelemetry;
}> {
  const reporter = TS1_REPORTERS[input.reporterGender];
  const cleanNarration = sanitizeEditorialText(input.narrationText);
  const apiKey = process.env.GEMINI_API_KEY?.trim() ?? "";
  const result = await synthesizeNarrationTts(cleanNarration, apiKey, reporter);

  return {
    audioDataUrl: result.audioDataUrl,
    reporterName: reporter.name,
    reporterGender: reporter.id,
    telemetry: result.telemetry,
  };
}
