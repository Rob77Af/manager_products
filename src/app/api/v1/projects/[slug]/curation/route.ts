import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { curatedItems, projects } from "@/db/schema";
import { authenticateApiRequest } from "@/lib/api-auth";

const VALID_CHANNELS = new Set(["blog", "youtube", "social", "other"]);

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

  const channelParam = request.nextUrl.searchParams.get("channel");
  const conditions = [
    eq(curatedItems.projectId, project.id),
    eq(curatedItems.published, true),
  ];

  if (channelParam && VALID_CHANNELS.has(channelParam)) {
    conditions.push(
      eq(curatedItems.channel, channelParam as "blog" | "youtube" | "social" | "other")
    );
  }

  const items = await db
    .select({
      id: curatedItems.id,
      channel: curatedItems.channel,
      title: curatedItems.title,
      summary: curatedItems.summary,
      url: curatedItems.url,
      thumbnailUrl: curatedItems.thumbnailUrl,
      tags: curatedItems.tags,
      publishedAt: curatedItems.publishedAt,
      metadata: curatedItems.metadata,
    })
    .from(curatedItems)
    .where(and(...conditions))
    .orderBy(desc(curatedItems.publishedAt));

  return NextResponse.json(
    {
      project: project.slug,
      channel: channelParam ?? "all",
      total: items.length,
      items,
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    }
  );
}
