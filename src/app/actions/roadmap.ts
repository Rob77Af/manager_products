"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, isDatabaseConfigured } from "@/db";
import { auditLogs, roadmapTriage, tasks } from "@/db/schema";
import type { ProviderId } from "@/lib/ai/catalogs";
import {
  classifyRequestWithFreeAI,
  type ClassifyRequestResult,
} from "@/lib/ai/triage-classifier.server";
import {
  ROADMAP_TAG_IDS,
  applyTagToTitle,
  parseTaggedTitle,
  type RoadmapTagId,
} from "@/lib/roadmap-tags";

const tagModeSchema = z.enum(["auto", "none", ...ROADMAP_TAG_IDS]).default("auto");
const providerIdSchema = z.enum(["nvidia", "openrouter"]).optional();

const optionalProjectIdSchema = z
  .union([z.string().uuid("Selecione um projeto válido"), z.literal(""), z.null()])
  .optional()
  .transform((val) => (val && val.trim().length > 0 ? val : null));

const createTaskSchema = z.object({
  projectId: optionalProjectIdSchema,
  title: z.string().min(2, "Título deve ter pelo menos 2 caracteres"),
  description: z.string().optional(),
  scheduledDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida (YYYY-MM-DD)"),
  priority: z.enum(["low", "medium", "high"]).default("medium"),
  status: z.enum(["todo", "in_progress", "done"]).default("todo"),
  tag: tagModeSchema.optional(),
  providerId: providerIdSchema,
  model: z.string().optional(),
});

async function resolveTaggedTitle(params: {
  title: string;
  details?: string | null;
  tagMode?: "auto" | "none" | RoadmapTagId;
  providerId?: ProviderId;
  model?: string;
}): Promise<{ finalTitle: string; classification?: ClassifyRequestResult }> {
  const mode = params.tagMode ?? "auto";
  if (mode === "none") {
    return { finalTitle: parseTaggedTitle(params.title.trim()).cleanTitle };
  }
  if (mode !== "auto") {
    return { finalTitle: applyTagToTitle(params.title, mode) };
  }

  const existing = parseTaggedTitle(params.title);
  if (existing.tag) {
    return { finalTitle: applyTagToTitle(existing.cleanTitle, existing.tag.id) };
  }

  const classification = await classifyRequestWithFreeAI({
    title: params.title,
    details: params.details,
    providerId: params.providerId,
    model: params.model,
  });

  return {
    finalTitle: applyTagToTitle(params.title, classification.tag.id),
    classification,
  };
}

export async function createTaskAction(input: z.input<typeof createTaskSchema>) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }
  const parsed = createTaskSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const { finalTitle, classification } = await resolveTaggedTitle({
    title: parsed.data.title,
    details: parsed.data.description,
    tagMode: parsed.data.tag,
    providerId: parsed.data.providerId,
    model: parsed.data.model,
  });

  const db = getDb();
  const [created] = await db
    .insert(tasks)
    .values({
      projectId: parsed.data.projectId,
      title: finalTitle,
      description: parsed.data.description || null,
      scheduledDate: parsed.data.scheduledDate,
      priority: parsed.data.priority,
      status: parsed.data.status,
    })
    .returning();

  await db.insert(auditLogs).values({
    projectId: parsed.data.projectId,
    source: "admin",
    action: "roadmap_task_created",
    status: "ok",
    payload: {
      taskId: created.id,
      title: created.title,
      aiTag: classification?.tag.id ?? null,
      aiSource: classification?.source ?? null,
    },
  });

  revalidatePath("/roadmap");
  revalidatePath("/");
  return { ok: true as const, task: created, classification };
}

export async function updateTaskStatusAction(
  taskId: string,
  status: "todo" | "in_progress" | "done"
) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }
  const db = getDb();
  await db
    .update(tasks)
    .set({ status, updatedAt: new Date() })
    .where(eq(tasks.id, taskId));
  revalidatePath("/roadmap");
  revalidatePath("/");
  return { ok: true as const };
}

export async function deleteTaskAction(taskId: string) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }
  const db = getDb();
  await db.delete(tasks).where(eq(tasks.id, taskId));
  revalidatePath("/roadmap");
  revalidatePath("/");
  return { ok: true as const };
}

export async function createTriageItemAction(input: {
  projectId?: string | null;
  title: string;
  notes?: string;
  priority: "low" | "medium" | "high";
  tag?: "auto" | "none" | RoadmapTagId;
  providerId?: ProviderId;
  model?: string;
}) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }
  if (!input.title.trim()) {
    return { ok: false as const, error: "Título é obrigatório." };
  }

  const normalizedProjectId = optionalProjectIdSchema.safeParse(input.projectId ?? null);
  if (!normalizedProjectId.success) {
    return { ok: false as const, error: "Projeto selecionado inválido." };
  }

  const { finalTitle, classification } = await resolveTaggedTitle({
    title: input.title,
    details: input.notes,
    tagMode: input.tag,
    providerId: input.providerId,
    model: input.model,
  });

  const db = getDb();
  const [created] = await db
    .insert(roadmapTriage)
    .values({
      projectId: normalizedProjectId.data,
      title: finalTitle,
      notes: input.notes?.trim() || null,
      priority: input.priority,
    })
    .returning();

  revalidatePath("/roadmap");
  revalidatePath("/");
  return { ok: true as const, item: created, classification };
}

export async function previewClassifyRoadmapAction(input: {
  title: string;
  details?: string;
  providerId?: ProviderId;
  model?: string;
}) {
  if (!input.title.trim()) {
    return { ok: false as const, error: "Digite um título para a IA analisar." };
  }
  const classification = await classifyRequestWithFreeAI({
    title: input.title,
    details: input.details,
    providerId: input.providerId,
    model: input.model,
  });
  return { ok: true as const, classification };
}

export async function reclassifyRoadmapItemAction(input: {
  kind: "task" | "triage";
  id: string;
  providerId?: ProviderId;
  model?: string;
}) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }

  const db = getDb();

  if (input.kind === "triage") {
    const [item] = await db
      .select()
      .from(roadmapTriage)
      .where(eq(roadmapTriage.id, input.id))
      .limit(1);

    if (!item) {
      return { ok: false as const, error: "Item de triagem não encontrado." };
    }

    const { cleanTitle } = parseTaggedTitle(item.title);
    const classification = await classifyRequestWithFreeAI({
      title: cleanTitle,
      details: item.notes,
      providerId: input.providerId,
      model: input.model,
    });
    const nextTitle = applyTagToTitle(cleanTitle, classification.tag.id);

    await db
      .update(roadmapTriage)
      .set({ title: nextTitle, updatedAt: new Date() })
      .where(eq(roadmapTriage.id, item.id));

    revalidatePath("/roadmap");
    return { ok: true as const, classification, title: nextTitle };
  }

  const [task] = await db
    .select()
    .from(tasks)
    .where(eq(tasks.id, input.id))
    .limit(1);

  if (!task) {
    return { ok: false as const, error: "Tarefa não encontrada." };
  }

  const { cleanTitle } = parseTaggedTitle(task.title);
  const classification = await classifyRequestWithFreeAI({
    title: cleanTitle,
    details: task.description,
    providerId: input.providerId,
    model: input.model,
  });
  const nextTitle = applyTagToTitle(cleanTitle, classification.tag.id);

  await db
    .update(tasks)
    .set({ title: nextTitle, updatedAt: new Date() })
    .where(eq(tasks.id, task.id));

  revalidatePath("/roadmap");
  return { ok: true as const, classification, title: nextTitle };
}

export async function promoteTriageItemAction(triageId: string) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }
  const db = getDb();
  const [item] = await db
    .select()
    .from(roadmapTriage)
    .where(eq(roadmapTriage.id, triageId))
    .limit(1);

  if (!item) {
    return { ok: false as const, error: "Item de triagem não encontrado." };
  }

  const today = new Date().toISOString().slice(0, 10);
  const [task] = await db
    .insert(tasks)
    .values({
      projectId: item.projectId,
      title: item.title,
      description: item.notes,
      scheduledDate: today,
      priority: item.priority,
      status: "todo",
    })
    .returning();

  await db
    .update(roadmapTriage)
    .set({ status: "promoted", promotedTaskId: task.id, updatedAt: new Date() })
    .where(eq(roadmapTriage.id, item.id));

  revalidatePath("/roadmap");
  revalidatePath("/");
  return { ok: true as const, task };
}

export async function dismissTriageItemAction(triageId: string) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }
  const db = getDb();
  await db
    .update(roadmapTriage)
    .set({ status: "dismissed", updatedAt: new Date() })
    .where(eq(roadmapTriage.id, triageId));
  revalidatePath("/roadmap");
  revalidatePath("/");
  return { ok: true as const };
}
