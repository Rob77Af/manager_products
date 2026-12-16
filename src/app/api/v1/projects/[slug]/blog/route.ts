import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { auditLogs, blogPosts, projects } from "@/db/schema";
import { authenticateApiRequest } from "@/lib/api-auth";
import { getDailyLayoutConfig } from "@/lib/daily-layout";
import { getProjectHomeBackgroundUrl } from "@/lib/project-gallery";

const VALID_STATUSES = ["pending_review", "draft", "published", "archived"] as const;
type BlogStatus = (typeof VALID_STATUSES)[number];

function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
}

function serializePost(row: typeof blogPosts.$inferSelect) {
  return {
    id: row.id,
    project_id: row.projectId,
    slug: row.slug,
    title: row.title,
    deck: row.deck,
    content_md: row.contentMd,
    meta_description: row.metaDescription,
    primary_keyword: row.primaryKeyword,
    secondary_keywords: row.secondaryKeywords,
    category: row.category,
    sources: row.sources,
    social_snippets: row.socialSnippets,
    cover_image_url: row.coverImageUrl,
    status: row.status,
    author_name: row.authorName,
    source_type: row.sourceType,
    source_clipping: row.sourceClipping,
    reviewed_by: row.reviewedBy,
    published_at: row.publishedAt ? row.publishedAt.toISOString() : null,
    created_at: row.createdAt.toISOString(),
    updated_at: row.updatedAt.toISOString(),
  };
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const auth = await authenticateApiRequest(request, "read");
  if (!auth.ok) return auth.response;

  const { slug } = await context.params;
  const db = getDb();

  const [project] = await db
    .select()
    .from(projects)
    .where(eq(projects.slug, slug))
    .limit(1);

  if (!project) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  const statusParam = request.nextUrl.searchParams.get("status")?.trim() ?? "published";
  const postSlug = request.nextUrl.searchParams.get("slug")?.trim() || null;
  const limitParam = Number(request.nextUrl.searchParams.get("limit") ?? "50");
  const limit = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 1), 100) : 50;

  const conditions = [eq(blogPosts.projectId, project.id)];
  if (postSlug) {
    conditions.push(eq(blogPosts.slug, postSlug));
  }
  if (statusParam !== "all" && VALID_STATUSES.includes(statusParam as BlogStatus)) {
    conditions.push(eq(blogPosts.status, statusParam as BlogStatus));
  }

  const rows = await db
    .select()
    .from(blogPosts)
    .where(and(...conditions))
    .orderBy(desc(blogPosts.publishedAt), desc(blogPosts.createdAt))
    .limit(limit);

  return NextResponse.json({
    project: project.slug,
    total: rows.length,
    daily_layout: getDailyLayoutConfig(project.metadata),
    home_background_image_url: getProjectHomeBackgroundUrl(project.metadata),
    posts: rows.map(serializePost),
  });
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const auth = await authenticateApiRequest(request, "write");
  if (!auth.ok) return auth.response;

  const { slug } = await context.params;
  const db = getDb();

  const [project] = await db
    .select()
    .from(projects)
    .where(eq(projects.slug, slug))
    .limit(1);

  if (!project) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  const title = typeof body?.title === "string" ? body.title.trim().slice(0, 220) : "";
  if (!title) {
    return NextResponse.json({ error: "title is required." }, { status: 400 });
  }

  const postSlug =
    slugify(typeof body?.slug === "string" && body.slug.trim() ? body.slug : title) ||
    `post-${Date.now()}`;
  const status: BlogStatus = VALID_STATUSES.includes(body?.status) ? body.status : "draft";
  const now = new Date();

  const [created] = await db
    .insert(blogPosts)
    .values({
      projectId: project.id,
      slug: postSlug,
      title,
      deck: typeof body?.deck === "string" ? body.deck.trim().slice(0, 500) : "",
      contentMd: typeof body?.content_md === "string" ? body.content_md.trim() : "",
      metaDescription:
        typeof body?.meta_description === "string" ? body.meta_description.trim().slice(0, 320) : "",
      primaryKeyword:
        typeof body?.primary_keyword === "string" ? body.primary_keyword.trim().slice(0, 120) : "",
      secondaryKeywords: Array.isArray(body?.secondary_keywords)
        ? body.secondary_keywords.filter((k: unknown) => typeof k === "string")
        : [],
      category:
        typeof body?.category === "string" && body.category.trim()
          ? body.category.trim().slice(0, 80)
          : "Editorial",
      coverImageUrl:
        typeof body?.cover_image_url === "string" ? body.cover_image_url.trim().slice(0, 600) : "",
      authorName:
        typeof body?.author_name === "string" && body.author_name.trim()
          ? body.author_name.trim().slice(0, 100)
          : "Editorial",
      status,
      sourceType: body?.source_type === "automation" ? "automation" : "manual",
      sourceClipping:
        typeof body?.source_clipping === "string" ? body.source_clipping.trim().slice(0, 260) : "",
      sources: Array.isArray(body?.sources) ? body.sources : [],
      socialSnippets:
        body?.social_snippets && typeof body.social_snippets === "object"
          ? body.social_snippets
          : {},
      publishedAt: status === "published" ? now : null,
      updatedAt: now,
    })
    .returning();

  await db.insert(auditLogs).values({
    projectId: project.id,
    source: "api",
    action: "blog_post_created",
    status: "ok",
    payload: { postId: created.id, slug: created.slug, status: created.status },
  });

  return NextResponse.json({ post: serializePost(created) }, { status: 201 });
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const auth = await authenticateApiRequest(request, "write");
  if (!auth.ok) return auth.response;

  const { slug } = await context.params;
  const id = request.nextUrl.searchParams.get("id")?.trim();
  if (!id) {
    return NextResponse.json({ error: "id query param is required." }, { status: 400 });
  }

  const db = getDb();
  const [project] = await db
    .select()
    .from(projects)
    .where(eq(projects.slug, slug))
    .limit(1);

  if (!project) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  await db
    .delete(blogPosts)
    .where(and(eq(blogPosts.id, id), eq(blogPosts.projectId, project.id)));

  return NextResponse.json({ deleted: true, id });
}
