# Integração Muse → CMS (Strategic Daily)

Integração REST para recebimento de pautas editoriais estruturadas geradas pelo agente **Muse** (3 lotes/dia: `manha`, `tarde`, `noite`, além de `extra`).

**Regra editorial inegociável:** todas as pautas entram **sempre** com status `pauta` para revisão humana. Nenhum endpoint desta integração publica conteúdo automaticamente.

---

## Decisões de desenho

- **Tabelas dedicadas (`muse_import_batches` e `muse_pautas`):** optamos por tabelas próprias em vez de gravar diretamente em `blog_posts`, porque `blog_posts` exige `project_id` + `slug` único por projeto e não comporta nativamente os metadados de pauta (`external_id`, `dedupe_key`, `slot`, `priority`, `title_suggestions`, `facts`, `quotes`, `images.candidates`, payload bruto JSONB e replay idempotente). No painel `/pautas`, o editor humano pode revisar a pauta e clicar em **Criar rascunho no Blog** para gerar um `blog_posts` em status `draft` (com origem `Muse`).
- **Segurança & SSRF:** autenticação via `Authorization: Bearer <chave>` aceitando tanto **chaves geradas no painel `/api-keys` do CMS** (validadas por hash SHA-256 em tempo constante na tabela `api_keys`, respeitando revogação, expiração, projeto ativo e escopos `read`/`write`) quanto a variável opcional `MUSE_API_TOKEN` do ambiente; rate limit de 60 req/min por IP; HTTPS obrigatório em produção; validação estrita de URLs (`http`/`https`) sem download automático de imagens/fontes; e renderização segura de Markdown sem HTML cru.

---

## Configuração da Autenticação

Os endpoints `/api/muse/*` aceitam **duas formas** no header `Authorization: Bearer <chave>`:

1. **Chave gerada pelo CMS (recomendado):** gere uma chave em `/api-keys` (com escopos `read` e `write`) no projeto desejado e use-a diretamente no header `Authorization: Bearer <chave>`. O projeto da chave também é usado automaticamente em `/api/muse/contexto` e na associação das pautas importadas.
2. **Token estático opcional (`MUSE_API_TOKEN`):** caso prefira um token fixo de ambiente, gere com `openssl rand -hex 32` e configure no `.env.local` / Vercel:

```env
MUSE_API_TOKEN="<cole-o-token-gerado>"
# Opcional: slug do projeto padrão para associar pautas e responder /api/muse/contexto
MUSE_DEFAULT_PROJECT_SLUG=""
# Opcional: URL pública do CMS usada para montar admin_url (ex.: https://cms.seudominio.com)
MUSE_ADMIN_BASE_URL=""
```

3. Aplique as migrations e o seed idempotente dos autores virtuais no PostgreSQL:

```bash
npm run db:push
npm run db:seed:muse-authors
# ou via SQL direto (já inclui seed idempotente com ON CONFLICT DO NOTHING):
psql "$DATABASE_URL" -f drizzle/0001_muse_pautas.sql
psql "$DATABASE_URL" -f drizzle/0002_muse_authors.sql
```

---

## Endpoints e exemplos `curl`

Defina as variáveis no terminal para testar:

```bash
export CMS_URL="http://localhost:3000"
export MUSE_API_TOKEN="seu-token-aqui"
```

### 1. Health Check — `GET /api/muse/health`

```bash
curl -sS -X GET "$CMS_URL/api/muse/health" \
  -H "Authorization: Bearer $MUSE_API_TOKEN"
```

Resposta `200`:

```json
{ "ok": true, "service": "cms", "schema_versions": [1] }
```

### 2. Importar lote de pautas — `POST /api/muse/pautas/import`

Headers obrigatórios:
- `Authorization: Bearer <MUSE_API_TOKEN>`
- `Content-Type: application/json`
- `Idempotency-Key: <chave-unica-do-lote>`

```bash
curl -sS -X POST "$CMS_URL/api/muse/pautas/import" \
  -H "Authorization: Bearer $MUSE_API_TOKEN" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: 2026-12-27-manha" \
  -d '{
    "schema_version": 1,
    "generated_at": "2026-12-27T08:00:00-03:00",
    "slot": "manha",
    "pautas": [
      {
        "external_id": "2026-12-27-manha-01",
        "priority": 1,
        "category": "mercado",
        "status": "pauta",
        "title_suggestions": [
          "Mercado de pilotos 2027: bastidores da Ferrari e McLaren",
          "Quem disputa as últimas vagas do grid de 2027"
        ],
        "angle": "Movimentação antecipada de contratos pressiona equipes do pelotão intermediário.",
        "summary": "Equipes de ponta aceleram conversas para 2027 após testes de inverno. Decisões devem sair antes da abertura europeia.",
        "why_now": "Declarações recentes de chefes de equipe reacenderam rumores nesta manhã.",
        "facts": [
          "Dois contratos expiram ao final da temporada atual.",
          "Reunião técnica da FIA ocorre na próxima semana."
        ],
        "quotes": [
          {
            "text": "Estamos avaliando todas as opções com calma.",
            "author": "F. Vasseur",
            "source_url": "https://www.formula1.com/en/latest"
          }
        ],
        "sources": [
          {
            "title": "F1 2027 driver market latest",
            "publisher": "Formula1.com",
            "url": "https://www.formula1.com/en/latest/article/driver-market-2027",
            "published_at": "2026-12-27T06:30:00-03:00"
          }
        ],
        "seo": {
          "slug": "mercado-pilotos-2027-ferrari-mclaren",
          "meta_description": "Bastidores do mercado de pilotos da F1 para 2027.",
          "keywords": ["f1", "mercado de pilotos", "ferrari"]
        },
        "outline": ["lead", "contexto", "repercussão"],
        "draft_markdown": "## Mercado aquecido\n\nRascunho inicial em Markdown para revisão editorial.",
        "images": {
          "search_queries": ["ferrari f1 2026 paddock"],
          "candidates": [
            {
              "page_url": "https://commons.wikimedia.org/wiki/File:Example.jpg",
              "image_url": "https://upload.wikimedia.org/wikipedia/commons/example.jpg",
              "credit": "Wikimedia Commons",
              "license_status": "verificar"
            }
          ]
        },
        "social": {
          "post": "Bastidores quentes no mercado da F1 para 2027.",
          "hashtags": ["#F1", "#StrategicDaily"]
        },
        "dedupe_key": "sha256-driver-market-2027-source-01"
      }
    ]
  }'
```

- Primeira chamada: `201 Created`
- Replay com mesma `Idempotency-Key`: `200 OK` com o mesmo JSON (sem duplicar).

### 3. Listar pautas recentes — `GET /api/muse/pautas/recentes?days=7`

`days`: padrão `7`, máximo `30`.

```bash
curl -sS -X GET "$CMS_URL/api/muse/pautas/recentes?days=7" \
  -H "Authorization: Bearer $MUSE_API_TOKEN"
```

### 4. Contexto editorial do blog — `GET /api/muse/contexto`

Retorna categorias, tags, autores existentes e os últimos 20 posts publicados (aceita `?project=<slug>` opcional).

```bash
curl -sS -X GET "$CMS_URL/api/muse/contexto" \
  -H "Authorization: Bearer $MUSE_API_TOKEN"
```

### 5. Atualizar pauta não publicada (v2) — `PATCH /api/muse/pautas/:external_id`

Retorna `409 Conflict` se a pauta já estiver com status `publicada`.

```bash
curl -sS -X PATCH "$CMS_URL/api/muse/pautas/2026-12-27-manha-01" \
  -H "Authorization: Bearer $MUSE_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "draft_markdown": "## Rascunho atualizado\n\nComplemento técnico enviado pelo Muse."
  }'
```

---

## Testes automatizados

```bash
npm test
```
