"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, isDatabaseConfigured } from "@/db";
import { apiKeys, auditLogs, projects } from "@/db/schema";
import { generateApiKey } from "@/lib/api-key";
import { ALL_MODULE_IDS, type ProjectModuleId } from "@/lib/project-modules";
import type { ProjectQuickLink } from "@/lib/project-links";
import { runAndPersistHealthCheck } from "@/services/connectors/base-connector";
import { getConnectorForProject } from "@/services/connectors/registry";

const moduleIdSchema = z.enum([
  "roadmap",
  "agenda",
  "scripts",
  "daily-layout",
  "graphic-studio",
  "blog",
  "social",
]);

const createProjectSchema = z
  .object({
    name: z.string().min(2, "Nome deve ter pelo menos 2 caracteres"),
    slug: z
      .string()
      .min(2)
      .regex(/^[a-z0-9-]+$/, "Slug deve conter apenas letras minúsculas, números e hífens"),
    projectType: z.enum(["app", "content"]).default("app"),
    description: z.string().optional(),
    baseUrl: z.string().optional().default(""),
    healthEndpoint: z.string().optional().default("/api/health"),
    enabledModules: z.array(moduleIdSchema).optional(),
  })
  .superRefine((val, ctx) => {
    const trimmed = val.baseUrl.trim();
    if (val.projectType === "app" && !trimmed) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["baseUrl"],
        message: "Informe uma URL Base para projetos de App/Produto.",
      });
      return;
    }
    if (trimmed) {
      try {
        const parsedUrl = new URL(trimmed);
        if (!["http:", "https:"].includes(parsedUrl.protocol)) {
          throw new Error("protocol");
        }
      } catch {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["baseUrl"],
          message: "Informe uma URL válida (ex: https://meu-app.vercel.app)",
        });
      }
    }
  });

export async function createProjectAction(input: z.infer<typeof createProjectSchema>) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }

  const parsed = createProjectSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "Dados inválidos.",
    };
  }

  try {
    const db = getDb();
    const cleanBaseUrl = parsed.data.baseUrl.trim().replace(/\/+$/, "");
    const cleanHealth =
      parsed.data.projectType === "content" && !cleanBaseUrl
        ? ""
        : parsed.data.healthEndpoint.trim() || "/api/health";

    const [created] = await db
      .insert(projects)
      .values({
        name: parsed.data.name.trim(),
        slug: parsed.data.slug.trim(),
        description: parsed.data.description?.trim() || null,
        baseUrl: cleanBaseUrl,
        healthEndpoint: cleanHealth,
        metadata: {
          projectType: parsed.data.projectType,
          enabledModules: parsed.data.enabledModules ?? ALL_MODULE_IDS,
        },
      })
      .returning();

    await db.insert(auditLogs).values({
      projectId: created.id,
      source: "admin",
      action: "project_created",
      status: "ok",
      payload: { slug: created.slug, baseUrl: created.baseUrl },
    });

    revalidatePath("/");
    revalidatePath("/projects");
    revalidatePath("/api-keys");
    revalidatePath("/logs");
    return { ok: true as const, project: created };
  } catch (err) {
    return {
      ok: false as const,
      error: err instanceof Error ? err.message : "Erro ao criar projeto.",
    };
  }
}

export async function deleteProjectAction(projectId: string) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }

  const db = getDb();
  await db.delete(projects).where(eq(projects.id, projectId));
  revalidatePath("/");
  revalidatePath("/projects");
  revalidatePath("/api-keys");
  revalidatePath("/logs");
  return { ok: true as const };
}

export async function pingProjectAction(projectId: string) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }

  const db = getDb();
  const [project] = await db
    .select()
    .from(projects)
    .where(eq(projects.id, projectId))
    .limit(1);

  if (!project) {
    return { ok: false as const, error: "Projeto não encontrado." };
  }

  if (!project.baseUrl?.trim()) {
    return {
      ok: false as const,
      error: "Este projeto não possui URL configurada para Health Check.",
    };
  }

  const connector = getConnectorForProject(project);
  const result = await runAndPersistHealthCheck(project, connector);

  revalidatePath("/");
  revalidatePath("/projects");
  revalidatePath("/logs");
  return { ok: true as const, result };
}

export async function createApiKeyAction(input: {
  projectId: string;
  name: string;
  scopes: string[];
}) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }

  if (!input.projectId || !input.name.trim()) {
    return { ok: false as const, error: "Selecione um projeto e informe um nome." };
  }

  const { rawKey, keyPrefix, keyHash } = generateApiKey();
  const db = getDb();

  const [created] = await db
    .insert(apiKeys)
    .values({
      projectId: input.projectId,
      name: input.name.trim(),
      keyPrefix,
      keyHash,
      scopes: input.scopes.length > 0 ? input.scopes : ["read", "write"],
    })
    .returning();

  await db.insert(auditLogs).values({
    projectId: input.projectId,
    source: "admin",
    action: "api_key_created",
    status: "ok",
    payload: { keyId: created.id, keyPrefix, name: created.name },
  });

  revalidatePath("/");
  revalidatePath("/api-keys");
  revalidatePath("/logs");
  return { ok: true as const, rawKey, apiKey: created };
}

export async function revokeApiKeyAction(keyId: string) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }

  const db = getDb();
  const [updated] = await db
    .update(apiKeys)
    .set({ revokedAt: new Date() })
    .where(eq(apiKeys.id, keyId))
    .returning();

  if (updated) {
    await db.insert(auditLogs).values({
      projectId: updated.projectId,
      source: "admin",
      action: "api_key_revoked",
      status: "ok",
      payload: { keyId: updated.id, keyPrefix: updated.keyPrefix },
    });
  }

  revalidatePath("/");
  revalidatePath("/api-keys");
  revalidatePath("/logs");
  return { ok: true as const };
}

export async function updateProjectModulesAction(
  projectId: string,
  enabledModules: ProjectModuleId[]
) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }

  const parsedModules = z.array(moduleIdSchema).safeParse(enabledModules);
  if (!parsedModules.success) {
    return { ok: false as const, error: "Lista de módulos inválida." };
  }

  const db = getDb();
  const [project] = await db
    .select()
    .from(projects)
    .where(eq(projects.id, projectId))
    .limit(1);

  if (!project) {
    return { ok: false as const, error: "Projeto não encontrado." };
  }

  const nextMetadata: Record<string, unknown> = {
    ...(project.metadata ?? {}),
    enabledModules: parsedModules.data,
  };

  await db
    .update(projects)
    .set({ metadata: nextMetadata, updatedAt: new Date() })
    .where(eq(projects.id, projectId));

  await db.insert(auditLogs).values({
    projectId: project.id,
    source: "admin",
    action: "project_modules_updated",
    status: "ok",
    payload: { enabledModules: parsedModules.data },
  });

  revalidatePath("/", "layout");
  return { ok: true as const, enabledModules: parsedModules.data };
}

export async function updateProjectTypeAction(
  projectId: string,
  projectType: "app" | "content"
) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }

  const db = getDb();
  const [project] = await db
    .select()
    .from(projects)
    .where(eq(projects.id, projectId))
    .limit(1);

  if (!project) {
    return { ok: false as const, error: "Projeto não encontrado." };
  }

  const nextMetadata: Record<string, unknown> = {
    ...(project.metadata ?? {}),
    projectType,
  };

  await db
    .update(projects)
    .set({ metadata: nextMetadata, updatedAt: new Date() })
    .where(eq(projects.id, projectId));

  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/projects");
  return { ok: true as const, projectType };
}

const quickLinkSchema = z.object({
  id: z.string().trim().min(1, "ID inválido"),
  label: z
    .string()
    .trim()
    .min(1, "Informe um rótulo para o link")
    .max(60, "Rótulo deve ter no máximo 60 caracteres"),
  url: z
    .string()
    .trim()
    .url("Informe uma URL válida (http:// ou https://)")
    .refine(
      (val) => /^https?:\/\//i.test(val),
      "URL deve começar com http:// ou https://"
    ),
});

export async function updateProjectQuickLinksAction(
  projectId: string,
  quickLinks: ProjectQuickLink[]
) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }

  const parsedLinks = z.array(quickLinkSchema).safeParse(quickLinks);
  if (!parsedLinks.success) {
    return {
      ok: false as const,
      error: parsedLinks.error.issues[0]?.message ?? "Lista de links rápida inválida.",
    };
  }

  const db = getDb();
  const [project] = await db
    .select()
    .from(projects)
    .where(eq(projects.id, projectId))
    .limit(1);

  if (!project) {
    return { ok: false as const, error: "Projeto não encontrado." };
  }

  const nextMetadata: Record<string, unknown> = {
    ...(project.metadata ?? {}),
    quickLinks: parsedLinks.data,
  };

  await db
    .update(projects)
    .set({ metadata: nextMetadata, updatedAt: new Date() })
    .where(eq(projects.id, projectId));

  await db.insert(auditLogs).values({
    projectId: project.id,
    source: "admin",
    action: "project_quick_links_updated",
    status: "ok",
    payload: { count: parsedLinks.data.length },
  });

  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/projects");
  return { ok: true as const, quickLinks: parsedLinks.data };
}
