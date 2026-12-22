"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { auditLogs, projects } from "@/db/schema";
import {
  getProjectSitePages,
  isValidPageBackgroundUrl,
  isValidTitlePosition,
  normalizeCustomPagePath,
  sanitizeManagedPageConfig,
  type ManagedPageBlock,
  type ManagedPageConfig,
  type ManagedPageStyle,
  type ManagedPageTemplate,
  type TitlePosition,
} from "@/lib/site-pages";

export async function saveSitePageConfigAction(input: {
  projectId: string;
  path: string;
  label?: string;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  backgroundImageUrl: string | null;
  showNavbar: boolean;
  showAuthBar?: boolean;
  showFooter?: boolean;
  titlePosition: TitlePosition;
  published?: boolean;
  template?: ManagedPageTemplate;
  style?: Partial<ManagedPageStyle>;
  blocks?: ManagedPageBlock[];
}) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }

  const cleanBg = (input.backgroundImageUrl ?? "").trim();
  if (cleanBg && !isValidPageBackgroundUrl(cleanBg)) {
    return {
      ok: false as const,
      error: "URL de background inválida. Use https://..., /... ou imagem JPG/PNG/WEBP.",
    };
  }
  if (!isValidTitlePosition(input.titlePosition)) {
    return { ok: false as const, error: "Posição de título inválida." };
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

  const existingMeta =
    project.metadata && typeof project.metadata === "object"
      ? (project.metadata as Record<string, unknown>)
      : {};
  const currentPages = getProjectSitePages(existingMeta);
  const existing = currentPages.find((p) => p.path === input.path);

  const now = new Date().toISOString();
  const nextPage = sanitizeManagedPageConfig(
    {
      ...existing,
      path: input.path,
      label: input.label ?? existing?.label ?? input.path,
      eyebrow: input.eyebrow !== undefined ? input.eyebrow : existing?.eyebrow ?? "",
      title: input.title,
      subtitle: input.subtitle !== undefined ? input.subtitle : existing?.subtitle ?? "",
      backgroundImageUrl: cleanBg || null,
      showNavbar: input.showNavbar,
      showAuthBar:
        typeof input.showAuthBar === "boolean"
          ? input.showAuthBar
          : existing?.showAuthBar ?? true,
      showFooter:
        typeof input.showFooter === "boolean"
          ? input.showFooter
          : existing?.showFooter ?? true,
      titlePosition: input.titlePosition,
      published:
        typeof input.published === "boolean"
          ? input.published
          : existing?.published ?? true,
      template: input.template ?? existing?.template ?? "clean-hero",
      style: input.style ? { ...existing?.style, ...input.style } : existing?.style,
      blocks: input.blocks !== undefined ? input.blocks : existing?.blocks ?? [],
      updatedAt: now,
    },
    existing
  );

  if (!nextPage) {
    return { ok: false as const, error: "Caminho de página inválido." };
  }

  const nextPages: ManagedPageConfig[] = existing
    ? currentPages.map((p) => (p.path === nextPage.path ? nextPage : p))
    : [...currentPages, nextPage];

  const nextMeta: Record<string, unknown> = {
    ...existingMeta,
    sitePages: nextPages,
  };

  if (nextPage.path === "/") {
    if (nextPage.backgroundImageUrl) {
      nextMeta.homeBackgroundImageUrl = nextPage.backgroundImageUrl;
    } else {
      delete nextMeta.homeBackgroundImageUrl;
    }
  }

  await db
    .update(projects)
    .set({
      metadata: nextMeta,
      updatedAt: new Date(),
    })
    .where(eq(projects.id, project.id));

  await db.insert(auditLogs).values({
    projectId: project.id,
    source: "admin",
    action: "project_site_page_updated",
    status: "ok",
    payload: {
      path: nextPage.path,
      showNavbar: nextPage.showNavbar,
      titlePosition: nextPage.titlePosition,
      headingFont: nextPage.style.headingFont,
      blocksCount: nextPage.blocks.length,
      hasBackground: Boolean(nextPage.backgroundImageUrl),
    },
  });

  revalidatePath("/pages");
  revalidatePath("/gallery");
  revalidatePath("/");
  return { ok: true as const, page: nextPage, pages: nextPages };
}

export async function createCustomSitePageAction(input: {
  projectId: string;
  slug: string;
  label: string;
  title: string;
  backgroundImageUrl?: string | null;
  showNavbar?: boolean;
  titlePosition?: TitlePosition;
  template?: ManagedPageTemplate;
}) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }

  const normalizedPath = normalizeCustomPagePath(input.slug);
  if (!normalizedPath) {
    return {
      ok: false as const,
      error: "Informe um slug válido para a URL (ex: campanha-monaco).",
    };
  }

  const cleanBg = (input.backgroundImageUrl ?? "").trim();
  if (cleanBg && !isValidPageBackgroundUrl(cleanBg)) {
    return {
      ok: false as const,
      error: "URL de background inválida.",
    };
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

  const existingMeta =
    project.metadata && typeof project.metadata === "object"
      ? (project.metadata as Record<string, unknown>)
      : {};
  const currentPages = getProjectSitePages(existingMeta);
  if (currentPages.some((p) => p.path === normalizedPath)) {
    return {
      ok: false as const,
      error: `Já existe uma página cadastrada em ${normalizedPath}.`,
    };
  }

  const created = sanitizeManagedPageConfig({
    path: normalizedPath,
    label: input.label.trim() || normalizedPath.replace(/^\/p\//, ""),
    kind: "custom",
    title: input.title.trim() || input.label.trim() || "NOVA PÁGINA",
    backgroundImageUrl: cleanBg || null,
    showNavbar: input.showNavbar ?? true,
    showAuthBar: false,
    titlePosition: input.titlePosition ?? "center",
    published: true,
    template: input.template ?? "clean-hero",
    blocks: [],
    updatedAt: new Date().toISOString(),
  });

  if (!created) {
    return { ok: false as const, error: "Não foi possível criar a configuração da página." };
  }

  const nextPages = [...currentPages, created];
  const nextMeta: Record<string, unknown> = {
    ...existingMeta,
    sitePages: nextPages,
  };

  await db
    .update(projects)
    .set({
      metadata: nextMeta,
      updatedAt: new Date(),
    })
    .where(eq(projects.id, project.id));

  await db.insert(auditLogs).values({
    projectId: project.id,
    source: "admin",
    action: "project_site_page_created",
    status: "ok",
    payload: { path: created.path, template: created.template },
  });

  revalidatePath("/pages");
  return { ok: true as const, page: created, pages: nextPages };
}

export async function deleteCustomSitePageAction(input: {
  projectId: string;
  path: string;
}) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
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

  const existingMeta =
    project.metadata && typeof project.metadata === "object"
      ? (project.metadata as Record<string, unknown>)
      : {};
  const currentPages = getProjectSitePages(existingMeta);
  const target = currentPages.find((p) => p.path === input.path);

  if (!target) {
    return { ok: false as const, error: "Página não encontrada." };
  }
  if (target.kind !== "custom") {
    return {
      ok: false as const,
      error: "Páginas nativas do projeto não podem ser excluídas, apenas editadas.",
    };
  }

  const nextPages = currentPages.filter((p) => p.path !== input.path);
  const nextMeta: Record<string, unknown> = {
    ...existingMeta,
    sitePages: nextPages,
  };

  await db
    .update(projects)
    .set({
      metadata: nextMeta,
      updatedAt: new Date(),
    })
    .where(eq(projects.id, project.id));

  await db.insert(auditLogs).values({
    projectId: project.id,
    source: "admin",
    action: "project_site_page_deleted",
    status: "ok",
    payload: { path: input.path },
  });

  revalidatePath("/pages");
  return { ok: true as const, pages: nextPages };
}
