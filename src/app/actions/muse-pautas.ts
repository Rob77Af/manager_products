"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, isDatabaseConfigured } from "@/db";
import { auditLogs, blogPosts, musePautas } from "@/db/schema";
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

  const contentMd =
    pauta.draftMarkdown.trim() || fallbackMarkdownParts.join("\n\n").trim();

  const keywords = Array.isArray(pauta.seo?.keywords) ? pauta.seo.keywords : [];
  const sources = Array.isArray(pauta.sources)
    ? pauta.sources.map((s) => ({
        label: s.publisher ? `${s.title} (${s.publisher})` : s.title,
        url: s.url,
      }))
    : [];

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
      authorName: "Muse (Rascunho)",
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
