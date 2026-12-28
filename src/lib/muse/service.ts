import { randomUUID } from "crypto";
import type {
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
}

export interface MuseSkippedItemResult {
  external_id: string;
  reason: string;
}

export interface MuseImportResponseBody {
  ok: true;
  imported: number;
  skipped_duplicates: number;
  pautas: MuseImportedItemResult[];
  skipped: MuseSkippedItemResult[];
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
  created_at: string;
  source_urls: string[];
}

export interface MuseStoredPauta {
  id: string;
  externalId: string;
  dedupeKey: string;
  slot: MuseSlot;
  priority: number;
  category: string;
  status: MusePautaStatus;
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

/**
 * In-memory implementation of MuseRepository for fast, deterministic unit &
 * integration tests without requiring a live PostgreSQL instance.
 */
export function createInMemoryMuseRepository(): MuseRepository & {
  _batches: Map<string, MuseImportResponseBody>;
  _pautas: Map<string, MuseStoredPauta>;
  setPautaStatus(externalId: string, status: MusePautaStatus): void;
} {
  const batches = new Map<string, MuseImportResponseBody>();
  const pautas = new Map<string, MuseStoredPauta>();

  return {
    _batches: batches,
    _pautas: pautas,

    setPautaStatus(externalId: string, status: MusePautaStatus) {
      const item = pautas.get(externalId);
      if (item) {
        item.status = status;
        item.updatedAt = new Date();
      }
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

        const id = randomUUID();
        const title = item.title_suggestions[0] ?? item.external_id;

        staged.push({
          id,
          externalId: item.external_id,
          dedupeKey: item.dedupe_key,
          slot: batch.slot,
          priority: item.priority,
          category: item.category,
          status: "pauta", // SEMPRE forçado para pauta/rascunho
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
        });
      });

      const responseBody: MuseImportResponseBody = {
        ok: true,
        imported: imported.length,
        skipped_duplicates: skipped.length,
        pautas: imported,
        skipped,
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
