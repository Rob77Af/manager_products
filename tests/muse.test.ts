import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { generateApiKey } from "../src/lib/api-key";
import type { MuseApiKeyRecord } from "../src/lib/muse/auth";
import {
  handleMuseContexto,
  handleMuseHealth,
  handleMuseImport,
  handleMusePatchPauta,
  handleMuseRecentes,
} from "../src/lib/muse/handlers";
import { createInMemoryMuseRepository } from "../src/lib/muse/service";
import { resetMuseRateLimit } from "../src/lib/muse/rate-limit";

const TEST_TOKEN = "muse-test-secret-token-0123456789abcdef";

function buildValidPauta(overrides: Record<string, unknown> = {}) {
  return {
    external_id: "2026-12-27-manha-01",
    priority: 1,
    category: "mercado",
    status: "pauta",
    title_suggestions: [
      "Mercado de pilotos 2027: bastidores da Ferrari e McLaren",
      "Quem disputa as últimas vagas do grid de 2027",
    ],
    angle: "Movimentação antecipada de contratos pressiona equipes do pelotão intermediário.",
    summary:
      "Equipes de ponta aceleram conversas para 2027 após testes de inverno. Decisões devem sair antes da abertura europeia.",
    why_now: "Declarações recentes de chefes de equipe reacenderam rumores nesta manhã.",
    facts: [
      "Dois contratos expiram ao final da temporada atual.",
      "Reunião técnica da FIA ocorre na próxima semana.",
    ],
    quotes: [
      {
        text: "Estamos avaliando todas as opções com calma.",
        author: "F. Vasseur",
        source_url: "https://www.formula1.com/en/latest",
      },
    ],
    sources: [
      {
        title: "F1 2027 driver market latest",
        publisher: "Formula1.com",
        url: "https://www.formula1.com/en/latest/article/driver-market-2027",
        published_at: "2026-12-27T06:30:00-03:00",
      },
    ],
    seo: {
      slug: "mercado-pilotos-2027-ferrari-mclaren",
      meta_description: "Bastidores do mercado de pilotos da F1 para 2027.",
      keywords: ["f1", "mercado de pilotos", "ferrari"],
    },
    outline: ["lead", "contexto", "repercussão"],
    draft_markdown: "## Mercado aquecido\n\nTexto de rascunho em **Markdown**.",
    images: {
      search_queries: ["ferrari f1 2026 paddock"],
      candidates: [
        {
          page_url: "https://commons.wikimedia.org/wiki/File:Example.jpg",
          image_url: "https://upload.wikimedia.org/wikipedia/commons/example.jpg",
          credit: "Wikimedia Commons",
          license_status: "verificar",
        },
      ],
    },
    social: {
      post: "Bastidores quentes no mercado da F1 para 2027.",
      hashtags: ["#F1", "#StrategicDaily"],
    },
    dedupe_key: "sha256-driver-market-2027-source-01",
    ...overrides,
  };
}

function buildBatchPayload(pautas = [buildValidPauta()], extra: Record<string, unknown> = {}) {
  return {
    schema_version: 1,
    generated_at: "2026-12-27T08:00:00-03:00",
    slot: "manha",
    pautas,
    ...extra,
  };
}

function makeRequest(
  url: string,
  options: {
    method?: string;
    token?: string | null;
    idempotencyKey?: string;
    contentType?: string;
    body?: string;
  } = {}
): NextRequest {
  const headers = new Headers();
  if (options.token !== null && options.token !== undefined) {
    headers.set("authorization", `Bearer ${options.token}`);
  }
  if (options.idempotencyKey) {
    headers.set("idempotency-key", options.idempotencyKey);
  }
  if (options.contentType) {
    headers.set("content-type", options.contentType);
  }
  headers.set("x-forwarded-for", "198.51.100.42");

  return new NextRequest(url, {
    method: options.method ?? "GET",
    headers,
    body: options.body,
  });
}

describe("Integração Muse API (/api/muse/*)", () => {
  beforeEach(() => {
    process.env.MUSE_API_TOKEN = TEST_TOKEN;
    resetMuseRateLimit();
  });

  it("GET /api/muse/health rejeita sem token (401) e com token inválido (401)", async () => {
    const emptyLookup = async () => null;

    const resNoToken = await handleMuseHealth(
      makeRequest("https://cms.example.com/api/muse/health"),
      { lookupApiKey: emptyLookup }
    );
    assert.equal(resNoToken.status, 401);
    const jsonNoToken = await resNoToken.json();
    assert.equal(jsonNoToken.ok, false);

    const resWrongToken = await handleMuseHealth(
      makeRequest("https://cms.example.com/api/muse/health", {
        token: "token-errado",
      }),
      { lookupApiKey: emptyLookup }
    );
    assert.equal(resWrongToken.status, 401);
  });

  it("GET /api/muse/health responde 200 com token válido (MUSE_API_TOKEN)", async () => {
    const res = await handleMuseHealth(
      makeRequest("https://cms.example.com/api/muse/health", {
        token: TEST_TOKEN,
      }),
      { lookupApiKey: async () => null }
    );
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.deepEqual(body, {
      ok: true,
      service: "cms",
      schema_versions: [1],
    });
  });

  it("GET /api/muse/health aceita chave válida gerada pelo gerador interno do CMS (mesmo sem MUSE_API_TOKEN)", async () => {
    delete process.env.MUSE_API_TOKEN;

    const generated = generateApiKey();
    let touchedKeyId: string | null = null;
    const keyStore = new Map<string, MuseApiKeyRecord>([
      [
        generated.keyHash,
        {
          id: "key-1",
          keyHash: generated.keyHash,
          scopes: ["read", "write"],
          revokedAt: null,
          expiresAt: null,
          projectId: "proj-1",
          projectSlug: "strategic-daily",
          projectIsActive: true,
        },
      ],
    ]);

    const authOpts = {
      lookupApiKey: async (hash: string) => keyStore.get(hash) ?? null,
      touchLastUsed: (id: string) => {
        touchedKeyId = id;
      },
    };

    // Chave válida -> 200
    const resValid = await handleMuseHealth(
      makeRequest("https://cms.example.com/api/muse/health", {
        token: generated.rawKey,
      }),
      authOpts
    );
    assert.equal(resValid.status, 200);
    const body = await resValid.json();
    assert.deepEqual(body, {
      ok: true,
      service: "cms",
      schema_versions: [1],
    });
    assert.equal(touchedKeyId, "key-1");

    // Bearer inválido -> 401
    const resInvalid = await handleMuseHealth(
      makeRequest("https://cms.example.com/api/muse/health", {
        token: "mp_live_chave_inexistente",
      }),
      authOpts
    );
    assert.equal(resInvalid.status, 401);
  });

  it("Chave revogada ou expirada retorna 401 e chave somente-leitura bloqueia POST import com 403", async () => {
    delete process.env.MUSE_API_TOKEN;

    const revoked = generateApiKey();
    const expired = generateApiKey();
    const readOnly = generateApiKey();

    const keyStore = new Map<string, MuseApiKeyRecord>([
      [
        revoked.keyHash,
        {
          id: "key-revoked",
          keyHash: revoked.keyHash,
          scopes: ["read", "write"],
          revokedAt: new Date("2026-12-20T00:00:00Z"),
          expiresAt: null,
          projectId: "proj-1",
          projectSlug: "strategic-daily",
          projectIsActive: true,
        },
      ],
      [
        expired.keyHash,
        {
          id: "key-expired",
          keyHash: expired.keyHash,
          scopes: ["read", "write"],
          revokedAt: null,
          expiresAt: new Date("2020-01-01T00:00:00Z"),
          projectId: "proj-1",
          projectSlug: "strategic-daily",
          projectIsActive: true,
        },
      ],
      [
        readOnly.keyHash,
        {
          id: "key-readonly",
          keyHash: readOnly.keyHash,
          scopes: ["read"],
          revokedAt: null,
          expiresAt: null,
          projectId: "proj-1",
          projectSlug: "strategic-daily",
          projectIsActive: true,
        },
      ],
    ]);

    const authOpts = {
      lookupApiKey: async (hash: string) => keyStore.get(hash) ?? null,
      touchLastUsed: () => {},
    };

    // Chave revogada -> 401
    const resRevoked = await handleMuseHealth(
      makeRequest("https://cms.example.com/api/muse/health", {
        token: revoked.rawKey,
      }),
      authOpts
    );
    assert.equal(resRevoked.status, 401);

    // Chave expirada -> 401
    const resExpired = await handleMuseHealth(
      makeRequest("https://cms.example.com/api/muse/health", {
        token: expired.rawKey,
      }),
      authOpts
    );
    assert.equal(resExpired.status, 401);

    // Chave read-only -> health 200, import 403
    const resReadHealth = await handleMuseHealth(
      makeRequest("https://cms.example.com/api/muse/health", {
        token: readOnly.rawKey,
      }),
      authOpts
    );
    assert.equal(resReadHealth.status, 200);

    const repo = createInMemoryMuseRepository();
    const resReadImport = await handleMuseImport(
      makeRequest("https://cms.example.com/api/muse/pautas/import", {
        method: "POST",
        token: readOnly.rawKey,
        idempotencyKey: "2026-12-28-readonly",
        contentType: "application/json",
        body: JSON.stringify(buildBatchPayload()),
      }),
      repo,
      authOpts
    );
    assert.equal(resReadImport.status, 403);
  });

  it("POST /api/muse/pautas/import importa lote válido, ignora campos desconhecidos e retorna IDs + admin_url", async () => {
    const repo = createInMemoryMuseRepository();
    const payload = buildBatchPayload(
      [
        buildValidPauta({
          unknown_future_field: "deve-ser-ignorado",
        }),
      ],
      { extra_root_field: 123 }
    );

    const req = makeRequest("https://cms.example.com/api/muse/pautas/import", {
      method: "POST",
      token: TEST_TOKEN,
      idempotencyKey: "2026-12-27-manha",
      contentType: "application/json",
      body: JSON.stringify(payload),
    });

    const res = await handleMuseImport(req, repo);
    assert.equal(res.status, 201);

    const body = await res.json();
    assert.equal(body.ok, true);
    assert.equal(body.imported, 1);
    assert.equal(body.skipped_duplicates, 0);
    assert.equal(body.pautas.length, 1);
    assert.equal(body.pautas[0].external_id, "2026-12-27-manha-01");
    assert.equal(body.pautas[0].status, "pauta");
    assert.match(body.pautas[0].admin_url, /^https:\/\/cms\.example\.com\/pautas\/.+$/);
    assert.equal(repo._pautas.size, 1);
  });

  it("POST /api/muse/pautas/import com mesma Idempotency-Key retorna 200 e resposta idêntica sem duplicar", async () => {
    const repo = createInMemoryMuseRepository();
    const payload = buildBatchPayload();

    const firstRes = await handleMuseImport(
      makeRequest("https://cms.example.com/api/muse/pautas/import", {
        method: "POST",
        token: TEST_TOKEN,
        idempotencyKey: "2026-12-27-manha",
        contentType: "application/json",
        body: JSON.stringify(payload),
      }),
      repo
    );
    assert.equal(firstRes.status, 201);
    const firstBody = await firstRes.json();

    const replayRes = await handleMuseImport(
      makeRequest("https://cms.example.com/api/muse/pautas/import", {
        method: "POST",
        token: TEST_TOKEN,
        idempotencyKey: "2026-12-27-manha",
        contentType: "application/json",
        body: JSON.stringify(payload),
      }),
      repo
    );
    assert.equal(replayRes.status, 200);
    const replayBody = await replayRes.json();

    assert.deepEqual(replayBody, firstBody);
    assert.equal(repo._pautas.size, 1);
  });

  it("POST /api/muse/pautas/import pula pauta com dedupe_key repetida e importa as demais", async () => {
    const repo = createInMemoryMuseRepository();

    // Primeiro lote
    await handleMuseImport(
      makeRequest("https://cms.example.com/api/muse/pautas/import", {
        method: "POST",
        token: TEST_TOKEN,
        idempotencyKey: "2026-12-27-manha",
        contentType: "application/json",
        body: JSON.stringify(buildBatchPayload([buildValidPauta()])),
      }),
      repo
    );

    // Segundo lote: 1 com mesma dedupe_key + 1 nova
    const secondPayload = buildBatchPayload([
      buildValidPauta({
        external_id: "2026-12-27-tarde-01",
        dedupe_key: "sha256-driver-market-2027-source-01",
      }),
      buildValidPauta({
        external_id: "2026-12-27-tarde-02",
        dedupe_key: "sha256-new-topic-02",
        title_suggestions: ["Nova atualização aerodinâmica da Aston Martin"],
      }),
    ]);

    const res = await handleMuseImport(
      makeRequest("https://cms.example.com/api/muse/pautas/import", {
        method: "POST",
        token: TEST_TOKEN,
        idempotencyKey: "2026-12-27-tarde",
        contentType: "application/json",
        body: JSON.stringify(secondPayload),
      }),
      repo
    );
    assert.equal(res.status, 201);

    const body = await res.json();
    assert.equal(body.imported, 1);
    assert.equal(body.skipped_duplicates, 1);
    assert.equal(body.pautas[0].external_id, "2026-12-27-tarde-02");
    assert.equal(body.skipped[0].external_id, "2026-12-27-tarde-01");
    assert.match(body.skipped[0].reason, /dedupe_key/i);
    assert.equal(repo._pautas.size, 2);
  });

  it("POST /api/muse/pautas/import força status para 'pauta' mesmo se payload pedir 'publicada'", async () => {
    const repo = createInMemoryMuseRepository();
    const payload = buildBatchPayload([
      buildValidPauta({
        external_id: "2026-12-27-noite-01",
        status: "publicada",
      }),
    ]);

    const res = await handleMuseImport(
      makeRequest("https://cms.example.com/api/muse/pautas/import", {
        method: "POST",
        token: TEST_TOKEN,
        idempotencyKey: "2026-12-27-noite",
        contentType: "application/json",
        body: JSON.stringify(payload),
      }),
      repo
    );
    assert.equal(res.status, 201);

    const body = await res.json();
    assert.equal(body.pautas[0].status, "pauta");
    assert.equal(repo._pautas.get("2026-12-27-noite-01")?.status, "pauta");
  });

  it("POST /api/muse/pautas/import retorna 422 com details para payload inválido ou URL insegura", async () => {
    const repo = createInMemoryMuseRepository();

    const invalidPayload = buildBatchPayload([
      buildValidPauta({
        title_suggestions: [],
        sources: [
          {
            title: "XSS source",
            url: "javascript:alert(1)",
          },
        ],
      }),
    ]);

    const res = await handleMuseImport(
      makeRequest("https://cms.example.com/api/muse/pautas/import", {
        method: "POST",
        token: TEST_TOKEN,
        idempotencyKey: "2026-12-27-invalido",
        contentType: "application/json",
        body: JSON.stringify(invalidPayload),
      }),
      repo
    );

    assert.equal(res.status, 422);
    const body = await res.json();
    assert.equal(body.ok, false);
    assert.ok(Array.isArray(body.details) && body.details.length >= 2);
    assert.equal(repo._pautas.size, 0);
  });

  it("POST /api/muse/pautas/import rejeita sem Idempotency-Key (400) e body > 1 MB (413)", async () => {
    const repo = createInMemoryMuseRepository();

    const resMissingKey = await handleMuseImport(
      makeRequest("https://cms.example.com/api/muse/pautas/import", {
        method: "POST",
        token: TEST_TOKEN,
        contentType: "application/json",
        body: JSON.stringify(buildBatchPayload()),
      }),
      repo
    );
    assert.equal(resMissingKey.status, 400);

    const hugeBody = "x".repeat(1_048_577);
    const resTooLarge = await handleMuseImport(
      makeRequest("https://cms.example.com/api/muse/pautas/import", {
        method: "POST",
        token: TEST_TOKEN,
        idempotencyKey: "2026-12-27-huge",
        contentType: "application/json",
        body: hugeBody,
      }),
      repo
    );
    assert.equal(resTooLarge.status, 413);
  });

  it("GET /api/muse/pautas/recentes retorna pautas importadas com source_urls", async () => {
    const repo = createInMemoryMuseRepository();

    // Sem token -> 401
    const unauth = await handleMuseRecentes(
      makeRequest("https://cms.example.com/api/muse/pautas/recentes?days=7"),
      repo
    );
    assert.equal(unauth.status, 401);

    await handleMuseImport(
      makeRequest("https://cms.example.com/api/muse/pautas/import", {
        method: "POST",
        token: TEST_TOKEN,
        idempotencyKey: "2026-12-27-recentes",
        contentType: "application/json",
        body: JSON.stringify(buildBatchPayload()),
      }),
      repo
    );

    const res = await handleMuseRecentes(
      makeRequest("https://cms.example.com/api/muse/pautas/recentes?days=7", {
        token: TEST_TOKEN,
      }),
      repo
    );
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.pautas.length, 1);
    assert.equal(body.pautas[0].external_id, "2026-12-27-manha-01");
    assert.equal(body.pautas[0].dedupe_key, "sha256-driver-market-2027-source-01");
    assert.equal(body.pautas[0].status, "pauta");
    assert.deepEqual(body.pautas[0].source_urls, [
      "https://www.formula1.com/en/latest/article/driver-market-2027",
    ]);
  });

  it("PATCH /api/muse/pautas/:external_id atualiza rascunho e bloqueia pauta publicada com 409", async () => {
    const repo = createInMemoryMuseRepository();

    await handleMuseImport(
      makeRequest("https://cms.example.com/api/muse/pautas/import", {
        method: "POST",
        token: TEST_TOKEN,
        idempotencyKey: "2026-12-27-patch",
        contentType: "application/json",
        body: JSON.stringify(buildBatchPayload()),
      }),
      repo
    );

    const patchOk = await handleMusePatchPauta(
      makeRequest("https://cms.example.com/api/muse/pautas/2026-12-27-manha-01", {
        method: "PATCH",
        token: TEST_TOKEN,
        contentType: "application/json",
        body: JSON.stringify({
          draft_markdown: "## Novo rascunho atualizado pelo Muse",
        }),
      }),
      "2026-12-27-manha-01",
      repo
    );
    assert.equal(patchOk.status, 200);
    assert.equal(
      repo._pautas.get("2026-12-27-manha-01")?.draftMarkdown,
      "## Novo rascunho atualizado pelo Muse"
    );

    // Simula publicação manual no CMS
    repo.setPautaStatus("2026-12-27-manha-01", "publicada");

    const patchConflict = await handleMusePatchPauta(
      makeRequest("https://cms.example.com/api/muse/pautas/2026-12-27-manha-01", {
        method: "PATCH",
        token: TEST_TOKEN,
        contentType: "application/json",
        body: JSON.stringify({
          draft_markdown: "Tentativa após publicação",
        }),
      }),
      "2026-12-27-manha-01",
      repo
    );
    assert.equal(patchConflict.status, 409);
  });

  it("Seed de autores virtuais roda duas vezes sem duplicar autores", async () => {
    const repo = createInMemoryMuseRepository();

    const first = await repo.seedAuthors();
    assert.equal(first.inserted, 3);
    assert.equal(first.existing, 0);
    assert.equal(first.total, 3);

    const second = await repo.seedAuthors();
    assert.equal(second.inserted, 0);
    assert.equal(second.existing, 3);
    assert.equal(second.total, 3);
    assert.equal(repo._authors.size, 3);
  });

  it("Import v1 antigo (sem author/article_type) continua funcionando normalmente", async () => {
    const repo = createInMemoryMuseRepository();
    await repo.seedAuthors();

    const res = await handleMuseImport(
      makeRequest("https://cms.example.com/api/muse/pautas/import", {
        method: "POST",
        token: TEST_TOKEN,
        idempotencyKey: "2026-12-28-v1-legacy",
        contentType: "application/json",
        body: JSON.stringify(buildBatchPayload([buildValidPauta()])),
      }),
      repo
    );

    assert.equal(res.status, 201);
    const body = await res.json();
    assert.equal(body.ok, true);
    assert.equal(body.imported, 1);
    assert.equal(body.pautas[0].status, "pauta");
    assert.equal(body.pautas[0].article_type, "pauta");
    assert.deepEqual(body.warnings, []);
    const stored = repo._pautas.get("2026-12-27-manha-01");
    assert.equal(stored?.authorId, null);
    assert.equal(stored?.articleType, "pauta");
  });

  it("Import com author.slug válido liga a matéria própria ao autor e herda disclosure padrão", async () => {
    const repo = createInMemoryMuseRepository();
    await repo.seedAuthors();

    const payload = buildBatchPayload([
      buildValidPauta({
        external_id: "2026-12-28-manha-own-01",
        dedupe_key: "sha256-own-article-hartmann-01",
        article_type: "materia_propria",
        author: { slug: "e-hartmann" },
        coauthors: [{ slug: "v-mendoza" }],
        primary_source: {
          publisher: "FIA.com",
          url: "https://www.fia.com/news/technical-directive-2026",
          published_at: "2026-12-28T07:00:00-03:00",
        },
        editorial_notes: "Checar diretiva técnica antes da revisão final.",
      }),
    ]);

    const res = await handleMuseImport(
      makeRequest("https://cms.example.com/api/muse/pautas/import", {
        method: "POST",
        token: TEST_TOKEN,
        idempotencyKey: "2026-12-28-own-01",
        contentType: "application/json",
        body: JSON.stringify(payload),
      }),
      repo
    );

    assert.equal(res.status, 201);
    const body = await res.json();
    assert.equal(body.imported, 1);
    assert.equal(body.pautas[0].status, "pauta");
    assert.equal(body.pautas[0].article_type, "materia_propria");
    assert.equal(body.pautas[0].author_slug, "e-hartmann");
    assert.deepEqual(body.pautas[0].coauthor_slugs, ["v-mendoza"]);
    assert.deepEqual(body.warnings, []);

    const stored = repo._pautas.get("2026-12-28-manha-own-01");
    assert.ok(stored?.authorId);
    assert.equal(stored?.authorSlug, "e-hartmann");
    assert.equal(stored?.coauthorIds.length, 1);
    assert.equal(stored?.primarySource?.publisher, "FIA.com");
    assert.match(stored?.disclosure ?? "", /E\. HARTMANN/i);
    assert.equal(stored?.editorialNotes, "Checar diretiva técnica antes da revisão final.");
  });

  it("Import com author/coauthor slug desconhecido importa sem esse autor e reporta em warnings sem 422", async () => {
    const repo = createInMemoryMuseRepository();
    await repo.seedAuthors();

    const payload = buildBatchPayload([
      buildValidPauta({
        external_id: "2026-12-28-unknown-author-01",
        dedupe_key: "sha256-unknown-author-01",
        article_type: "materia_propria",
        author: { slug: "autor-inexistente" },
        coauthors: [{ slug: "h-takahashi" }, { slug: "coautor-fantasma" }],
      }),
    ]);

    const res = await handleMuseImport(
      makeRequest("https://cms.example.com/api/muse/pautas/import", {
        method: "POST",
        token: TEST_TOKEN,
        idempotencyKey: "2026-12-28-unknown-author",
        contentType: "application/json",
        body: JSON.stringify(payload),
      }),
      repo
    );

    assert.equal(res.status, 201);
    const body = await res.json();
    assert.equal(body.ok, true);
    assert.equal(body.imported, 1);
    assert.equal(body.pautas[0].external_id, "2026-12-28-unknown-author-01");
    assert.equal(body.pautas[0].author_slug, undefined);
    assert.deepEqual(body.pautas[0].coauthor_slugs, ["h-takahashi"]);
    assert.equal(body.warnings.length, 2);
    assert.equal(body.warnings[0].field, "author");
    assert.equal(body.warnings[0].slug, "autor-inexistente");
    assert.equal(body.warnings[1].field, "coauthors");
    assert.equal(body.warnings[1].slug, "coautor-fantasma");

    const stored = repo._pautas.get("2026-12-28-unknown-author-01");
    assert.equal(stored?.authorId, null);
    assert.deepEqual(stored?.coauthorSlugs, ["h-takahashi"]);
  });

  it("GET /api/muse/contexto lista os três autores virtuais ativos com slug, byline, name, role e beats", async () => {
    const repo = createInMemoryMuseRepository();
    await repo.seedAuthors();

    const res = await handleMuseContexto(
      makeRequest("https://cms.example.com/api/muse/contexto", {
        token: TEST_TOKEN,
      }),
      async () => ({
        ok: true,
        project: { slug: "strategic-daily", name: "Strategic Daily" },
        categories: ["bastidores", "mercado", "tecnica"],
        tags: ["f1"],
        authors: await repo.listActiveAuthors(),
        recent_published_posts: [],
      }),
      { lookupApiKey: async () => null }
    );

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.ok, true);
    assert.equal(body.authors.length, 3);

    const slugs = body.authors.map((a: { slug: string }) => a.slug);
    assert.deepEqual(slugs, ["e-hartmann", "h-takahashi", "v-mendoza"]);

    for (const author of body.authors) {
      assert.ok(author.slug);
      assert.ok(author.byline);
      assert.ok(author.name);
      assert.ok(author.role);
      assert.ok(Array.isArray(author.beats) && author.beats.length > 0);
    }
  });
});
