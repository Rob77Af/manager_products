"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, isDatabaseConfigured } from "@/db";
import { auditLogs, blogPosts, museAuthors, musePautas } from "@/db/schema";
import { seedMuseAuthorsInDb } from "@/lib/muse/repository";
import { MUSE_PAUTA_STATUSES } from "@/lib/muse/schemas";

function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
}

const updateStatusSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(MUSE_PAUTA_STATUSES),
});

export async function updateMusePautaStatusAction(
  id: string,
  status: (typeof MUSE_PAUTA_STATUSES)[number]
) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }

  const parsed = updateStatusSchema.safeParse({ id, status });
  if (!parsed.success) {
    return { ok: false as const, error: "Dados inválidos." };
  }

  const db = getDb();
  const [updated] = await db
    .update(musePautas)
    .set({
      status: parsed.data.status,
      updatedAt: new Date(),
    })
    .where(eq(musePautas.id, parsed.data.id))
    .returning();

  if (!updated) {
    return { ok: false as const, error: "Pauta não encontrada." };
  }

  revalidatePath("/pautas");
  revalidatePath(`/pautas/${parsed.data.id}`);
  return { ok: true as const, pauta: updated };
}

export async function promoteMusePautaToBlogDraftAction(
  pautaId: string,
  projectId: string
) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }

  const ids = z
    .object({
      pautaId: z.string().uuid(),
      projectId: z.string().uuid(),
    })
    .safeParse({ pautaId, projectId });

  if (!ids.success) {
    return { ok: false as const, error: "IDs inválidos." };
  }

  const db = getDb();
  const [pauta] = await db
    .select()
    .from(musePautas)
    .where(eq(musePautas.id, ids.data.pautaId))
    .limit(1);

  if (!pauta) {
    return { ok: false as const, error: "Pauta não encontrada." };
  }

  if (pauta.blogPostId) {
    return {
      ok: true as const,
      blogPostId: pauta.blogPostId,
      alreadyExists: true,
    };
  }

  const baseSlug =
    slugify(pauta.seo?.slug || pauta.title) || `pauta-${pauta.externalId.slice(0, 32)}`;

  // Ensure slug uniqueness within project
  const [existingSlug] = await db
    .select({ id: blogPosts.id })
    .from(blogPosts)
    .where(and(eq(blogPosts.projectId, ids.data.projectId), eq(blogPosts.slug, baseSlug)))
    .limit(1);

  const finalSlug = existingSlug
    ? `${baseSlug.slice(0, 78)}-${Date.now().toString(36).slice(-6)}`
    : baseSlug;

  const fallbackMarkdownParts: string[] = [];
  if (pauta.angle) fallbackMarkdownParts.push(`> ${pauta.angle}`);
  if (pauta.summary) fallbackMarkdownParts.push(pauta.summary);
  if (pauta.whyNow) fallbackMarkdownParts.push(`## Por que agora\n\n${pauta.whyNow}`);
  if (pauta.facts.length > 0) {
    fallbackMarkdownParts.push(
      `## Fatos verificados\n\n${pauta.facts.map((f) => `- ${f}`).join("\n")}`
    );
  }
  if (pauta.outline.length > 0) {
    fallbackMarkdownParts.push(
      `## Estrutura sugerida\n\n${pauta.outline.map((o, i) => `${i + 1}. ${o}`).join("\n")}`
    );
  }

  const contentBase =
    pauta.draftMarkdown.trim() || fallbackMarkdownParts.join("\n\n").trim();
  const contentMd = pauta.disclosure?.trim()
    ? `${contentBase}\n\n---\n\n*${pauta.disclosure.trim()}*`
    : contentBase;

  const keywords = Array.isArray(pauta.seo?.keywords) ? pauta.seo.keywords : [];
  const sources = Array.isArray(pauta.sources)
    ? pauta.sources.map((s) => ({
        label: s.publisher ? `${s.title} (${s.publisher})` : s.title,
        url: s.url,
      }))
    : [];

  if (
    pauta.primarySource?.url &&
    !sources.some((s) => s.url === pauta.primarySource?.url)
  ) {
    sources.unshift({
      label: pauta.primarySource.publisher
        ? `Fonte primária (${pauta.primarySource.publisher})`
        : "Fonte primária",
      url: pauta.primarySource.url,
    });
  }

  let resolvedAuthorName = "Muse (Rascunho)";
  if (pauta.authorId) {
    const [primaryAuthor] = await db
      .select({ byline: museAuthors.byline })
      .from(museAuthors)
      .where(eq(museAuthors.id, pauta.authorId))
      .limit(1);
    if (primaryAuthor?.byline) {
      resolvedAuthorName = primaryAuthor.byline;
    }
  }

  const now = new Date();
  const [createdPost] = await db
    .insert(blogPosts)
    .values({
      projectId: ids.data.projectId,
      slug: finalSlug,
      title: pauta.title,
      deck: pauta.summary.slice(0, 500),
      contentMd,
      metaDescription: (pauta.seo?.meta_description ?? pauta.summary).slice(0, 320),
      primaryKeyword: (keywords[0] ?? "").slice(0, 120),
      secondaryKeywords: keywords.slice(1, 10),
      category: pauta.category || "Editorial",
      coverImageUrl: "",
      authorName: resolvedAuthorName,
      status: "draft", // NUNCA publica automaticamente
      sourceType: "muse",
      sourceClipping: pauta.externalId,
      sources,
      socialSnippets: pauta.social?.post
        ? {
            x: [
              pauta.social.post,
              ...(pauta.social.hashtags ?? []),
            ]
              .filter(Boolean)
              .join(" "),
          }
        : {},
      publishedAt: null,
      updatedAt: now,
    })
    .returning();

  await db
    .update(musePautas)
    .set({
      projectId: ids.data.projectId,
      blogPostId: createdPost.id,
      status: pauta.status === "pauta" ? "rascunho" : pauta.status,
      updatedAt: now,
    })
    .where(eq(musePautas.id, pauta.id));

  await db.insert(auditLogs).values({
    projectId: ids.data.projectId,
    source: "admin",
    action: "muse_pauta_promoted_to_draft",
    status: "ok",
    payload: {
      pautaId: pauta.id,
      externalId: pauta.externalId,
      blogPostId: createdPost.id,
    },
  });

  revalidatePath("/pautas");
  revalidatePath(`/pautas/${pauta.id}`);
  revalidatePath("/blog");

  return {
    ok: true as const,
    blogPostId: createdPost.id,
    alreadyExists: false,
  };
}

const MAX_AVATAR_CHARS = 950_000;

function isValidAvatarValue(val: string): boolean {
  if (!val) return true; // permite limpar avatar
  if (/^https?:\/\/\S+$/i.test(val)) return true;
  if (/^\/[^\s]+$/.test(val)) return true;
  if (/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(val)) return true;
  return false;
}

const updateAuthorSchema = z.object({
  id: z.string().uuid(),
  avatarUrl: z.string().trim().max(MAX_AVATAR_CHARS).optional(),
  isActive: z.boolean().optional(),
  defaultDisclosure: z.string().trim().max(2000).optional(),
});

export async function seedMuseAuthorsAction() {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }
  const result = await seedMuseAuthorsInDb();
  revalidatePath("/pautas");
  return { ok: true as const, ...result };
}

export async function updateMuseAuthorAction(input: z.infer<typeof updateAuthorSchema>) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }

  const parsed = updateAuthorSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: "Dados inválidos para atualizar autor." };
  }

  if (parsed.data.avatarUrl !== undefined && !isValidAvatarValue(parsed.data.avatarUrl)) {
    return {
      ok: false as const,
      error: "Avatar inválido. Use URL https://..., /... ou upload JPG/PNG/WEBP (até 950KB).",
    };
  }

  const db = getDb();
  const updateSet: Partial<typeof museAuthors.$inferInsert> = {
    updatedAt: new Date(),
  };
  if (parsed.data.avatarUrl !== undefined) updateSet.avatarUrl = parsed.data.avatarUrl;
  if (parsed.data.isActive !== undefined) updateSet.isActive = parsed.data.isActive;
  if (parsed.data.defaultDisclosure !== undefined) {
    updateSet.defaultDisclosure = parsed.data.defaultDisclosure;
  }

  const [updated] = await db
    .update(museAuthors)
    .set(updateSet)
    .where(eq(museAuthors.id, parsed.data.id))
    .returning();

  if (!updated) {
    return { ok: false as const, error: "Autor não encontrado." };
  }

  revalidatePath("/pautas");
  return { ok: true as const, author: updated };
}
