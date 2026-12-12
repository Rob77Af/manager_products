import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { auditLogs, socialPosts } from "@/db/schema";
import { authenticateApiRequest } from "@/lib/api-auth";

function hasValidCronSecret(request: NextRequest): boolean {
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (!cronSecret) return false;
  return request.headers.get("authorization") === `Bearer ${cronSecret}`;
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!hasValidCronSecret(request)) {
    const auth = await authenticateApiRequest(request, "read");
    if (!auth.ok) return auth.response;
  }

  const { id } = await context.params;
  const db = getDb();
  const [post] = await db
    .select()
    .from(socialPosts)
    .where(eq(socialPosts.id, id))
    .limit(1);

  if (!post) {
    return NextResponse.json({ error: "Social post not found." }, { status: 404 });
  }

  return NextResponse.json({ post });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!hasValidCronSecret(request)) {
    const auth = await authenticateApiRequest(request, "write");
    if (!auth.ok) return auth.response;
  }

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const mediaUrl = typeof body?.mediaUrl === "string" ? body.mediaUrl.trim() : "";

  if (!mediaUrl) {
    return NextResponse.json({ error: "mediaUrl is required." }, { status: 400 });
  }

  const db = getDb();
  const [updated] = await db
    .update(socialPosts)
    .set({ mediaUrl, updatedAt: new Date() })
    .where(eq(socialPosts.id, id))
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "Social post not found." }, { status: 404 });
  }

  await db.insert(auditLogs).values({
    projectId: updated.projectId,
    source: "api",
    action: "video_mp4_rendered",
    status: "ok",
    payload: { socialPostId: updated.id, mediaUrl },
  });

  return NextResponse.json({ post: updated });
}
