import { randomUUID } from "crypto";
import {
  MUSE_INITIAL_AUTHORS,
  toAuthorContextItem,
  type MuseAuthorContextItem,
  type MuseAuthorRecord,
  type MuseAuthorSeedInput,
} from "./authors";
import type {
  MuseArticleType,
  MuseImportBatchInput,
  MusePatchPautaInput,
  MusePautaInput,
  MusePautaStatus,
  MuseSlot,
} from "./schemas";

export const MUSE_DEDUPE_WINDOW_DAYS = 14;

export interface MuseImportedItemResult {
  external_id: string;
  id: string;
  admin_url: string;
  status: "pauta";
  article_type: MuseArticleType;
  author_slug?: string | null;
  coauthor_slugs?: string[];
}

export interface MuseSkippedItemResult {
  external_id: string;
  reason: string;
}

export interface MuseImportWarning {
  external_id: string;
  field: "author" | "coauthors";
  slug: string;
  reason: string;
}

export interface MuseImportResponseBody {
  ok: true;
  imported: number;
  skipped_duplicates: number;
  pautas: MuseImportedItemResult[];
  skipped: MuseSkippedItemResult[];
  warnings: MuseImportWarning[];
}

export interface MuseImportResult {
  httpStatus: 200 | 201;
  replayed: boolean;
  body: MuseImportResponseBody;
}

export interface MuseRecentPautaSummary {
  external_id: string;
  title: string;
  dedupe_key: string;
  status: MusePautaStatus;
  article_type: MuseArticleType;
  created_at: string;
  source_urls: string[];
}

export interface MuseSeedAuthorsResult {
  inserted: number;
  existing: number;
  total: number;
}

export interface MuseEditorialContextBody {
  ok: true;
  project: { slug: string; name: string } | null;
  categories: string[];
  tags: string[];
  authors: MuseAuthorContextItem[];
  recent_published_posts: Array<{
    title: string;
    slug: string;
    category: string;
    url: string;
    published_at: string;
  }>;
}

export interface MuseStoredPauta {
  id: string;
  externalId: string;
  dedupeKey: string;
  slot: MuseSlot;
  priority: number;
  category: string;
  status: MusePautaStatus;
  articleType: MuseArticleType;
  authorId: string | null;
  authorSlug: string | null;
  coauthorIds: string[];
  coauthorSlugs: string[];
  primarySource: MusePautaInput["primary_source"] | null;
  disclosure: string;
  editorialNotes: string;
  title: string;
  titleSuggestions: string[];
  angle: string;
  summary: string;
  whyNow: string;
  facts: string[];
  quotes: MusePautaInput["quotes"];
  sources: MusePautaInput["sources"];
  seo: MusePautaInput["seo"];
  outline: string[];
  draftMarkdown: string;
  images: MusePautaInput["images"];
  social: MusePautaInput["social"];
  rawPayload: Record<string, unknown>;
  generatedAt: Date;
  receivedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface MuseImportParams {
  idempotencyKey: string;
  batch: MuseImportBatchInput;
  rawPayload: Record<string, unknown>;
  adminBaseUrl: string;
  projectId?: string | null;
  now?: Date;
}

export interface MusePatchResult {
  ok: true;
  pauta: {
    external_id: string;
    id: string;
    status: MusePautaStatus;
    updated_at: string;
  };
}

export type MusePatchOutcome =
  | MusePatchResult
  | { ok: false; status: 404 | 409; error: string };

export interface MuseRepository {
  importBatch(params: MuseImportParams): Promise<MuseImportResult>;
  listRecentPautas(days: number, now?: Date): Promise<MuseRecentPautaSummary[]>;
  patchPautaByExternalId(
    externalId: string,
    patch: MusePatchPautaInput,
    now?: Date
  ): Promise<MusePatchOutcome>;
  seedAuthors(authors?: readonly MuseAuthorSeedInput[]): Promise<MuseSeedAuthorsResult>;
  listActiveAuthors(): Promise<MuseAuthorContextItem[]>;
}

export function buildPautaAdminUrl(adminBaseUrl: string, id: string): string {
  const cleanBase = adminBaseUrl.replace(/\/+$/, "");
  return `${cleanBase}/pautas/${id}`;
}

export function extractRawPautaPayload(
  rawBatchPayload: Record<string, unknown>,
  index: number,
  fallback: MusePautaInput
): Record<string, unknown> {
  const rawList = rawBatchPayload.pautas;
  if (Array.isArray(rawList) && rawList[index] && typeof rawList[index] === "object") {
    return rawList[index] as Record<string, unknown>;
  }
  return fallback as unknown as Record<string, unknown>;
}

export function normalizeAuthorSlug(slug: string): string {
  return slug.trim().toLowerCase();
}

export function resolveItemAuthors<
  TAuthor extends { id: string; slug: string; isActive: boolean; defaultDisclosure: string }
>(
  item: MusePautaInput,
  authorsBySlug: Map<string, TAuthor>
): {
  authorId: string | null;
  authorSlug: string | null;
  coauthorIds: string[];
  coauthorSlugs: string[];
  disclosure: string;
  warnings: MuseImportWarning[];
} {
  const warnings: MuseImportWarning[] = [];
  let authorId: string | null = null;
  let authorSlug: string | null = null;
  let primaryAuthor: TAuthor | null = null;

  if (item.author?.slug) {
    const cleanSlug = normalizeAuthorSlug(item.author.slug);
    const found = authorsBySlug.get(cleanSlug);
    if (found && found.isActive) {
      authorId = found.id;
      authorSlug = found.slug;
      primaryAuthor = found;
    } else {
      warnings.push({
        external_id: item.external_id,
        field: "author",
        slug: item.author.slug,
        reason: found
          ? `Autor inativo ignorado: ${item.author.slug}`
          : `Autor desconhecido ignorado: ${item.author.slug}`,
      });
    }
  }

  const coauthorIds: string[] = [];
  const coauthorSlugs: string[] = [];
  const seenCoauthorIds = new Set<string>(authorId ? [authorId] : []);

  for (const coRef of item.coauthors ?? []) {
    const cleanSlug = normalizeAuthorSlug(coRef.slug);
    const found = authorsBySlug.get(cleanSlug);
    if (found && found.isActive) {
      if (!seenCoauthorIds.has(found.id)) {
        seenCoauthorIds.add(found.id);
        coauthorIds.push(found.id);
        coauthorSlugs.push(found.slug);
      }
    } else {
      warnings.push({
        external_id: item.external_id,
        field: "coauthors",
        slug: coRef.slug,
        reason: found
          ? `Coautor inativo ignorado: ${coRef.slug}`
          : `Coautor desconhecido ignorado: ${coRef.slug}`,
      });
    }
  }

  const explicitDisclosure = item.disclosure?.trim() ?? "";
  const disclosure = explicitDisclosure || primaryAuthor?.defaultDisclosure || "";

  return {
    authorId,
    authorSlug,
    coauthorIds,
    coauthorSlugs,
    disclosure,
    warnings,
  };
}

/**
 * In-memory implementation of MuseRepository for fast, deterministic unit &
 * integration tests without requiring a live PostgreSQL instance.
 */
export function createInMemoryMuseRepository(): MuseRepository & {
  _batches: Map<string, MuseImportResponseBody>;
  _pautas: Map<string, MuseStoredPauta>;
  _authors: Map<string, MuseAuthorRecord>;
  setPautaStatus(externalId: string, status: MusePautaStatus): void;
} {
  const batches = new Map<string, MuseImportResponseBody>();
  const pautas = new Map<string, MuseStoredPauta>();
  const authors = new Map<string, MuseAuthorRecord>();

  return {
    _batches: batches,
    _pautas: pautas,
    _authors: authors,

    setPautaStatus(externalId: string, status: MusePautaStatus) {
      const item = pautas.get(externalId);
      if (item) {
        item.status = status;
        item.updatedAt = new Date();
      }
    },

    async seedAuthors(seedList = MUSE_INITIAL_AUTHORS): Promise<MuseSeedAuthorsResult> {
      let inserted = 0;
      let existing = 0;
      const now = new Date();

      for (const item of seedList) {
        const key = normalizeAuthorSlug(item.slug);
        if (authors.has(key)) {
          existing += 1;
          continue;
        }
        authors.set(key, {
          ...item,
          slug: key,
          id: randomUUID(),
          createdAt: now,
          updatedAt: now,
        });
        inserted += 1;
      }

      return {
        inserted,
        existing,
        total: authors.size,
      };
    },

    async listActiveAuthors(): Promise<MuseAuthorContextItem[]> {
      return Array.from(authors.values())
        .filter((a) => a.isActive)
        .sort((a, b) => a.slug.localeCompare(b.slug))
        .map((a) => toAuthorContextItem(a));
    },

    async importBatch({ idempotencyKey, batch, rawPayload, adminBaseUrl, now = new Date() }) {
      const existingBatch = batches.get(idempotencyKey);
      if (existingBatch) {
        return {
          httpStatus: 200,
          replayed: true,
          body: existingBatch,
        };
      }

      const dedupeCutoff = new Date(
        now.getTime() - MUSE_DEDUPE_WINDOW_DAYS * 24 * 60 * 60 * 1000
      );

      const existingExternalIds = new Set<string>();
      const existingDedupeKeys = new Set<string>();

      for (const p of pautas.values()) {
        existingExternalIds.add(p.externalId);
        if (p.createdAt.getTime() >= dedupeCutoff.getTime()) {
          existingDedupeKeys.add(p.dedupeKey);
        }
      }

      const imported: MuseImportedItemResult[] = [];
      const skipped: MuseSkippedItemResult[] = [];
      const warnings: MuseImportWarning[] = [];
      const staged: MuseStoredPauta[] = [];
      const generatedAt = new Date(batch.generated_at);

      batch.pautas.forEach((item, index) => {
        if (existingExternalIds.has(item.external_id)) {
          skipped.push({
            external_id: item.external_id,
            reason: "external_id já existe",
          });
          return;
        }
        if (existingDedupeKeys.has(item.dedupe_key)) {
          skipped.push({
            external_id: item.external_id,
            reason: "dedupe_key já existe",
          });
          return;
        }

        existingExternalIds.add(item.external_id);
        existingDedupeKeys.add(item.dedupe_key);

        const resolvedAuthors = resolveItemAuthors(item, authors);
        if (resolvedAuthors.warnings.length > 0) {
          warnings.push(...resolvedAuthors.warnings);
        }

        const id = randomUUID();
        const title = item.title_suggestions[0] ?? item.external_id;
        const articleType = item.article_type ?? "pauta";

        staged.push({
          id,
          externalId: item.external_id,
          dedupeKey: item.dedupe_key,
          slot: batch.slot,
          priority: item.priority,
          category: item.category,
          status: "pauta", // SEMPRE forçado para pauta/rascunho
          articleType,
          authorId: resolvedAuthors.authorId,
          authorSlug: resolvedAuthors.authorSlug,
          coauthorIds: resolvedAuthors.coauthorIds,
          coauthorSlugs: resolvedAuthors.coauthorSlugs,
          primarySource: item.primary_source ?? null,
          disclosure: resolvedAuthors.disclosure,
          editorialNotes: item.editorial_notes ?? "",
          title,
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
        });

        imported.push({
          external_id: item.external_id,
          id,
          admin_url: buildPautaAdminUrl(adminBaseUrl, id),
          status: "pauta",
          article_type: articleType,
          ...(resolvedAuthors.authorSlug ? { author_slug: resolvedAuthors.authorSlug } : {}),
          ...(resolvedAuthors.coauthorSlugs.length > 0
            ? { coauthor_slugs: resolvedAuthors.coauthorSlugs }
            : {}),
        });
      });

      const responseBody: MuseImportResponseBody = {
        ok: true,
        imported: imported.length,
        skipped_duplicates: skipped.length,
        pautas: imported,
        skipped,
        warnings,
      };

      // Commit atomically in memory
      for (const item of staged) {
        pautas.set(item.externalId, item);
      }
      batches.set(idempotencyKey, responseBody);

      return {
        httpStatus: 201,
        replayed: false,
        body: responseBody,
      };
    },

    async listRecentPautas(days: number, now = new Date()) {
      const cutoff = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
      return Array.from(pautas.values())
        .filter((p) => p.createdAt.getTime() >= cutoff.getTime())
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        .map((p) => ({
          external_id: p.externalId,
          title: p.title,
          dedupe_key: p.dedupeKey,
          status: p.status,
          article_type: p.articleType,
          created_at: p.createdAt.toISOString(),
          source_urls: p.sources.map((s) => s.url),
        }));
    },

    async patchPautaByExternalId(externalId: string, patch: MusePatchPautaInput, now = new Date()) {
      const existing = pautas.get(externalId);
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

      if (patch.priority !== undefined) existing.priority = patch.priority;
      if (patch.category !== undefined) existing.category = patch.category;
      if (patch.title_suggestions !== undefined) {
        existing.titleSuggestions = patch.title_suggestions;
        existing.title = patch.title_suggestions[0] ?? existing.title;
      }
      if (patch.angle !== undefined) existing.angle = patch.angle;
      if (patch.summary !== undefined) existing.summary = patch.summary;
      if (patch.why_now !== undefined) existing.whyNow = patch.why_now;
      if (patch.facts !== undefined) existing.facts = patch.facts;
      if (patch.quotes !== undefined) existing.quotes = patch.quotes;
      if (patch.sources !== undefined) existing.sources = patch.sources;
      if (patch.seo !== undefined) existing.seo = patch.seo;
      if (patch.outline !== undefined) existing.outline = patch.outline;
      if (patch.draft_markdown !== undefined) existing.draftMarkdown = patch.draft_markdown;
      if (patch.images !== undefined) existing.images = patch.images;
      if (patch.social !== undefined) existing.social = patch.social;
      if (patch.article_type !== undefined) existing.articleType = patch.article_type;
      if (patch.primary_source !== undefined) existing.primarySource = patch.primary_source;
      if (patch.disclosure !== undefined) existing.disclosure = patch.disclosure;
      if (patch.editorial_notes !== undefined) existing.editorialNotes = patch.editorial_notes;
      existing.updatedAt = now;

      return {
        ok: true,
        pauta: {
          external_id: existing.externalId,
          id: existing.id,
          status: existing.status,
          updated_at: existing.updatedAt.toISOString(),
        },
      };
    },
  };
}
