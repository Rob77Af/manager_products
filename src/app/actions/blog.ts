"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, isDatabaseConfigured } from "@/db";
import { auditLogs, blogPosts } from "@/db/schema";
import { collectF1Clipping, normalizeClippingLink } from "@/services/content/f1-clipping";
import { generateIndividualClippings } from "@/services/content/blog-generator";
import { recordAiUsage } from "@/lib/ai-metrics";

function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
}

const saveBlogPostSchema = z.object({
  id: z.string().uuid().optional(),
  projectId: z.string().uuid("Selecione um projeto"),
  title: z.string().min(3, "Título deve ter pelo menos 3 caracteres"),
  slug: z.string().optional(),
  deck: z.string().optional(),
  contentMd: z.string().optional(),
  category: z.string().optional(),
  authorName: z.string().optional(),
  coverImageUrl: z.string().optional(),
  status: z.enum(["pending_review", "draft", "published", "archived"]).default("draft"),
});

export async function saveBlogPostAction(input: z.infer<typeof saveBlogPostSchema>) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }
  const parsed = saveBlogPostSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const db = getDb();
  const now = new Date();
  const postSlug =
    slugify(parsed.data.slug?.trim() || parsed.data.title) || `post-${Date.now()}`;

  try {
    if (parsed.data.id) {
      const [existing] = await db
        .select()
        .from(blogPosts)
        .where(eq(blogPosts.id, parsed.data.id))
        .limit(1);

      const [updated] = await db
        .update(blogPosts)
        .set({
          projectId: parsed.data.projectId,
          title: parsed.data.title.trim(),
          slug: postSlug,
          deck: parsed.data.deck?.trim() ?? "",
          contentMd: parsed.data.contentMd?.trim() ?? "",
          category: parsed.data.category?.trim() || "Editorial",
          authorName: parsed.data.authorName?.trim() || "Editorial",
          coverImageUrl: parsed.data.coverImageUrl?.trim() ?? "",
          status: parsed.data.status,
          publishedAt:
            parsed.data.status === "published"
              ? existing?.publishedAt ?? now
              : existing?.publishedAt ?? null,
          updatedAt: now,
        })
        .where(eq(blogPosts.id, parsed.data.id))
        .returning();

      revalidatePath("/blog");
      return { ok: true as const, post: updated };
    }

    const [created] = await db
      .insert(blogPosts)
      .values({
        projectId: parsed.data.projectId,
        title: parsed.data.title.trim(),
        slug: postSlug,
        deck: parsed.data.deck?.trim() ?? "",
        contentMd: parsed.data.contentMd?.trim() ?? "",
        category: parsed.data.category?.trim() || "Editorial",
        authorName: parsed.data.authorName?.trim() || "Editorial",
        coverImageUrl: parsed.data.coverImageUrl?.trim() ?? "",
        status: parsed.data.status,
        publishedAt: parsed.data.status === "published" ? now : null,
        updatedAt: now,
      })
      .returning();

    await db.insert(auditLogs).values({
      projectId: parsed.data.projectId,
      source: "admin",
      action: "blog_post_created",
      status: "ok",
      payload: { postId: created.id, slug: created.slug, status: created.status },
    });

    revalidatePath("/blog");
    revalidatePath("/");
    return { ok: true as const, post: created };
  } catch (err) {
    return {
      ok: false as const,
      error: err instanceof Error ? err.message : "Erro ao salvar matéria.",
    };
  }
}

export async function updateBlogStatusAction(
  postId: string,
  status: "pending_review" | "draft" | "published" | "archived"
) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }
  const db = getDb();
  const [existing] = await db
    .select()
    .from(blogPosts)
    .where(eq(blogPosts.id, postId))
    .limit(1);

  if (!existing) {
    return { ok: false as const, error: "Matéria não encontrada." };
  }

  await db
    .update(blogPosts)
    .set({
      status,
      publishedAt: status === "published" ? existing.publishedAt ?? new Date() : existing.publishedAt,
      updatedAt: new Date(),
    })
    .where(eq(blogPosts.id, postId));

  revalidatePath("/blog");
  return { ok: true as const };
}

export async function deleteBlogPostAction(postId: string) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }
  const db = getDb();
  await db.delete(blogPosts).where(eq(blogPosts.id, postId));
  revalidatePath("/blog");
  return { ok: true as const };
}

export async function runBlogAutomationAction(projectId: string, _topic?: string) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }
  if (!projectId) {
    return { ok: false as const, error: "Selecione um projeto." };
  }

  try {
    const clipping = await collectF1Clipping(25);
    if (clipping.items.length === 0) {
      return {
        ok: false as const,
        error: "Não foi possível coletar notícias das fontes F1 agora. Tente novamente.",
      };
    }

    const db = getDb();
    const existingPosts = await db
      .select({ sourceClipping: blogPosts.sourceClipping, sources: blogPosts.sources })
      .from(blogPosts)
      .where(eq(blogPosts.projectId, projectId));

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
    if (generatedItems.length === 0) {
      return {
        ok: true as const,
        post: null,
        summary: "Nenhuma matéria nova encontrada (todos os links coletados já estão salvos).",
      };
    }

    const now = new Date();
    const createdPosts: Array<typeof blogPosts.$inferSelect> = [];

    for (const draft of generatedItems) {
      const [created] = await db
        .insert(blogPosts)
        .values({
          projectId,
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
          status: "pending_review",
          sourceType: "automation",
          sourceClipping: draft.link_original,
          sources: draft.sources,
          socialSnippets: draft.socialSnippets,
          updatedAt: now,
        })
        .returning();

      createdPosts.push(created);

      await recordAiUsage({
        projectId,
        source: "admin",
        feature: "blog_clipping",
        ...draft.telemetry,
        meta: { postId: created.id, slug: created.slug, link_original: draft.link_original },
      });
    }

    await db.insert(auditLogs).values({
      projectId,
      source: "admin",
      action: "blog_automation_generated",
      status: "ok",
      payload: {
        createdCount: createdPosts.length,
        sourcesSucceeded: clipping.sourcesSucceeded,
        itemsCollected: clipping.items.length,
      },
    });

    revalidatePath("/blog");
    revalidatePath("/");
    return {
      ok: true as const,
      post: createdPosts[0] ?? null,
      summary: `${createdPosts.length} matérias individuais geradas em revisão a partir de ${clipping.sourcesSucceeded}/${clipping.sourcesChecked} fontes.`,
    };
  } catch (err) {
    return {
      ok: false as const,
      error: err instanceof Error ? err.message : "Erro ao executar automação de conteúdo.",
    };
  }
}

const MAX_COVER_IMAGE_BYTES = 900_000;

export async function updateBlogCoverImageAction(postId: string, coverImageUrl: string) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }
  if (!postId) {
    return { ok: false as const, error: "Matéria inválida." };
  }
  if (
    coverImageUrl &&
    !/^(https?:\/\/|data:image\/(jpeg|png|webp);base64,)/.test(coverImageUrl)
  ) {
    return { ok: false as const, error: "Formato de imagem inválido." };
  }
  if (coverImageUrl.length > MAX_COVER_IMAGE_BYTES) {
    return { ok: false as const, error: "Imagem de capa muito grande mesmo após compressão." };
  }

  const db = getDb();
  await db
    .update(blogPosts)
    .set({ coverImageUrl, updatedAt: new Date() })
    .where(eq(blogPosts.id, postId));

  revalidatePath("/blog");
  revalidatePath("/graphic-studio");
  return { ok: true as const };
}
