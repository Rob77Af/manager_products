import { z } from "zod";

export const MUSE_SCHEMA_VERSIONS = [1] as const;
export const MUSE_SLOTS = ["manha", "tarde", "noite", "extra"] as const;
export const MUSE_PAUTA_STATUSES = [
  "pauta",
  "rascunho",
  "publicada",
  "descartada",
] as const;
export const MUSE_ARTICLE_TYPES = ["pauta", "materia_propria"] as const;
export const MUSE_LICENSE_STATUSES = [
  "verificar",
  "livre",
  "licenciada",
] as const;

export type MuseSlot = (typeof MUSE_SLOTS)[number];
export type MusePautaStatus = (typeof MUSE_PAUTA_STATUSES)[number];
export type MuseArticleType = (typeof MUSE_ARTICLE_TYPES)[number];

export function isSafeHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

const safeHttpUrlSchema = z
  .string()
  .trim()
  .max(2048, "URL excede o limite de 2048 caracteres")
  .refine(isSafeHttpUrl, {
    message: "URL deve usar protocolo http:// ou https:// válido",
  });

const isoDateTimeSchema = z
  .string()
  .trim()
  .max(64)
  .refine((val) => !Number.isNaN(Date.parse(val)), {
    message: "Data/hora inválida (use formato ISO-8601 com timezone)",
  });

export const museQuoteSchema = z.object({
  text: z.string().trim().min(1).max(2000),
  author: z.string().trim().max(200).optional(),
  source_url: safeHttpUrlSchema.optional(),
});

export const museSourceSchema = z.object({
  title: z.string().trim().min(1).max(500),
  publisher: z.string().trim().max(200).optional(),
  url: safeHttpUrlSchema,
  published_at: isoDateTimeSchema.optional(),
});

export const museSeoSchema = z.object({
  slug: z.string().trim().max(180).optional(),
  meta_description: z.string().trim().max(500).optional(),
  keywords: z.array(z.string().trim().min(1).max(100)).max(30).optional(),
});

export const museImageCandidateSchema = z.object({
  page_url: safeHttpUrlSchema.optional(),
  image_url: safeHttpUrlSchema.optional(),
  credit: z.string().trim().max(300).optional(),
  license_status: z.enum(MUSE_LICENSE_STATUSES).optional(),
});

export const museImagesSchema = z.object({
  search_queries: z.array(z.string().trim().min(1).max(200)).max(20).optional(),
  candidates: z.array(museImageCandidateSchema).max(20).optional(),
});

export const museSocialSchema = z.object({
  post: z.string().trim().max(3000).optional(),
  hashtags: z.array(z.string().trim().min(1).max(100)).max(20).optional(),
});

export const museAuthorRefSchema = z.object({
  slug: z.string().trim().min(1, "author.slug não pode ser vazio").max(120),
});

export const musePrimarySourceSchema = z.object({
  publisher: z.string().trim().max(200).optional(),
  url: safeHttpUrlSchema,
  published_at: isoDateTimeSchema.optional(),
});

export const musePautaItemSchema = z.object({
  external_id: z.string().trim().min(1, "external_id é obrigatório").max(160),
  priority: z.number().int().min(1).max(100).default(1),
  category: z.string().trim().min(1).max(120).default("geral"),
  // Aceito no payload, mas SEMPRE ignorado na importação (forçado para "pauta")
  status: z.string().trim().max(60).optional(),
  title_suggestions: z
    .array(z.string().trim().min(1).max(300))
    .min(1, "Informe ao menos uma sugestão de título")
    .max(10),
  angle: z.string().trim().max(600).default(""),
  summary: z.string().trim().max(3000).default(""),
  why_now: z.string().trim().max(1500).default(""),
  facts: z.array(z.string().trim().min(1).max(1000)).max(50).default([]),
  quotes: z.array(museQuoteSchema).max(30).default([]),
  sources: z.array(museSourceSchema).max(30).default([]),
  seo: museSeoSchema.default({}),
  outline: z.array(z.string().trim().min(1).max(300)).max(30).default([]),
  draft_markdown: z.string().max(60_000).default(""),
  images: museImagesSchema.default({}),
  social: museSocialSchema.default({}),
  dedupe_key: z.string().trim().min(1, "dedupe_key é obrigatório").max(256),
  // Campos opcionais v1.1 (matérias próprias & autores virtuais BOTs)
  article_type: z.enum(MUSE_ARTICLE_TYPES).optional().default("pauta"),
  author: museAuthorRefSchema.optional(),
  coauthors: z.array(museAuthorRefSchema).max(10).optional().default([]),
  primary_source: musePrimarySourceSchema.optional(),
  disclosure: z.string().trim().max(2000).optional(),
  editorial_notes: z.string().trim().max(5000).optional(),
});

export const museImportBatchSchema = z.object({
  schema_version: z
    .number()
    .int()
    .refine((v) => v === 1, {
      message: "schema_version não suportada (versões suportadas: [1])",
    }),
  generated_at: isoDateTimeSchema,
  slot: z.enum(MUSE_SLOTS),
  pautas: z
    .array(musePautaItemSchema)
    .min(1, "O lote deve conter ao menos 1 pauta")
    .max(20, "Máximo de 20 pautas por lote"),
});

export const musePatchPautaSchema = z
  .object({
    priority: z.number().int().min(1).max(100).optional(),
    category: z.string().trim().min(1).max(120).optional(),
    title_suggestions: z.array(z.string().trim().min(1).max(300)).min(1).max(10).optional(),
    angle: z.string().trim().max(600).optional(),
    summary: z.string().trim().max(3000).optional(),
    why_now: z.string().trim().max(1500).optional(),
    facts: z.array(z.string().trim().min(1).max(1000)).max(50).optional(),
    quotes: z.array(museQuoteSchema).max(30).optional(),
    sources: z.array(museSourceSchema).max(30).optional(),
    seo: museSeoSchema.optional(),
    outline: z.array(z.string().trim().min(1).max(300)).max(30).optional(),
    draft_markdown: z.string().max(60_000).optional(),
    images: museImagesSchema.optional(),
    social: museSocialSchema.optional(),
    article_type: z.enum(MUSE_ARTICLE_TYPES).optional(),
    primary_source: musePrimarySourceSchema.nullable().optional(),
    disclosure: z.string().trim().max(2000).optional(),
    editorial_notes: z.string().trim().max(5000).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Informe ao menos um campo atualizável",
  });

export type MusePautaInput = z.infer<typeof musePautaItemSchema>;
export type MuseImportBatchInput = z.infer<typeof museImportBatchSchema>;
export type MusePatchPautaInput = z.infer<typeof musePatchPautaSchema>;

export function formatZodIssues(error: z.ZodError): Array<{ path: string; message: string }> {
  return error.issues.map((issue) => ({
    path: issue.path.join(".") || "$",
    message: issue.message,
  }));
}
