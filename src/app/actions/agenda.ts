"use server";

import { revalidatePath } from "next/cache";
import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { getDb, isDatabaseConfigured } from "@/db";
import { workAgendaEntries } from "@/db/schema";
import { runMorningBriefing } from "@/services/automation/morning-briefing";

const optionalProjectIdSchema = z
  .union([z.string().uuid("Selecione um projeto válido"), z.literal(""), z.null()])
  .optional()
  .transform((val) => (val && val.trim().length > 0 ? val : null));

const saveAgendaSchema = z.object({
  entryId: z.string().uuid().optional(),
  projectId: optionalProjectIdSchema,
  workDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida (YYYY-MM-DD)"),
  title: z.string().min(2, "Título obrigatório"),
  summary: z.string().optional(),
  notes: z.string().optional(),
  commitsCount: z.number().int().min(0).default(0),
});

export async function saveAgendaEntryAction(input: z.input<typeof saveAgendaSchema>) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }
  const parsed = saveAgendaSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const db = getDb();
  const projectCondition = parsed.data.projectId
    ? eq(workAgendaEntries.projectId, parsed.data.projectId)
    : isNull(workAgendaEntries.projectId);

  const [existing] = parsed.data.entryId
    ? await db
        .select()
        .from(workAgendaEntries)
        .where(eq(workAgendaEntries.id, parsed.data.entryId))
        .limit(1)
    : await db
        .select()
        .from(workAgendaEntries)
        .where(and(projectCondition, eq(workAgendaEntries.workDate, parsed.data.workDate)))
        .limit(1);

  const values = {
    projectId: parsed.data.projectId,
    workDate: parsed.data.workDate,
    title: parsed.data.title.trim(),
    summary: parsed.data.summary?.trim() ?? "",
    notes: parsed.data.notes?.trim() ?? "",
    commitsCount: parsed.data.commitsCount,
    source: "manual",
    updatedAt: new Date(),
  };

  if (existing) {
    await db
      .update(workAgendaEntries)
      .set(values)
      .where(eq(workAgendaEntries.id, existing.id));
  } else {
    await db.insert(workAgendaEntries).values(values);
  }

  revalidatePath("/agenda");
  revalidatePath("/");
  return { ok: true as const };
}

export async function deleteAgendaEntryAction(id: string) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }
  const db = getDb();
  await db.delete(workAgendaEntries).where(eq(workAgendaEntries.id, id));
  revalidatePath("/agenda");
  revalidatePath("/");
  return { ok: true as const };
}

export async function runMorningBriefingAction() {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }
  try {
    const report = await runMorningBriefing();
    revalidatePath("/agenda");
    revalidatePath("/logs");
    revalidatePath("/");
    return {
      ok: true as const,
      summary: `Briefing matinal gerado (${report.workDate}) para ${report.projectsProcessed} projeto(s).`,
    };
  } catch (err) {
    return {
      ok: false as const,
      error: err instanceof Error ? err.message : "Erro ao gerar briefing matinal.",
    };
  }
}
