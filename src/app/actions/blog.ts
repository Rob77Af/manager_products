"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, isDatabaseConfigured } from "@/db";
import { auditLogs, blogPosts } from "@/db/schema";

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
