"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { auditLogs, projects } from "@/db/schema";
import {
  DEFAULT_DAILY_SUBTITLE,
  sanitizeDailyLayoutConfig,
  type DailyLayoutConfig,
} from "@/lib/daily-layout";

export async function saveDailyLayoutAction(input: {
  projectId: string;
  layout: DailyLayoutConfig;
}) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }

  if (!input.projectId) {
    return { ok: false as const, error: "Projeto inválido." };
  }

  const db = getDb();
  const [project] = await db
    .select()
    .from(projects)
    .where(eq(projects.id, input.projectId))
    .limit(1);

  if (!project) {
    return { ok: false as const, error: "Projeto não encontrado." };
  }

  const now = new Date();
  const sanitized = sanitizeDailyLayoutConfig({
    ...input.layout,
    updatedAt: now.toISOString(),
  });

  const nextMetadata: Record<string, unknown> = {
    ...(project.metadata ?? {}),
    dailyLayout: sanitized,
  };

  await db
    .update(projects)
    .set({ metadata: nextMetadata, updatedAt: now })
    .where(eq(projects.id, project.id));

  await db.insert(auditLogs).values({
    projectId: project.id,
    source: "admin",
    action: "daily_layout_updated",
    status: "ok",
    payload: {
      assignedSlots: Object.values(sanitized.slots).filter(Boolean).length,
      hiddenCount: sanitized.hiddenPostIds.length,
      editionDate: sanitized.editionDate || "auto",
    },
  });

  revalidatePath("/daily-layout");
  revalidatePath("/blog");
  revalidatePath("/");
  return { ok: true as const, layout: sanitized };
}

export async function resetDailyLayoutAction(projectId: string) {
  return saveDailyLayoutAction({
    projectId,
    layout: {
      editionSubtitle: DEFAULT_DAILY_SUBTITLE,
      editionDate: "",
      slots: {},
      hiddenPostIds: [],
    },
  });
}
