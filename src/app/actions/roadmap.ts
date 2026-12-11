"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, isDatabaseConfigured } from "@/db";
import { auditLogs, roadmapTriage, tasks } from "@/db/schema";

const createTaskSchema = z.object({
  projectId: z.string().uuid("Selecione um projeto válido"),
  title: z.string().min(2, "Título deve ter pelo menos 2 caracteres"),
  description: z.string().optional(),
  scheduledDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida (YYYY-MM-DD)"),
  priority: z.enum(["low", "medium", "high"]).default("medium"),
  status: z.enum(["todo", "in_progress", "done"]).default("todo"),
});

export async function createTaskAction(input: z.infer<typeof createTaskSchema>) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }
  const parsed = createTaskSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const db = getDb();
  const [created] = await db
    .insert(tasks)
    .values({
      projectId: parsed.data.projectId,
      title: parsed.data.title,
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
    payload: { taskId: created.id, title: created.title },
  });

  revalidatePath("/roadmap");
  revalidatePath("/");
  return { ok: true as const, task: created };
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
  return { ok: true as const };
}

export async function deleteTaskAction(taskId: string) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }
  const db = getDb();
  await db.delete(tasks).where(eq(tasks.id, taskId));
  revalidatePath("/roadmap");
  return { ok: true as const };
}

export async function createTriageItemAction(input: {
  projectId: string;
  title: string;
  notes?: string;
  priority: "low" | "medium" | "high";
}) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }
  if (!input.projectId || !input.title.trim()) {
    return { ok: false as const, error: "Projeto e título são obrigatórios." };
  }

  const db = getDb();
  const [created] = await db
    .insert(roadmapTriage)
    .values({
      projectId: input.projectId,
      title: input.title.trim(),
      notes: input.notes?.trim() || null,
      priority: input.priority,
    })
    .returning();

  revalidatePath("/roadmap");
  return { ok: true as const, item: created };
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
  return { ok: true as const };
}
