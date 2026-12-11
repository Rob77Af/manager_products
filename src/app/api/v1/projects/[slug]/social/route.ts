import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { projects, socialPosts } from "@/db/schema";
import { authenticateApiRequest } from "@/lib/api-auth";

const PLATFORMS = ["youtube", "tiktok", "instagram", "x"] as const;
const FORMATS = ["short", "video", "reel", "carousel", "thread", "post"] as const;
const STATUSES = ["idea", "draft", "scheduled", "published", "archived"] as const;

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

  const platform = request.nextUrl.searchParams.get("platform");
  const status = request.nextUrl.searchParams.get("status");

  const conditions = [eq(socialPosts.projectId, project.id)];
  if (platform && PLATFORMS.includes(platform as (typeof PLATFORMS)[number])) {
    conditions.push(eq(socialPosts.platform, platform as (typeof PLATFORMS)[number]));
  }
  if (status && STATUSES.includes(status as (typeof STATUSES)[number])) {
    conditions.push(eq(socialPosts.status, status as (typeof STATUSES)[number]));
  }

  const posts = await db
    .select()
    .from(socialPosts)
    .where(and(...conditions))
    .orderBy(desc(socialPosts.createdAt))
    .limit(100);

  return NextResponse.json({ project: project.slug, total: posts.length, posts });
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
  const title = typeof body?.title === "string" ? body.title.trim().slice(0, 200) : "";
  const platform = PLATFORMS.includes(body?.platform) ? body.platform : null;

  if (!title || !platform) {
    return NextResponse.json({ error: "title and valid platform are required." }, { status: 400 });
  }

  const format = FORMATS.includes(body?.format) ? body.format : "post";
  const status = STATUSES.includes(body?.status) ? body.status : "draft";

  const [created] = await db
    .insert(socialPosts)
    .values({
      projectId: project.id,
      blogPostId: typeof body?.blogPostId === "string" ? body.blogPostId : null,
      platform,
      format,
      title,
      caption: typeof body?.caption === "string" ? body.caption.trim() : "",
      scriptMd: typeof body?.scriptMd === "string" ? body.scriptMd.trim() : "",
      hashtags: Array.isArray(body?.hashtags)
        ? body.hashtags.filter((h: unknown) => typeof h === "string")
        : [],
      mediaUrl: typeof body?.mediaUrl === "string" ? body.mediaUrl.trim() : "",
      publishedUrl: typeof body?.publishedUrl === "string" ? body.publishedUrl.trim() : "",
      status,
      scheduledAt: body?.scheduledAt ? new Date(body.scheduledAt) : null,
      publishedAt: status === "published" ? new Date() : null,
    })
    .returning();

  return NextResponse.json({ post: created }, { status: 201 });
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
    .delete(socialPosts)
    .where(and(eq(socialPosts.id, id), eq(socialPosts.projectId, project.id)));

  return NextResponse.json({ deleted: true, id });
}
