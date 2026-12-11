import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { auditLogs, blogPosts, blogReports, projects } from "@/db/schema";
import { authenticateApiRequest } from "@/lib/api-auth";

const KILL_SWITCH_THRESHOLD = 3;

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
  const postSlug = typeof body?.slug === "string" ? body.slug.trim() : "";
  const reason = typeof body?.reason === "string" ? body.reason.trim().slice(0, 80) : "";
  const details = typeof body?.details === "string" ? body.details.trim().slice(0, 300) : "";

  if (!postSlug || !reason) {
    return NextResponse.json({ error: "slug and reason are required." }, { status: 400 });
  }

  const [post] = await db
    .select()
    .from(blogPosts)
    .where(and(eq(blogPosts.projectId, project.id), eq(blogPosts.slug, postSlug)))
    .limit(1);

  if (!post) {
    return NextResponse.json({ error: "Blog post not found." }, { status: 404 });
  }

  await db.insert(blogReports).values({
    projectId: project.id,
    blogPostId: post.id,
    reason,
    details,
  });

  const openReports = await db
    .select()
    .from(blogReports)
    .where(and(eq(blogReports.blogPostId, post.id), eq(blogReports.resolved, false)));

  let autoUnpublished = false;
  if (openReports.length >= KILL_SWITCH_THRESHOLD && post.status === "published") {
    await db
      .update(blogPosts)
      .set({ status: "pending_review", updatedAt: new Date() })
      .where(eq(blogPosts.id, post.id));
    autoUnpublished = true;
  }

  await db.insert(auditLogs).values({
    projectId: project.id,
    source: "api",
    action: autoUnpublished ? "blog_post_auto_unpublished" : "blog_post_reported",
    status: autoUnpublished ? "warning" : "ok",
    payload: {
      postId: post.id,
      slug: post.slug,
      reason,
      details,
      openReportsCount: openReports.length,
      autoUnpublished,
    },
  });

  return NextResponse.json(
    {
      reported: true,
      openReportsCount: openReports.length,
      autoUnpublished,
    },
    { status: 201 }
  );
}
