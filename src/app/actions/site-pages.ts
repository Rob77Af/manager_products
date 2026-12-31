"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { auditLogs, projects } from "@/db/schema";
import {
  DEFAULT_PAGE_STYLE,
  PAGE_STARTER_TEMPLATES,
  getProjectSitePages,
  isValidPageBackgroundUrl,
  isValidTitlePosition,
  normalizeCustomPagePath,
  sanitizeManagedPageConfig,
  type ManagedHeroAction,
  type ManagedPageAccess,
  type ManagedPageAudio,
  type ManagedPageBlock,
  type ManagedPageConfig,
  type ManagedPageCustomCode,
  type ManagedPageStyle,
  type ManagedPageTemplate,
  type StarterTemplateId,
  type TitlePosition,
} from "@/lib/site-pages";

export async function saveSitePageConfigAction(input: {
  projectId: string;
  path: string;
  label?: string;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  heroActions?: ManagedHeroAction[];
  backgroundImageUrl: string | null;
  showNavbar: boolean;
  showAuthBar?: boolean;
  showFooter?: boolean;
  titlePosition: TitlePosition;
  published?: boolean;
  access?: ManagedPageAccess;
  template?: ManagedPageTemplate;
  style?: Partial<ManagedPageStyle>;
  blocks?: ManagedPageBlock[];
  customCode?: Partial<ManagedPageCustomCode>;
  audio?: Partial<ManagedPageAudio>;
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
      heroActions:
        input.heroActions !== undefined ? input.heroActions : existing?.heroActions ?? [],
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
      access:
        input.access === "public" || input.access === "private"
          ? input.access
          : existing?.access ?? "private",
      template: input.template ?? existing?.template ?? "clean-hero",
      style: input.style ? { ...existing?.style, ...input.style } : existing?.style,
      blocks: input.blocks !== undefined ? input.blocks : existing?.blocks ?? [],
      customCode: input.customCode
        ? { ...existing?.customCode, ...input.customCode }
        : existing?.customCode,
      audio: input.audio ? { ...existing?.audio, ...input.audio } : existing?.audio,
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
      access: nextPage.access,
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
  access?: ManagedPageAccess;
  template?: ManagedPageTemplate;
  starterTemplateId?: StarterTemplateId;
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

  const starter =
    PAGE_STARTER_TEMPLATES.find((t) => t.id === input.starterTemplateId) ??
    PAGE_STARTER_TEMPLATES[0];

  const created = sanitizeManagedPageConfig({
    path: normalizedPath,
    label: input.label.trim() || normalizedPath.replace(/^\/p\//, ""),
    kind: "custom",
    eyebrow: starter.eyebrow,
    title: input.title.trim() || input.label.trim() || "NOVA PÁGINA",
    subtitle: starter.subtitle,
    backgroundImageUrl: cleanBg || null,
    showNavbar: input.showNavbar ?? true,
    showAuthBar: false,
    showFooter: true,
    titlePosition: input.titlePosition ?? starter.titlePosition,
    published: true,
    access: input.access ?? "private",
    template: input.template ?? starter.template,
    style: { ...DEFAULT_PAGE_STYLE, ...starter.style },
    blocks: starter.blocks.map((b, idx) => ({
      ...b,
      id: `blk_${Date.now().toString(36)}_${idx}`,
    })),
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
    payload: {
      path: created.path,
      access: created.access,
      template: created.template,
      starterTemplateId: starter.id,
    },
  });

  revalidatePath("/pages");
  return { ok: true as const, page: created, pages: nextPages };
}

export async function duplicateSitePageAction(input: {
  projectId: string;
  sourcePath: string;
  newSlug: string;
  newLabel?: string;
}) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }

  const normalizedPath = normalizeCustomPagePath(input.newSlug);
  if (!normalizedPath) {
    return {
      ok: false as const,
      error: "Informe um slug válido para a cópia (ex: campanha-copia).",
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
  const source = currentPages.find((p) => p.path === input.sourcePath);

  if (!source) {
    return { ok: false as const, error: "Página de origem não encontrada." };
  }
  if (currentPages.some((p) => p.path === normalizedPath)) {
    return {
      ok: false as const,
      error: `Já existe uma página cadastrada em ${normalizedPath}.`,
    };
  }

  const cloned = sanitizeManagedPageConfig({
    ...source,
    path: normalizedPath,
    kind: "custom",
    label: input.newLabel?.trim() || `${source.label} (Cópia)`,
    showAuthBar: false,
    published: true,
    access: "private",
    blocks: source.blocks.map((b, idx) => ({
      ...b,
      id: `blk_${Date.now().toString(36)}_${idx}`,
    })),
    updatedAt: new Date().toISOString(),
  });

  if (!cloned) {
    return { ok: false as const, error: "Falha ao duplicar página." };
  }

  const nextPages = [...currentPages, cloned];
  await db
    .update(projects)
    .set({
      metadata: { ...existingMeta, sitePages: nextPages },
      updatedAt: new Date(),
    })
    .where(eq(projects.id, project.id));

  await db.insert(auditLogs).values({
    projectId: project.id,
    source: "admin",
    action: "project_site_page_duplicated",
    status: "ok",
    payload: { sourcePath: input.sourcePath, newPath: cloned.path },
  });

  revalidatePath("/pages");
  return { ok: true as const, page: cloned, pages: nextPages };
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
