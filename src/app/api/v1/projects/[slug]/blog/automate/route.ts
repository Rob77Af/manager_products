import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { auditLogs, blogPosts, projects } from "@/db/schema";
import { authenticateApiRequest } from "@/lib/api-auth";
import { collectF1Clipping, normalizeClippingLink } from "@/services/content/f1-clipping";
import { generateIndividualClippings } from "@/services/content/blog-generator";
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
  const autoPublish = body?.autoPublish === true;

  const clipping = await collectF1Clipping(25);
  if (clipping.items.length === 0) {
    return NextResponse.json(
      { error: "Nenhuma notícia pôde ser coletada das fontes no momento." },
      { status: 502 }
    );
  }

  const existingPosts = await db
    .select({ sourceClipping: blogPosts.sourceClipping, sources: blogPosts.sources })
    .from(blogPosts)
    .where(eq(blogPosts.projectId, project.id));

  const existingLinks = new Set<string>();
  for (const row of existingPosts) {
    if (row.sourceClipping) existingLinks.add(normalizeClippingLink(row.sourceClipping));
    if (Array.isArray(row.sources)) {
      for (const s of row.sources) {
        if (s?.url) existingLinks.add(normalizeClippingLink(s.url));
      }
    }
  }

  const unseenItems = clipping.items.filter(
    (item) => !existingLinks.has(normalizeClippingLink(item.link))
  );
  const generatedItems = await generateIndividualClippings(unseenItems, 5);
  const now = new Date();
  const createdPosts: Array<typeof blogPosts.$inferSelect> = [];

  for (const draft of generatedItems) {
    const [created] = await db
      .insert(blogPosts)
      .values({
        projectId: project.id,
        slug: draft.slug,
        title: draft.titulo_original,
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
        sourceClipping: draft.link_original,
        sources: draft.sources,
        socialSnippets: draft.socialSnippets,
        publishedAt: autoPublish ? now : null,
        updatedAt: now,
      })
      .returning();

    createdPosts.push(created);

    await recordAiUsage({
      projectId: project.id,
      source: "api",
      feature: "blog_clipping",
      ...draft.telemetry,
      meta: { postId: created.id, slug: created.slug, link_original: draft.link_original },
    });
  }

  await db.insert(auditLogs).values({
    projectId: project.id,
    source: "api",
    action: "blog_automation_generated",
    status: "ok",
    payload: {
      createdCount: createdPosts.length,
      sourcesSucceeded: clipping.sourcesSucceeded,
      itemsCollected: clipping.items.length,
    },
  });

  return NextResponse.json(
    {
      items: generatedItems.map((item) => ({
        id: item.id,
        titulo_original: item.titulo_original,
        resumo: item.resumo,
        link_original: item.link_original,
        fonte: item.fonte,
        data_publicacao: item.data_publicacao,
        impacto: item.impacto,
      })),
      posts: createdPosts,
      post: createdPosts[0] ?? null,
      meta: {
        createdCount: createdPosts.length,
        sourcesChecked: clipping.sourcesChecked,
        sourcesSucceeded: clipping.sourcesSucceeded,
        itemsCollected: clipping.items.length,
      },
    },
    { status: 201 }
  );
}
