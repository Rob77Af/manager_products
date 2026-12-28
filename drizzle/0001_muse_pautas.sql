-- Migration: Muse Editorial Pautas Integration
-- Safe to run on PostgreSQL (Neon / Supabase) with timezone-aware timestamps (America/Sao_Paulo operational tz)

DO $$ BEGIN
  CREATE TYPE "muse_slot" AS ENUM ('manha', 'tarde', 'noite', 'extra');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "muse_pauta_status" AS ENUM ('pauta', 'rascunho', 'publicada', 'descartada');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "muse_import_batches" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "idempotency_key" text NOT NULL,
  "schema_version" integer DEFAULT 1 NOT NULL,
  "slot" "muse_slot" NOT NULL,
  "generated_at" timestamp with time zone NOT NULL,
  "received_at" timestamp with time zone DEFAULT now() NOT NULL,
  "raw_payload" jsonb NOT NULL,
  "response_status" integer DEFAULT 201 NOT NULL,
  "response_body" jsonb NOT NULL,
  "imported_count" integer DEFAULT 0 NOT NULL,
  "skipped_count" integer DEFAULT 0 NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS "muse_import_batches_idempotency_key_uidx"
  ON "muse_import_batches" ("idempotency_key");

CREATE INDEX IF NOT EXISTS "muse_import_batches_slot_received_idx"
  ON "muse_import_batches" ("slot", "received_at");

CREATE TABLE IF NOT EXISTS "muse_pautas" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "batch_id" uuid NOT NULL REFERENCES "muse_import_batches"("id") ON DELETE CASCADE,
  "project_id" uuid REFERENCES "projects"("id") ON DELETE SET NULL,
  "blog_post_id" uuid REFERENCES "blog_posts"("id") ON DELETE SET NULL,
  "external_id" text NOT NULL,
  "dedupe_key" text NOT NULL,
  "slot" "muse_slot" NOT NULL,
  "priority" integer DEFAULT 1 NOT NULL,
  "category" text DEFAULT 'geral' NOT NULL,
  "status" "muse_pauta_status" DEFAULT 'pauta' NOT NULL,
  "title" text NOT NULL,
  "title_suggestions" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "angle" text DEFAULT '' NOT NULL,
  "summary" text DEFAULT '' NOT NULL,
  "why_now" text DEFAULT '' NOT NULL,
  "facts" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "quotes" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "sources" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "seo" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "outline" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "draft_markdown" text DEFAULT '' NOT NULL,
  "images" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "social" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "raw_payload" jsonb NOT NULL,
  "generated_at" timestamp with time zone NOT NULL,
  "received_at" timestamp with time zone DEFAULT now() NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS "muse_pautas_external_id_uidx"
  ON "muse_pautas" ("external_id");

CREATE INDEX IF NOT EXISTS "muse_pautas_dedupe_key_created_idx"
  ON "muse_pautas" ("dedupe_key", "created_at");

CREATE INDEX IF NOT EXISTS "muse_pautas_slot_created_idx"
  ON "muse_pautas" ("slot", "created_at");

CREATE INDEX IF NOT EXISTS "muse_pautas_status_created_idx"
  ON "muse_pautas" ("status", "created_at");
