"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, isDatabaseConfigured } from "@/db";
import { auditLogs, blogPosts, projects, socialConnections, socialPosts } from "@/db/schema";
import { sanitizeEditorialText } from "@/services/content/editorial-sanitizer";
import {
  generateVideoKitFromBlog,
  resynthesizeVideoNarration,
} from "@/services/content/video-kit-generator";
import { publishSocialPost } from "@/services/social/publisher";
import { extractGeminiUsage, recordAiUsage, type AiUsageTelemetry } from "@/lib/ai-metrics";
import {
  TARGET_PLATFORM_PROFILES,
  type PostVideoOverrideConfig,
  type TargetPlatformProfileId,
  type VideoBrandKitConfig,
} from "@/lib/video-production";

const saveSocialSchema = z.object({
  id: z.string().uuid().optional(),
  projectId: z.string().uuid("Selecione um projeto"),
  blogPostId: z.string().uuid().optional().nullable(),
  platform: z.enum(["youtube", "tiktok", "instagram", "x"]),
  format: z.enum(["short", "video", "reel", "carousel", "thread", "post"]).default("post"),
  title: z.string().min(2, "Título obrigatório"),
  caption: z.string().optional(),
  scriptMd: z.string().optional(),
  hashtags: z.string().optional(),
  mediaUrl: z.string().optional(),
  publishedUrl: z.string().optional(),
  scheduledAt: z.string().optional(),
  status: z.enum(["idea", "draft", "scheduled", "published", "archived"]).default("draft"),
});

function parseHashtags(raw?: string): string[] {
  if (!raw) return [];
  return raw
    .split(/[,\s]+/)
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => (t.startsWith("#") ? t : `#${t}`))
    .slice(0, 15);
}

export async function saveSocialPostAction(input: z.infer<typeof saveSocialSchema>) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }
  const parsed = saveSocialSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const db = getDb();
  const now = new Date();
  const baseValues = {
    projectId: parsed.data.projectId,
    platform: parsed.data.platform,
    format: parsed.data.format,
    title: sanitizeEditorialText(parsed.data.title),
    caption: sanitizeEditorialText(parsed.data.caption ?? ""),
    scriptMd: sanitizeEditorialText(parsed.data.scriptMd ?? ""),
    hashtags: parseHashtags(parsed.data.hashtags),
    publishedUrl: parsed.data.publishedUrl?.trim() ?? "",
    status: parsed.data.status,
    scheduledAt: parsed.data.scheduledAt ? new Date(parsed.data.scheduledAt) : null,
    publishedAt: parsed.data.status === "published" ? now : null,
    updatedAt: now,
  };

  if (parsed.data.id) {
    await db
      .update(socialPosts)
      .set({
        ...baseValues,
        ...(parsed.data.blogPostId !== undefined
          ? { blogPostId: parsed.data.blogPostId }
          : {}),
        ...(parsed.data.mediaUrl !== undefined
          ? { mediaUrl: parsed.data.mediaUrl.trim() }
          : {}),
      })
      .where(eq(socialPosts.id, parsed.data.id));
  } else {
    await db.insert(socialPosts).values({
      ...baseValues,
      blogPostId: parsed.data.blogPostId ?? null,
      mediaUrl: parsed.data.mediaUrl?.trim() ?? "",
    });
  }

  revalidatePath("/social");
  revalidatePath("/graphic-studio");
  return { ok: true as const };
}

export async function updateSocialStatusAction(
  postId: string,
  status: "idea" | "draft" | "scheduled" | "published" | "archived"
) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }
  const db = getDb();
  await db
    .update(socialPosts)
    .set({
      status,
      publishedAt: status === "published" ? new Date() : undefined,
      updatedAt: new Date(),
    })
    .where(eq(socialPosts.id, postId));
  revalidatePath("/social");
  revalidatePath("/graphic-studio");
  return { ok: true as const };
}

export async function deleteSocialPostAction(postId: string) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }
  const db = getDb();
  const [deleted] = await db
    .delete(socialPosts)
    .where(eq(socialPosts.id, postId))
    .returning({ projectId: socialPosts.projectId });

  if (deleted) {
    const [proj] = await db
      .select({ metadata: projects.metadata })
      .from(projects)
      .where(eq(projects.id, deleted.projectId))
      .limit(1);
    const meta = (proj?.metadata ?? {}) as Record<string, unknown>;
    const existingConfigs =
      meta.videoPostConfigs && typeof meta.videoPostConfigs === "object"
        ? ({ ...meta.videoPostConfigs } as Record<string, unknown>)
        : null;
    if (existingConfigs && postId in existingConfigs) {
      delete existingConfigs[postId];
      await db
        .update(projects)
        .set({
          metadata: { ...meta, videoPostConfigs: existingConfigs },
          updatedAt: new Date(),
        })
        .where(eq(projects.id, deleted.projectId));
    }
  }

  revalidatePath("/social");
  revalidatePath("/graphic-studio");
  return { ok: true as const };
}

export async function generateSocialPackFromBlogAction(blogPostId: string) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }

  const db = getDb();
  const [post] = await db
    .select()
    .from(blogPosts)
    .where(eq(blogPosts.id, blogPostId))
    .limit(1);

  if (!post) {
    return { ok: false as const, error: "Matéria não encontrada." };
  }

  let tiktokScript = `[0-3s GANCHO]\n${post.title}\n\n[3-35s DESENVOLVIMENTO]\n${post.deck || post.contentMd.slice(0, 320)}\n\n[35-45s CTA]\nComente sua análise e acompanhe o Daily no TS1.`;
  let igCaption = `${post.title}\n\n${post.deck || post.contentMd.slice(0, 260)}\n\nLeia a análise completa no Daily.`;
  let xPost = `${post.title} — ${post.deck || post.contentMd.slice(0, 160)}`;

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-4-hydrogen";
  const aiStartedAt = Date.now();
  let usedAiPack = false;
  let aiTelemetry: AiUsageTelemetry = {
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
        "Com base na matéria de F1 abaixo, gere um JSON válido com 3 derivados sociais em Português do Brasil (use nomes no padrão A.NEWEY, M.VERSTAPPEN, L.HAMILTON; sem emojis):",
        '{"tiktok_script": string, "instagram_caption": string, "x_post": string}',
        `Título: ${post.title}`,
        `Resumo: ${post.deck}`,
        `Conteúdo: ${post.contentMd.slice(0, 2500)}`,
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
            tiktok_script?: string;
            instagram_caption?: string;
            x_post?: string;
          };
          if (parsed.tiktok_script) {
            tiktokScript = parsed.tiktok_script;
            usedAiPack = true;
          }
          if (parsed.instagram_caption) {
            igCaption = parsed.instagram_caption;
            usedAiPack = true;
          }
          if (parsed.x_post) {
            xPost = parsed.x_post;
            usedAiPack = true;
          }
        }
        aiTelemetry = {
          provider: "gemini",
          model,
          usedFallback: !usedAiPack,
          httpStatus: res.status,
          errorCode: usedAiPack ? null : "invalid_json_shape",
          latencyMs: Date.now() - aiStartedAt,
          ...usage,
        };
      } else {
        aiTelemetry = {
          provider: "gemini",
          model,
          usedFallback: true,
          httpStatus: res.status,
          errorCode: res.status === 429 ? "rate_limit" : "http_error",
          latencyMs: Date.now() - aiStartedAt,
          inputTokens: 0,
          outputTokens: 0,
          totalTokens: 0,
        };
      }
    } catch (err) {
      aiTelemetry = {
        provider: "gemini",
        model,
        usedFallback: true,
        errorCode: err instanceof Error ? err.name : "exception",
        latencyMs: Date.now() - aiStartedAt,
        inputTokens: 0,
        outputTokens: 0,
        totalTokens: 0,
      };
      // Fallback determinístico já preenchido
    }
  }

  const baseTitle = sanitizeEditorialText(post.title);
  await db.insert(socialPosts).values([
    {
      projectId: post.projectId,
      blogPostId: post.id,
      platform: "tiktok",
      format: "short",
      title: `Shorts/TikTok: ${baseTitle}`,
      caption: sanitizeEditorialText(post.deck || baseTitle),
      scriptMd: sanitizeEditorialText(tiktokScript),
      hashtags: ["#F1", "#Formula1", "#TS1"],
      status: "draft",
    },
    {
      projectId: post.projectId,
      blogPostId: post.id,
      platform: "instagram",
      format: "reel",
      title: `Instagram: ${baseTitle}`,
      caption: sanitizeEditorialText(igCaption),
      scriptMd: "",
      hashtags: ["#F1", "#Formula1", "#Motorsport", "#TS1"],
      status: "draft",
    },
    {
      projectId: post.projectId,
      blogPostId: post.id,
      platform: "x",
      format: "post",
      title: `X: ${baseTitle}`,
      caption: sanitizeEditorialText(xPost).slice(0, 280),
      scriptMd: "",
      hashtags: ["#F1", "#TS1"],
      status: "draft",
    },
  ]);

  await Promise.all([
    db.insert(auditLogs).values({
      projectId: post.projectId,
      source: "admin",
      action: "social_pack_generated",
      status: "ok",
      payload: { blogPostId: post.id, count: 3, usedAi: usedAiPack },
    }),
    recordAiUsage({
      projectId: post.projectId,
      source: "admin",
      feature: "social_pack",
      ...aiTelemetry,
      meta: { blogPostId: post.id },
    }),
  ]);

  revalidatePath("/social");
  return { ok: true as const, summary: "Social Pack criado (TikTok/Shorts, Instagram e X) em /social!" };
}

export async function generateVideoKitFromBlogAction(
  blogPostId: string,
  preferredVoice?: "male" | "female"
) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }

  const db = getDb();
  const [post] = await db
    .select()
    .from(blogPosts)
    .where(eq(blogPosts.id, blogPostId))
    .limit(1);

  if (!post) {
    return { ok: false as const, error: "Matéria não encontrada." };
  }

  let reporterGender: "male" | "female";
  if (preferredVoice === "male" || preferredVoice === "female") {
    reporterGender = preferredVoice;
  } else {
    const existingSocial = await db
      .select({ id: socialPosts.id, audioDataUrl: socialPosts.audioDataUrl })
      .from(socialPosts)
      .where(eq(socialPosts.projectId, post.projectId));
    const videoKitCount = existingSocial.filter((s) => Boolean(s.audioDataUrl)).length;
    reporterGender = videoKitCount % 2 === 0 ? "male" : "female";
  }

  const kit = await generateVideoKitFromBlog({
    title: post.title,
    deck: post.deck,
    contentMd: post.contentMd,
    reporterGender,
  });

  await db.insert(socialPosts).values({
    projectId: post.projectId,
    blogPostId: post.id,
    platform: "tiktok",
    format: "short",
    title: kit.title,
    caption: kit.caption,
    scriptMd: kit.scriptMd,
    hashtags: kit.hashtags,
    scenesJson: kit.scenes,
    subtitlesSrt: kit.subtitlesSrt,
    audioDataUrl: kit.audioDataUrl,
    status: "draft",
  });

  await Promise.all([
    db.insert(auditLogs).values({
      projectId: post.projectId,
      source: "admin",
      action: "video_kit_generated",
      status: "ok",
      payload: {
        blogPostId: post.id,
        scenesCount: kit.scenes.length,
        reporterName: kit.reporterName,
        reporterGender: kit.reporterGender,
        usedAi: kit.usedAi,
        usedTts: kit.usedTts,
      },
    }),
    recordAiUsage({
      projectId: post.projectId,
      source: "admin",
      feature: "video_kit_script",
      ...kit.telemetry.script,
      meta: { blogPostId: post.id, scenesCount: kit.scenes.length },
    }),
    recordAiUsage({
      projectId: post.projectId,
      source: "admin",
      feature: "video_kit_tts",
      ...kit.telemetry.tts,
      meta: { blogPostId: post.id, reporterName: kit.reporterName },
    }),
  ]);

  revalidatePath("/social");
  return {
    ok: true as const,
    summary: `Video Kit 9:16 (${kit.reporterName}) criado em /social (${kit.scenes.length} cenas${kit.usedTts ? " + áudio TTS PT-BR" : ""})!`,
  };
}

const MAX_SCENE_IMAGE_BYTES = 900_000;

export async function updateSceneImageAction(
  postId: string,
  sceneIndex: number,
  imageDataUrl: string
) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }
  if (imageDataUrl && !/^data:image\/(jpeg|png|webp);base64,/.test(imageDataUrl)) {
    return { ok: false as const, error: "Formato de imagem inválido (use JPG, PNG ou WEBP)." };
  }
  if (imageDataUrl.length > MAX_SCENE_IMAGE_BYTES) {
    return { ok: false as const, error: "Imagem muito grande mesmo após compressão." };
  }

  const db = getDb();
  const [post] = await db
    .select()
    .from(socialPosts)
    .where(eq(socialPosts.id, postId))
    .limit(1);

  if (!post) {
    return { ok: false as const, error: "Video Kit não encontrado." };
  }

  const scenes = Array.isArray(post.scenesJson) ? [...post.scenesJson] : [];
  if (sceneIndex < 0 || sceneIndex >= scenes.length) {
    return { ok: false as const, error: "Cena inválida." };
  }

  scenes[sceneIndex] = { ...scenes[sceneIndex], imageDataUrl: imageDataUrl || undefined };

  await db
    .update(socialPosts)
    .set({ scenesJson: scenes, updatedAt: new Date() })
    .where(eq(socialPosts.id, postId));

  revalidatePath("/social");
  revalidatePath("/graphic-studio");
  return { ok: true as const };
}

export async function saveSocialConnectionAction(input: {
  projectId: string;
  platform: "youtube" | "tiktok" | "instagram" | "x";
  accountLabel: string;
  webhookUrl: string;
  webhookSecret?: string;
  isActive: boolean;
}) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }
  if (!input.projectId) {
    return { ok: false as const, error: "Projeto inválido." };
  }
  if (input.webhookUrl.trim() && !/^https?:\/\//.test(input.webhookUrl.trim())) {
    return { ok: false as const, error: "Webhook URL deve começar com http:// ou https://" };
  }

  const db = getDb();
  const [existing] = await db
    .select()
    .from(socialConnections)
    .where(
      and(
        eq(socialConnections.projectId, input.projectId),
        eq(socialConnections.platform, input.platform)
      )
    )
    .limit(1);

  const values = {
    projectId: input.projectId,
    platform: input.platform,
    mode: "webhook" as const,
    accountLabel: input.accountLabel.trim(),
    webhookUrl: input.webhookUrl.trim(),
    webhookSecret: input.webhookSecret?.trim() ?? "",
    isActive: input.isActive,
    updatedAt: new Date(),
  };

  if (existing) {
    await db
      .update(socialConnections)
      .set(values)
      .where(eq(socialConnections.id, existing.id));
  } else {
    await db.insert(socialConnections).values(values);
  }

  revalidatePath("/social");
  revalidatePath("/graphic-studio");
  return { ok: true as const };
}

export async function publishSocialPostNowAction(postId: string) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }
  const result = await publishSocialPost(postId);
  revalidatePath("/social");
  if (!result.ok) {
    return { ok: false as const, error: result.error ?? "Erro ao publicar post." };
  }
  return { ok: true as const, publishedUrl: result.publishedUrl };
}

const DEFAULT_RENDER_WORKFLOW_URL =
  "https://github.com/Rob77Af/manager_products/actions/workflows/render-video.yml";

export async function triggerRenderVideoAction(postId: string) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }
  const db = getDb();
  const [post] = await db
    .select()
    .from(socialPosts)
    .where(eq(socialPosts.id, postId))
    .limit(1);

  if (!post) {
    return { ok: false as const, error: "Video Kit não encontrado." };
  }
  if (!post.audioDataUrl) {
    return { ok: false as const, error: "Este post não possui áudio TTS para renderizar." };
  }

  const token = process.env.GITHUB_WORKFLOW_TOKEN?.trim();
  const repo = process.env.GITHUB_WORKFLOW_REPO?.trim() || "Rob77Af/manager_products";
  const ref = process.env.GITHUB_WORKFLOW_REF?.trim() || "master";
  const workflowUrl = `https://github.com/${repo}/actions/workflows/render-video.yml`;

  if (!token) {
    return {
      ok: true as const,
      dispatched: false as const,
      postId: post.id,
      workflowUrl: DEFAULT_RENDER_WORKFLOW_URL,
    };
  }

  try {
    const res = await fetch(
      `https://api.github.com/repos/${repo}/actions/workflows/render-video.yml/dispatches`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/vnd.github+json",
          "X-GitHub-Api-Version": "2022-11-28",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ref,
          inputs: { social_post_id: post.id },
        }),
      }
    );

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      return {
        ok: false as const,
        error: `Falha ao disparar workflow no GitHub (${res.status}): ${errText.slice(0, 120)}`,
      };
    }

    await db.insert(auditLogs).values({
      projectId: post.projectId,
      source: "admin",
      action: "social_video_render_dispatched",
      status: "ok",
      payload: { postId: post.id, repo, ref },
    });

    revalidatePath("/social");
    return {
      ok: true as const,
      dispatched: true as const,
      postId: post.id,
      workflowUrl,
    };
  } catch (err) {
    return {
      ok: false as const,
      error: err instanceof Error ? err.message : "Erro de rede ao acionar GitHub Actions.",
    };
  }
}

/** Saves the project's default Video Brand Kit inside `projects.metadata.videoBrandKit`. */
export async function saveVideoBrandKitAction(
  projectId: string,
  brandKit: VideoBrandKitConfig
) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }

  const db = getDb();
  const [project] = await db
    .select({ id: projects.id, metadata: projects.metadata })
    .from(projects)
    .where(eq(projects.id, projectId))
    .limit(1);

  if (!project) {
    return { ok: false as const, error: "Projeto não encontrado." };
  }

  const currentMeta = (project.metadata ?? {}) as Record<string, unknown>;
  await db
    .update(projects)
    .set({
      metadata: {
        ...currentMeta,
        videoBrandKit: brandKit,
      },
      updatedAt: new Date(),
    })
    .where(eq(projects.id, projectId));

  await db.insert(auditLogs).values({
    projectId,
    source: "admin",
    action: "video_brand_kit_updated",
    status: "ok",
    payload: {
      defaultProfile: brandKit.defaultProfile,
      soundtrackEnabled: brandKit.soundtrack.enabled,
      tracksCount: brandKit.tracksLibrary.length,
    },
  });

  revalidatePath("/social");
  return { ok: true as const };
}

const MAX_CUSTOM_AUDIO_CHARS = 5_500_000;

/** Saves subtitle text/timings, custom uploaded audio (if any) and per-post video studio overrides. */
export async function savePostVideoStudioAction(input: {
  projectId: string;
  postId: string;
  subtitlesSrt: string;
  videoConfig: PostVideoOverrideConfig;
  customAudioDataUrl?: string;
}) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }
  if (input.customAudioDataUrl && input.customAudioDataUrl.length > MAX_CUSTOM_AUDIO_CHARS) {
    return {
      ok: false as const,
      error: "Áudio muito grande para salvar direto no banco (~4 MB máx). Use URL pública no R2.",
    };
  }

  const db = getDb();
  const [post] = await db
    .select()
    .from(socialPosts)
    .where(eq(socialPosts.id, input.postId))
    .limit(1);

  if (!post) {
    return { ok: false as const, error: "Video Kit não encontrado." };
  }

  const [project] = await db
    .select({ metadata: projects.metadata })
    .from(projects)
    .where(eq(projects.id, input.projectId))
    .limit(1);

  const currentMeta = (project?.metadata ?? {}) as Record<string, unknown>;
  const existingPostConfigs =
    currentMeta.videoPostConfigs && typeof currentMeta.videoPostConfigs === "object"
      ? ({ ...currentMeta.videoPostConfigs } as Record<string, PostVideoOverrideConfig>)
      : {};

  existingPostConfigs[input.postId] = input.videoConfig;

  const postUpdates: {
    subtitlesSrt: string;
    audioDataUrl?: string;
    updatedAt: Date;
  } = {
    subtitlesSrt: input.subtitlesSrt,
    updatedAt: new Date(),
  };

  if (input.customAudioDataUrl !== undefined) {
    postUpdates.audioDataUrl = input.customAudioDataUrl;
  }

  await Promise.all([
    db.update(socialPosts).set(postUpdates).where(eq(socialPosts.id, input.postId)),
    db
      .update(projects)
      .set({
        metadata: {
          ...currentMeta,
          videoPostConfigs: existingPostConfigs,
        },
        updatedAt: new Date(),
      })
      .where(eq(projects.id, input.projectId)),
  ]);

  revalidatePath("/social");
  return { ok: true as const };
}

/** Re-generates narration TTS audio for edited text and reporter voice inside Video Studio. */
export async function resynthesizePostAudioAction(input: {
  projectId: string;
  postId: string;
  narrationText: string;
  reporterGender: "male" | "female";
}) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }
  const cleanText = input.narrationText.trim();
  if (cleanText.length < 10) {
    return { ok: false as const, error: "Informe ao menos 10 caracteres de texto falado para gerar o TTS." };
  }

  const result = await resynthesizeVideoNarration({
    narrationText: cleanText,
    reporterGender: input.reporterGender,
  });

  const db = getDb();
  await recordAiUsage({
    projectId: input.projectId,
    source: "admin",
    feature: "video_kit_tts",
    ...result.telemetry,
    meta: { postId: input.postId, reporterName: result.reporterName, regenerated: true },
  });

  if (!result.audioDataUrl) {
    return {
      ok: false as const,
      error: "Não foi possível gerar o novo áudio TTS (verifique GEMINI_API_KEY ou limites da API).",
    };
  }

  await db
    .update(socialPosts)
    .set({
      audioDataUrl: result.audioDataUrl,
      updatedAt: new Date(),
    })
    .where(eq(socialPosts.id, input.postId));

  revalidatePath("/social");
  return {
    ok: true as const,
    audioDataUrl: result.audioDataUrl,
    reporterName: result.reporterName,
  };
}

/** Clones an existing Video Kit targeting another social platform/aspect profile with matching safe zones. */
export async function cloneVideoKitForPlatformAction(input: {
  postId: string;
  targetProfile: TargetPlatformProfileId;
}) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }

  const db = getDb();
  const [sourcePost] = await db
    .select()
    .from(socialPosts)
    .where(eq(socialPosts.id, input.postId))
    .limit(1);

  if (!sourcePost) {
    return { ok: false as const, error: "Video Kit original não encontrado." };
  }

  const profileMeta = TARGET_PLATFORM_PROFILES[input.targetProfile];
  if (!profileMeta) {
    return { ok: false as const, error: "Perfil de plataforma inválido." };
  }

  const [cloned] = await db
    .insert(socialPosts)
    .values({
      projectId: sourcePost.projectId,
      blogPostId: sourcePost.blogPostId,
      platform: profileMeta.platform,
      format: profileMeta.format,
      title: `[${profileMeta.label}] ${sourcePost.title.replace(/^\[[^\]]+\]\s*/, "")}`,
      caption: sourcePost.caption,
      scriptMd: sourcePost.scriptMd,
      hashtags: sourcePost.hashtags,
      scenesJson: sourcePost.scenesJson,
      subtitlesSrt: sourcePost.subtitlesSrt,
      audioDataUrl: sourcePost.audioDataUrl,
      mediaUrl: "",
      status: "draft",
    })
    .returning();

  const [project] = await db
    .select({ metadata: projects.metadata })
    .from(projects)
    .where(eq(projects.id, sourcePost.projectId))
    .limit(1);

  const currentMeta = (project?.metadata ?? {}) as Record<string, unknown>;
  const existingPostConfigs =
    currentMeta.videoPostConfigs && typeof currentMeta.videoPostConfigs === "object"
      ? ({ ...currentMeta.videoPostConfigs } as Record<string, PostVideoOverrideConfig>)
      : {};
  const sourceOverride = existingPostConfigs[sourcePost.id] ?? {};

  existingPostConfigs[cloned.id] = {
    ...sourceOverride,
    targetProfile: input.targetProfile,
    subtitles: {
      ...(sourceOverride.subtitles ?? {}),
      marginV: profileMeta.safeZone.recommendedMarginV,
    },
  };

  await db
    .update(projects)
    .set({
      metadata: {
        ...currentMeta,
        videoPostConfigs: existingPostConfigs,
      },
      updatedAt: new Date(),
    })
    .where(eq(projects.id, sourcePost.projectId));

  revalidatePath("/social");
  return { ok: true as const, postId: cloned.id, label: profileMeta.label };
}
