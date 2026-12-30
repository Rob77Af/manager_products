import { and, asc, desc, eq, gte, inArray } from "drizzle-orm";
import { getDb } from "@/db";
import {
  auditLogs,
  blogPosts,
  museAuthors,
  museImportBatches,
  musePautas,
  projects,
} from "@/db/schema";
import {
  MUSE_INITIAL_AUTHORS,
  toAuthorContextItem,
  type MuseAuthorContextItem,
  type MuseAuthorSeedInput,
} from "./authors";
import {
  buildPautaAdminUrl,
  extractRawPautaPayload,
  MUSE_DEDUPE_WINDOW_DAYS,
  normalizeAuthorSlug,
  resolveItemAuthors,
  type MuseEditorialContextBody,
  type MuseImportedItemResult,
  type MuseImportParams,
  type MuseImportResponseBody,
  type MuseImportResult,
  type MuseImportWarning,
  type MusePatchOutcome,
  type MuseRecentPautaSummary,
  type MuseRepository,
  type MuseSeedAuthorsResult,
  type MuseSkippedItemResult,
} from "./service";
import type { MusePatchPautaInput } from "./schemas";

function isUniqueViolation(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const record = err as { code?: string; cause?: { code?: string } };
  return record.code === "23505" || record.cause?.code === "23505";
}

export async function seedMuseAuthorsInDb(
  seedList: readonly MuseAuthorSeedInput[] = MUSE_INITIAL_AUTHORS
): Promise<MuseSeedAuthorsResult> {
  const db = getDb();
  const now = new Date();

  const insertedRows = await db
    .insert(museAuthors)
    .values(
      seedList.map((author) => ({
        slug: normalizeAuthorSlug(author.slug),
        byline: author.byline,
        name: author.name,
        role: author.role,
        region: author.region,
        avatarUrl: author.avatarUrl,
        bio: author.bio,
        voiceGuide: author.voiceGuide as unknown as Record<string, unknown>,
        beats: author.beats,
        isActive: author.isActive,
        defaultDisclosure: author.defaultDisclosure,
        createdAt: now,
        updatedAt: now,
      }))
    )
    .onConflictDoNothing({ target: museAuthors.slug })
    .returning({ id: museAuthors.id });

  const allAuthors = await db.select({ id: museAuthors.id }).from(museAuthors);
  const inserted = insertedRows.length;
  const existing = Math.max(0, seedList.length - inserted);

  return {
    inserted,
    existing,
    total: allAuthors.length,
  };
}

export async function listActiveMuseAuthorsFromDb(): Promise<MuseAuthorContextItem[]> {
  const db = getDb();
  const rows = await db
    .select()
    .from(museAuthors)
    .where(eq(museAuthors.isActive, true))
    .orderBy(asc(museAuthors.slug));

  return rows.map((row) => toAuthorContextItem(row));
}

export function createDrizzleMuseRepository(): MuseRepository {
  return {
    seedAuthors: seedMuseAuthorsInDb,
    listActiveAuthors: listActiveMuseAuthorsFromDb,

    async importBatch(params: MuseImportParams): Promise<MuseImportResult> {
      const db = getDb();
      const { idempotencyKey, batch, rawPayload, adminBaseUrl } = params;
      const now = params.now ?? new Date();
      const generatedAt = new Date(batch.generated_at);

      try {
        return await db.transaction(async (tx) => {
          // 1. Idempotency check
          const [existingBatch] = await tx
            .select()
            .from(museImportBatches)
            .where(eq(museImportBatches.idempotencyKey, idempotencyKey))
            .limit(1);

          if (existingBatch) {
            return {
              httpStatus: 200 as const,
              replayed: true,
              body: existingBatch.responseBody as unknown as MuseImportResponseBody,
            };
          }

          // 2. Resolve optional project (from API key or MUSE_DEFAULT_PROJECT_SLUG)
          let defaultProjectId: string | null = params.projectId ?? null;
          if (!defaultProjectId) {
            const defaultProjectSlug = process.env.MUSE_DEFAULT_PROJECT_SLUG?.trim();
            if (defaultProjectSlug) {
              const [proj] = await tx
                .select({ id: projects.id })
                .from(projects)
                .where(eq(projects.slug, defaultProjectSlug))
                .limit(1);
              defaultProjectId = proj?.id ?? null;
            }
          }

          // 3. Deduplication lookup: external_id (all time) + dedupe_key (last 14 days)
          const externalIds = batch.pautas.map((p) => p.external_id);
          const dedupeKeys = batch.pautas.map((p) => p.dedupe_key);
          const dedupeCutoff = new Date(
            now.getTime() - MUSE_DEDUPE_WINDOW_DAYS * 24 * 60 * 60 * 1000
          );

          // Collect referenced author slugs for a single batch lookup
          const referencedAuthorSlugs = Array.from(
            new Set(
              batch.pautas.flatMap((p) => [
                ...(p.author?.slug ? [normalizeAuthorSlug(p.author.slug)] : []),
                ...(p.coauthors ?? []).map((c) => normalizeAuthorSlug(c.slug)),
              ])
            )
          );

          const [existingExternalRows, existingDedupeRows, matchedAuthors] = await Promise.all([
            tx
              .select({ externalId: musePautas.externalId })
              .from(musePautas)
              .where(inArray(musePautas.externalId, externalIds)),
            tx
              .select({ dedupeKey: musePautas.dedupeKey })
              .from(musePautas)
              .where(
                and(
                  inArray(musePautas.dedupeKey, dedupeKeys),
                  gte(musePautas.createdAt, dedupeCutoff)
                )
              ),
            referencedAuthorSlugs.length > 0
              ? tx
                  .select()
                  .from(museAuthors)
                  .where(inArray(museAuthors.slug, referencedAuthorSlugs))
              : Promise.resolve([]),
          ]);

          const authorsBySlug = new Map(
            matchedAuthors.map((a) => [normalizeAuthorSlug(a.slug), a])
          );

          const seenExternalIds = new Set(existingExternalRows.map((r) => r.externalId));
          const seenDedupeKeys = new Set(existingDedupeRows.map((r) => r.dedupeKey));

          const toInsert: Array<{
            index: number;
            item: (typeof batch.pautas)[number];
            resolvedAuthors: ReturnType<typeof resolveItemAuthors>;
          }> = [];
          const skipped: MuseSkippedItemResult[] = [];
          const warnings: MuseImportWarning[] = [];

          batch.pautas.forEach((item, index) => {
            if (seenExternalIds.has(item.external_id)) {
              skipped.push({
                external_id: item.external_id,
                reason: "external_id já existe",
              });
              return;
            }
            if (seenDedupeKeys.has(item.dedupe_key)) {
              skipped.push({
                external_id: item.external_id,
                reason: "dedupe_key já existe",
              });
              return;
            }

            seenExternalIds.add(item.external_id);
            seenDedupeKeys.add(item.dedupe_key);

            const resolvedAuthors = resolveItemAuthors(item, authorsBySlug);
            if (resolvedAuthors.warnings.length > 0) {
              warnings.push(...resolvedAuthors.warnings);
            }

            toInsert.push({ index, item, resolvedAuthors });
          });

          // 4. Create batch record first
          const [createdBatch] = await tx
            .insert(museImportBatches)
            .values({
              idempotencyKey,
              schemaVersion: batch.schema_version,
              slot: batch.slot,
              generatedAt,
              receivedAt: now,
              rawPayload,
              responseStatus: 201,
              responseBody: {},
              importedCount: toInsert.length,
              skippedCount: skipped.length,
              createdAt: now,
            })
            .returning();

          // 5. Insert valid non-duplicate pautas with status ALWAYS forced to "pauta"
          const imported: MuseImportedItemResult[] = [];
          if (toInsert.length > 0) {
            const insertedRows = await tx
              .insert(musePautas)
              .values(
                toInsert.map(({ index, item, resolvedAuthors }) => ({
                  batchId: createdBatch.id,
                  projectId: defaultProjectId,
                  externalId: item.external_id,
                  dedupeKey: item.dedupe_key,
                  slot: batch.slot,
                  priority: item.priority,
                  category: item.category,
                  status: "pauta" as const,
                  articleType: item.article_type ?? "pauta",
                  authorId: resolvedAuthors.authorId,
                  coauthorIds: resolvedAuthors.coauthorIds,
                  primarySource: item.primary_source ?? null,
                  disclosure: resolvedAuthors.disclosure,
                  editorialNotes: item.editorial_notes ?? "",
                  title: item.title_suggestions[0] ?? item.external_id,
                  titleSuggestions: item.title_suggestions,
                  angle: item.angle,
                  summary: item.summary,
                  whyNow: item.why_now,
                  facts: item.facts,
                  quotes: item.quotes,
                  sources: item.sources,
                  seo: item.seo,
                  outline: item.outline,
                  draftMarkdown: item.draft_markdown,
                  images: item.images,
                  social: item.social,
                  rawPayload: extractRawPautaPayload(rawPayload, index, item),
                  generatedAt,
                  receivedAt: now,
                  createdAt: now,
                  updatedAt: now,
                }))
              )
              .returning({
                id: musePautas.id,
                externalId: musePautas.externalId,
                articleType: musePautas.articleType,
              });

            const metaByExternalId = new Map(
              toInsert.map((entry) => [entry.item.external_id, entry.resolvedAuthors])
            );

            for (const row of insertedRows) {
              const resolved = metaByExternalId.get(row.externalId);
              imported.push({
                external_id: row.externalId,
                id: row.id,
                admin_url: buildPautaAdminUrl(adminBaseUrl, row.id),
                status: "pauta",
                article_type: row.articleType,
                ...(resolved?.authorSlug ? { author_slug: resolved.authorSlug } : {}),
                ...(resolved && resolved.coauthorSlugs.length > 0
                  ? { coauthor_slugs: resolved.coauthorSlugs }
                  : {}),
              });
            }
          }

          const responseBody: MuseImportResponseBody = {
            ok: true,
            imported: imported.length,
            skipped_duplicates: skipped.length,
            pautas: imported,
            skipped,
            warnings,
          };

          // 6. Persist exact response body for idempotent replay
          await tx
            .update(museImportBatches)
            .set({
              responseBody: responseBody as unknown as Record<string, unknown>,
              importedCount: imported.length,
              skippedCount: skipped.length,
            })
            .where(eq(museImportBatches.id, createdBatch.id));

          // 7. Audit log
          await tx.insert(auditLogs).values({
            projectId: defaultProjectId,
            source: "api",
            action: "muse_pautas_imported",
            status: "ok",
            payload: {
              batchId: createdBatch.id,
              idempotencyKey,
              slot: batch.slot,
              imported: imported.length,
              skipped: skipped.length,
              warningsCount: warnings.length,
            },
          });

          return {
            httpStatus: 201 as const,
            replayed: false,
            body: responseBody,
          };
        });
      } catch (err) {
        // Handle concurrent replay race condition on Idempotency-Key
        if (isUniqueViolation(err)) {
          const [existingBatch] = await db
            .select()
            .from(museImportBatches)
            .where(eq(museImportBatches.idempotencyKey, idempotencyKey))
            .limit(1);
          if (existingBatch) {
            return {
              httpStatus: 200 as const,
              replayed: true,
              body: existingBatch.responseBody as unknown as MuseImportResponseBody,
            };
          }
        }
        throw err;
      }
    },

    async listRecentPautas(days: number, now = new Date()): Promise<MuseRecentPautaSummary[]> {
      const db = getDb();
      const cutoff = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

      const rows = await db
        .select({
          externalId: musePautas.externalId,
          title: musePautas.title,
          dedupeKey: musePautas.dedupeKey,
          status: musePautas.status,
          articleType: musePautas.articleType,
          createdAt: musePautas.createdAt,
          sources: musePautas.sources,
        })
        .from(musePautas)
        .where(gte(musePautas.createdAt, cutoff))
        .orderBy(desc(musePautas.createdAt))
        .limit(500);

      return rows.map((row) => ({
        external_id: row.externalId,
        title: row.title,
        dedupe_key: row.dedupeKey,
        status: row.status,
        article_type: row.articleType,
        created_at: row.createdAt.toISOString(),
        source_urls: Array.isArray(row.sources)
          ? row.sources
              .map((s) => (s && typeof s.url === "string" ? s.url : null))
              .filter((u): u is string => Boolean(u))
          : [],
      }));
    },

    async patchPautaByExternalId(
      externalId: string,
      patch: MusePatchPautaInput,
      now = new Date()
    ): Promise<MusePatchOutcome> {
      const db = getDb();

      const [existing] = await db
        .select()
        .from(musePautas)
        .where(eq(musePautas.externalId, externalId))
        .limit(1);

      if (!existing) {
        return { ok: false, status: 404, error: "Pauta não encontrada." };
      }

      if (existing.status === "publicada") {
        return {
          ok: false,
          status: 409,
          error: "Pauta já publicada não pode ser alterada pela integração Muse.",
        };
      }

      const updateValues: Partial<typeof musePautas.$inferInsert> = {
        updatedAt: now,
      };
      if (patch.priority !== undefined) updateValues.priority = patch.priority;
      if (patch.category !== undefined) updateValues.category = patch.category;
      if (patch.title_suggestions !== undefined) {
        updateValues.titleSuggestions = patch.title_suggestions;
        updateValues.title = patch.title_suggestions[0] ?? existing.title;
      }
      if (patch.angle !== undefined) updateValues.angle = patch.angle;
      if (patch.summary !== undefined) updateValues.summary = patch.summary;
      if (patch.why_now !== undefined) updateValues.whyNow = patch.why_now;
      if (patch.facts !== undefined) updateValues.facts = patch.facts;
      if (patch.quotes !== undefined) updateValues.quotes = patch.quotes;
      if (patch.sources !== undefined) updateValues.sources = patch.sources;
      if (patch.seo !== undefined) updateValues.seo = patch.seo;
      if (patch.outline !== undefined) updateValues.outline = patch.outline;
      if (patch.draft_markdown !== undefined) updateValues.draftMarkdown = patch.draft_markdown;
      if (patch.images !== undefined) updateValues.images = patch.images;
      if (patch.social !== undefined) updateValues.social = patch.social;
      if (patch.article_type !== undefined) updateValues.articleType = patch.article_type;
      if (patch.primary_source !== undefined) updateValues.primarySource = patch.primary_source;
      if (patch.disclosure !== undefined) updateValues.disclosure = patch.disclosure;
      if (patch.editorial_notes !== undefined) updateValues.editorialNotes = patch.editorial_notes;

      const [updated] = await db
        .update(musePautas)
        .set(updateValues)
        .where(eq(musePautas.id, existing.id))
        .returning({
          id: musePautas.id,
          externalId: musePautas.externalId,
          status: musePautas.status,
          updatedAt: musePautas.updatedAt,
        });

      return {
        ok: true,
        pauta: {
          external_id: updated.externalId,
          id: updated.id,
          status: updated.status,
          updated_at: updated.updatedAt.toISOString(),
        },
      };
    },
  };
}

export async function fetchMuseEditorialContext(
  projectSlug?: string | null
): Promise<MuseEditorialContextBody> {
  const db = getDb();

  let targetProject: typeof projects.$inferSelect | null = null;
  const slugToFind = projectSlug?.trim() || process.env.MUSE_DEFAULT_PROJECT_SLUG?.trim() || null;

  if (slugToFind) {
    const [proj] = await db
      .select()
      .from(projects)
      .where(eq(projects.slug, slugToFind))
      .limit(1);
    targetProject = proj ?? null;
  }

  const [publishedPosts, allPostsMeta, activeAuthors] = await Promise.all([
    db
      .select({
        title: blogPosts.title,
        slug: blogPosts.slug,
        category: blogPosts.category,
        authorName: blogPosts.authorName,
        primaryKeyword: blogPosts.primaryKeyword,
        secondaryKeywords: blogPosts.secondaryKeywords,
        publishedAt: blogPosts.publishedAt,
        createdAt: blogPosts.createdAt,
        projectId: blogPosts.projectId,
      })
      .from(blogPosts)
      .where(
        targetProject
          ? and(eq(blogPosts.status, "published"), eq(blogPosts.projectId, targetProject.id))
          : eq(blogPosts.status, "published")
      )
      .orderBy(desc(blogPosts.publishedAt), desc(blogPosts.createdAt))
      .limit(20),
    db
      .select({
        category: blogPosts.category,
        primaryKeyword: blogPosts.primaryKeyword,
        secondaryKeywords: blogPosts.secondaryKeywords,
      })
      .from(blogPosts)
      .where(targetProject ? eq(blogPosts.projectId, targetProject.id) : undefined)
      .limit(200),
    listActiveMuseAuthorsFromDb(),
  ]);

  const categories = new Set<string>();
  const tags = new Set<string>();

  for (const row of allPostsMeta) {
    if (row.category?.trim()) categories.add(row.category.trim());
    if (row.primaryKeyword?.trim()) tags.add(row.primaryKeyword.trim());
    if (Array.isArray(row.secondaryKeywords)) {
      for (const kw of row.secondaryKeywords) {
        if (kw?.trim()) tags.add(kw.trim());
      }
    }
  }

  const baseUrl = targetProject?.baseUrl?.replace(/\/+$/, "") ?? "";

  return {
    ok: true as const,
    project: targetProject ? { slug: targetProject.slug, name: targetProject.name } : null,
    categories: Array.from(categories).sort(),
    tags: Array.from(tags).sort().slice(0, 100),
    authors: activeAuthors,
    recent_published_posts: publishedPosts.map((p) => ({
      title: p.title,
      slug: p.slug,
      category: p.category,
      url: baseUrl ? `${baseUrl}/blog/${p.slug}` : `/blog/${p.slug}`,
      published_at: (p.publishedAt ?? p.createdAt).toISOString(),
    })),
  };
}
