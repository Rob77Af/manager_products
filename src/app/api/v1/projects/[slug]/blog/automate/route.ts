import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { auditLogs, blogPosts, projects } from "@/db/schema";
import { authenticateApiRequest } from "@/lib/api-auth";
import { collectF1Clipping } from "@/services/content/f1-clipping";
import { generateBlogDraftFromClipping } from "@/services/content/blog-generator";
import { recordAiUsage } from "@/lib/ai-metrics";

function hasValidCronSecret(request: NextRequest): boolean {
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (!cronSecret) return false;
  const authHeader = request.headers.get("authorization");
  return authHeader === `Bearer ${cronSecret}`;
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  if (!hasValidCronSecret(request)) {
    const auth = await authenticateApiRequest(request, "write");
    if (!auth.ok) return auth.response;
  }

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

  const body = await request.json().catch(() => ({}));
  const topic = typeof body?.topic === "string" ? body.topic.trim() : undefined;
  const autoPublish = body?.autoPublish === true;

  const clipping = await collectF1Clipping(20);
  if (clipping.items.length === 0) {
    return NextResponse.json(
      { error: "Nenhuma notícia pôde ser coletada das fontes no momento." },
      { status: 502 }
    );
  }

  const draft = await generateBlogDraftFromClipping(clipping.items, topic);
  const now = new Date();

  const [created] = await db
    .insert(blogPosts)
    .values({
      projectId: project.id,
      slug: draft.slug,
      title: draft.title,
      deck: draft.deck,
      contentMd: draft.contentMd,
      metaDescription: draft.metaDescription,
      primaryKeyword: draft.primaryKeyword,
      secondaryKeywords: draft.secondaryKeywords,
      category: draft.category,
      coverImageUrl: draft.coverImageUrl,
      authorName: draft.usedAi ? "TS1 Editorial (IA)" : "TS1 Clipping Automático",
      status: autoPublish ? "published" : "pending_review",
      sourceType: "automation",
      sourceClipping: `${clipping.sourcesSucceeded}/${clipping.sourcesChecked} fontes (${clipping.items.length} itens)`,
      sources: draft.sources,
      socialSnippets: draft.socialSnippets,
      publishedAt: autoPublish ? now : null,
      updatedAt: now,
    })
    .returning();

  await Promise.all([
    db.insert(auditLogs).values({
      projectId: project.id,
      source: "api",
      action: "blog_automation_generated",
      status: "ok",
      payload: {
        postId: created.id,
        slug: created.slug,
        usedAi: draft.usedAi,
        sourcesSucceeded: clipping.sourcesSucceeded,
        itemsCollected: clipping.items.length,
      },
    }),
    recordAiUsage({
      projectId: project.id,
      source: "api",
      feature: "blog_clipping",
      ...draft.telemetry,
      meta: { postId: created.id, slug: created.slug },
    }),
  ]);

  return NextResponse.json(
    {
      post: created,
      meta: {
        usedAi: draft.usedAi,
        sourcesChecked: clipping.sourcesChecked,
        sourcesSucceeded: clipping.sourcesSucceeded,
        itemsCollected: clipping.items.length,
      },
    },
    { status: 201 }
  );
}
