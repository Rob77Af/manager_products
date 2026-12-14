"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, isDatabaseConfigured } from "@/db";
import { auditLogs, socialPosts, type ScriptSceneItem } from "@/db/schema";
import { sanitizeEditorialText } from "@/services/content/editorial-sanitizer";

const sceneLayoutTemplateSchema = z.enum([
  "full",
  "split-left",
  "split-right",
  "lower-third",
  "headline-card",
]);

const sceneInputSchema = z.object({
  durationSec: z.number().min(2).max(600).default(10),
  sceneTitle: z.string().max(120).optional().default(""),
  location: z.string().max(160).optional().default(""),
  characters: z.string().max(200).optional().default(""),
  shotType: z.string().max(100).optional().default(""),
  layoutTemplate: sceneLayoutTemplateSchema.optional().default("full"),
  layoutNotes: z.string().max(400).optional().default(""),
  narration: z.string().max(2000).optional().default(""),
  onScreenText: z.string().max(200).optional().default(""),
  visualPrompt: z.string().max(1000).optional().default(""),
  imageDataUrl: z.string().optional(),
});

const saveScriptSchema = z.object({
  id: z.string().uuid().optional(),
  projectId: z.string().uuid("Selecione um projeto"),
  title: z.string().trim().min(2, "Título obrigatório").max(200),
  synopsis: z.string().max(1000).optional().default(""),
  platform: z.enum(["youtube", "tiktok", "instagram", "x"]).default("youtube"),
  format: z
    .enum(["short", "video", "reel", "carousel", "thread", "post"])
    .default("video"),
  status: z
    .enum(["idea", "draft", "scheduled", "published", "archived"])
    .default("draft"),
  tags: z.string().optional().default(""),
  scriptMd: z.string().optional().default(""),
  scenes: z.array(sceneInputSchema).default([]),
});

function parseTags(raw: string): string[] {
  const parsed = raw
    .split(/[,\s]+/)
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => (t.startsWith("#") ? t : `#${t}`))
    .slice(0, 15);
  return parsed.length > 0 ? parsed : ["#roteiro", "#TS1"];
}

export async function saveScriptAction(input: z.infer<typeof saveScriptSchema>) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }

  const parsed = saveScriptSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "Dados do roteiro inválidos.",
    };
  }

  const db = getDb();
  const now = new Date();

  let existingScenes: ScriptSceneItem[] = [];
  if (parsed.data.id) {
    const [existing] = await db
      .select({ scenesJson: socialPosts.scenesJson })
      .from(socialPosts)
      .where(eq(socialPosts.id, parsed.data.id))
      .limit(1);
    if (existing && Array.isArray(existing.scenesJson)) {
      existingScenes = existing.scenesJson;
    }
  }

  let cursorSec = 0;
  const normalizedScenes: ScriptSceneItem[] = parsed.data.scenes.map((scene, idx) => {
    const duration = Math.max(2, Math.min(600, Math.round(scene.durationSec || 10)));
    const startSec = cursorSec;
    const endSec = cursorSec + duration;
    cursorSec = endSec;

    const preservedImage =
      typeof scene.imageDataUrl === "string"
        ? scene.imageDataUrl.trim() || undefined
        : existingScenes[idx]?.imageDataUrl;

    return {
      startSec,
      endSec,
      sceneTitle: sanitizeEditorialText(scene.sceneTitle ?? ""),
      location: sanitizeEditorialText(scene.location ?? ""),
      characters: sanitizeEditorialText(scene.characters ?? ""),
      shotType: sanitizeEditorialText(scene.shotType ?? ""),
      layoutTemplate: scene.layoutTemplate ?? "full",
      layoutNotes: sanitizeEditorialText(scene.layoutNotes ?? ""),
      narration: sanitizeEditorialText(scene.narration ?? ""),
      onScreenText: sanitizeEditorialText(scene.onScreenText ?? ""),
      visualPrompt: sanitizeEditorialText(scene.visualPrompt ?? ""),
      imageDataUrl: preservedImage,
    };
  });

  const values = {
    projectId: parsed.data.projectId,
    platform: parsed.data.platform,
    format: parsed.data.format,
    title: sanitizeEditorialText(parsed.data.title),
    caption: sanitizeEditorialText(parsed.data.synopsis ?? ""),
    scriptMd: sanitizeEditorialText(parsed.data.scriptMd ?? ""),
    hashtags: parseTags(parsed.data.tags ?? ""),
    scenesJson: normalizedScenes,
    status: parsed.data.status,
    updatedAt: now,
  };

  try {
    let savedId = parsed.data.id;
    if (savedId) {
      await db.update(socialPosts).set(values).where(eq(socialPosts.id, savedId));
    } else {
      const [created] = await db
        .insert(socialPosts)
        .values(values)
        .returning({ id: socialPosts.id });
      savedId = created.id;
    }

    await db.insert(auditLogs).values({
      projectId: parsed.data.projectId,
      source: "admin",
      action: parsed.data.id ? "script_updated" : "script_created",
      status: "ok",
      payload: {
        scriptId: savedId,
        scenesCount: normalizedScenes.length,
        totalDurationSec: cursorSec,
      },
    });

    revalidatePath("/scripts");
    revalidatePath("/social");
    revalidatePath("/graphic-studio");
    revalidatePath("/");
    return { ok: true as const, id: savedId };
  } catch (err) {
    return {
      ok: false as const,
      error: err instanceof Error ? err.message : "Erro ao salvar roteiro.",
    };
  }
}

export async function duplicateScriptAction(scriptId: string) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }

  const db = getDb();
  const [source] = await db
    .select()
    .from(socialPosts)
    .where(eq(socialPosts.id, scriptId))
    .limit(1);

  if (!source) {
    return { ok: false as const, error: "Roteiro não encontrado." };
  }

  const [created] = await db
    .insert(socialPosts)
    .values({
      projectId: source.projectId,
      blogPostId: source.blogPostId,
      platform: source.platform,
      format: source.format,
      title: `${source.title} (Cópia)`,
      caption: source.caption,
      scriptMd: source.scriptMd,
      hashtags: source.hashtags,
      scenesJson: Array.isArray(source.scenesJson) ? source.scenesJson : [],
      status: "draft",
      updatedAt: new Date(),
    })
    .returning({ id: socialPosts.id });

  revalidatePath("/scripts");
  revalidatePath("/social");
  revalidatePath("/graphic-studio");
  return { ok: true as const, id: created.id };
}

export async function deleteScriptAction(scriptId: string) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }

  const db = getDb();
  await db.delete(socialPosts).where(eq(socialPosts.id, scriptId));
  revalidatePath("/scripts");
  revalidatePath("/social");
  revalidatePath("/graphic-studio");
  revalidatePath("/");
  return { ok: true as const };
}
