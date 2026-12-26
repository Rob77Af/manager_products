import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { projects } from "@/db/schema";
import { authenticateApiRequest } from "@/lib/api-auth";
import { getDailyLayoutConfig } from "@/lib/daily-layout";
import { getProjectMarketingState } from "@/lib/marketing";
import { getProjectHomeBackgroundUrl } from "@/lib/project-gallery";
import {
  getProjectSitePages,
  isValidPageBackgroundUrl,
  sanitizeManagedPageConfig,
  type ManagedPageConfig,
} from "@/lib/site-pages";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const auth = await authenticateApiRequest(request, "read");
  if (!auth.ok) return auth.response;

  const { slug } = await context.params;
  const db = getDb();

  const [bySlug] = await db
    .select()
    .from(projects)
    .where(eq(projects.slug, slug))
    .limit(1);

  const project = bySlug ?? auth.context.project;

  if (!project) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  return NextResponse.json({
    project: project.slug,
    home_background_image_url: getProjectHomeBackgroundUrl(project.metadata),
    daily_layout: getDailyLayoutConfig(project.metadata),
    site_pages: getProjectSitePages(project.metadata),
    tracking: getProjectMarketingState(project.metadata).tracking,
    updated_at: project.updatedAt.toISOString(),
  });
}

function isValidBackgroundUrl(value: string): boolean {
  if (value.length > 2048) return false;
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const auth = await authenticateApiRequest(request, "write");
  if (!auth.ok) return auth.response;

  const { slug } = await context.params;
  const body = (await request.json().catch(() => null)) as {
    home_background_image_url?: unknown;
    page?: unknown;
    site_pages?: unknown;
    delete_path?: unknown;
  } | null;

  if (
    !body ||
    typeof body !== "object" ||
    (!("home_background_image_url" in body) &&
      !("page" in body) &&
      !("site_pages" in body) &&
      !("delete_path" in body))
  ) {
    return NextResponse.json(
      {
        error:
          "Informe ao menos um campo válido: home_background_image_url, page, site_pages ou delete_path.",
      },
      { status: 400 }
    );
  }

  const db = getDb();
  const [bySlug] = await db
    .select()
    .from(projects)
    .where(eq(projects.slug, slug))
    .limit(1);

  const project = bySlug ?? auth.context.project;

  if (!project) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  const existingMetadata =
    project.metadata && typeof project.metadata === "object" ? project.metadata : {};
  const nextMetadata: Record<string, unknown> = { ...existingMetadata };
  let nextPages: ManagedPageConfig[] = getProjectSitePages(existingMetadata);

  // 1) Legacy/direct home_background_image_url update
  if ("home_background_image_url" in body) {
    const rawValue = body.home_background_image_url;
    let normalizedUrl: string | null = null;

    if (rawValue === null || rawValue === "") {
      normalizedUrl = null;
    } else if (typeof rawValue === "string") {
      const trimmed = rawValue.trim();
      if (!trimmed) {
        normalizedUrl = null;
      } else if (!isValidPageBackgroundUrl(trimmed)) {
        return NextResponse.json(
          { error: "URL de background inválida. Use https://, http:// ou caminho relativo /..." },
          { status: 400 }
        );
      } else {
        normalizedUrl = trimmed;
      }
    } else {
      return NextResponse.json(
        { error: "home_background_image_url deve ser string ou null." },
        { status: 400 }
      );
    }

    nextMetadata.homeBackgroundImageUrl = normalizedUrl;
    nextPages = nextPages.map((p) =>
      p.path === "/" ? { ...p, backgroundImageUrl: normalizedUrl, updatedAt: new Date().toISOString() } : p
    );
  }

  // 2) Full site_pages replacement/merge
  if ("site_pages" in body) {
    if (!Array.isArray(body.site_pages)) {
      return NextResponse.json({ error: "site_pages deve ser um array." }, { status: 400 });
    }
    const map = new Map(nextPages.map((p) => [p.path, p]));
    for (const rawPage of body.site_pages) {
      const sanitized = sanitizeManagedPageConfig(rawPage);
      if (sanitized) {
        map.set(sanitized.path, { ...sanitized, updatedAt: new Date().toISOString() });
      }
    }
    nextPages = Array.from(map.values());
  }

  // 3) Single page upsert
  if ("page" in body) {
    const rawPage = body.page;
    const rawPath =
      rawPage && typeof rawPage === "object" && typeof (rawPage as Record<string, unknown>).path === "string"
        ? ((rawPage as Record<string, unknown>).path as string)
        : "";
    const existingPage = nextPages.find((p) => p.path === rawPath);
    const sanitized = sanitizeManagedPageConfig(rawPage, existingPage);
    if (!sanitized) {
      return NextResponse.json(
        { error: "Objeto page inválido ou path não reconhecido." },
        { status: 400 }
      );
    }
    const stamped = { ...sanitized, updatedAt: new Date().toISOString() };
    nextPages = existingPage
      ? nextPages.map((p) => (p.path === stamped.path ? stamped : p))
      : [...nextPages, stamped];
  }

  // 4) Delete custom page by path
  if ("delete_path" in body && typeof body.delete_path === "string") {
    const target = nextPages.find((p) => p.path === body.delete_path);
    if (target && target.kind !== "custom") {
      return NextResponse.json(
        { error: "Páginas nativas não podem ser excluídas." },
        { status: 400 }
      );
    }
    nextPages = nextPages.filter((p) => p.path !== body.delete_path);
  }

  nextMetadata.sitePages = nextPages;
  const homePage = nextPages.find((p) => p.path === "/");
  if (homePage) {
    nextMetadata.homeBackgroundImageUrl = homePage.backgroundImageUrl;
  }

  const now = new Date();
  await db
    .update(projects)
    .set({
      metadata: nextMetadata,
      updatedAt: now,
    })
    .where(eq(projects.id, project.id));

  return NextResponse.json({
    project: project.slug,
    home_background_image_url: getProjectHomeBackgroundUrl(nextMetadata),
    daily_layout: getDailyLayoutConfig(nextMetadata),
    site_pages: getProjectSitePages(nextMetadata),
    updated_at: now.toISOString(),
  });
}
