# Arquitetura — Manager Products (Monólito Modular)

Este documento define a organização interna do **Manager Products (CMS / Backoffice)** e o contrato da sua API pública `v1` consumida pelo **TS1**.

## Princípio Central

- O `manager_products` é a **fonte da verdade** para conteúdo editorial, páginas gerenciadas, mídia, social e automações.
- A complexidade interna é controlada por **módulos de domínio**, usando `src/lib/muse/` como **template de referência** do repositório.

## Mapa de Domínios

| Domínio | Responsabilidade | Onde vive hoje |
| :--- | :--- | :--- |
| **`muse`** *(Template oficial)* | Pautas, curadoria e autores | `src/lib/muse/` (`auth`, `handlers`, `repository`, `schemas`, `service`) + `src/app/api/muse/*` |
| **`editorial`** | Blog, sanitização editorial, clipping F1, layout do Daily, páginas do site e manuais | `src/services/content/*`, `src/lib/daily-layout.ts`, `src/lib/site-pages.ts`, `src/lib/manuals*.ts` |
| **`studio`** | Graphic Studio, galeria, mídia/Wikimedia, brand kits e produção de vídeo | `src/lib/media/*`, `src/lib/project-gallery.ts`, `src/lib/video-production.ts`, `src/components/studio/*` |
| **`social`** | Publicação social, conectores externos, marketing e agenda | `src/services/social/*`, `src/services/connectors/*`, `src/lib/marketing.ts`, `src/components/social/*` |
| **`ai-ops` & `platform`** | Provedores de IA, métricas, crons, banco Drizzle, auth admin e API keys | `src/lib/ai/*`, `src/services/automation/*`, `src/db/*`, `src/lib/api-auth.ts`, `src/lib/admin-auth.ts` |

## Padrão para Novos Módulos

Siga a mesma separação já adotada em `src/lib/muse/`:

```text
src/lib/<dominio>/   (ou src/modules/<dominio>/)
├── schemas.ts      # Validação Zod de entrada/saída
├── repository.ts   # Queries Drizzle ORM
├── service.ts      # Regras de negócio puras
└── handlers.ts     # Adaptação HTTP para Route Handlers / Server Actions
```

### Regras Práticas

1. **Route Handlers e Server Actions finos:** validam autenticação (`admin-auth` ou `api-auth`), delegam ao `service` e devolvem a resposta.
2. **Testes unitários em `tests/`:** novas regras de negócio e contratos devem ter testes em `tests/*.test.ts` rodando via `npm run test`.
3. **Sem arquivos mortos:** ao substituir uma rota ou serviço, remova a versão antiga em vez de manter arquivos `*-old.ts` no repositório.

## Contrato Estável da API `v1` (Consumido pelo `ts1`)

Os endpoints abaixo formam a fronteira entre `manager_products` e `ts1` (autenticados por `x-api-key`):

- `GET /api/v1/projects/[slug]/blog` — retorna `{ project, total, daily_layout, home_background_image_url, posts }`
- `POST /api/v1/projects/[slug]/blog` — cria post e retorna `{ post }`
- `GET /api/v1/projects/[slug]/site-config` — retorna `{ project, home_background_image_url, daily_layout, site_pages, tracking, updated_at }`
- `PATCH /api/v1/projects/[slug]/site-config` — atualiza `home_background_image_url`, `page`, `site_pages` ou `delete_path`

**Regra de compatibilidade:** nunca remova ou renomeie campos existentes desses endpoints `v1` sem atualizar o parser correspondente no `ts1` (`src/modules/cms-client/contract.ts`). Apenas adicione campos opcionais ou crie uma nova versão se houver quebra de contrato.
