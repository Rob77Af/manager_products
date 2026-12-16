# Relatório de Pesquisa: Agregadores de Produtos e Portais de Gestão de Software

> **Tarefa Roadmap:** `f49b00be-b8b4-4dce-b555-482ea90b25d7`  
> **Escopo:** Ferramentas e arquiteturas para gerenciar múltiplos softwares/produtos sob um único hub (Design System, Backend/APIs, Supabase, Neon, Otimização de Custos/Performance e soluções profissionais gratuitas ou freemium).

---

## 1. Resumo Executivo

Plataformas que gerenciam outros softwares (conhecidas como **Internal Developer Portals — IDPs**, **Product Ops Hubs** ou **Control Planes**) dividem-se em quatro categorias complementares:

1. **IDPs / Catálogos de Serviços:** centralizam repositórios, documentação, health checks, dependências e governança (ex.: Backstage, Port).
2. **Painéis Administrativos & Builders Low-Code:** conectam diretamente em Postgres/Supabase/Neon e APIs REST/GraphQL para criar CRUDs, moderação e dashboards operacionais (ex.: Appsmith, ToolJet, Directus, Retool).
3. **Orquestradores de Infra & Deploy Self-Hosted:** gerenciam containers, bancos, variáveis de ambiente e preview deploys em VPS própria sem custo por assento (ex.: Coolify, Dokploy).
4. **Hubs de Design System & Assets:** sincronizam tokens visuais, componentes e mídia entre múltiplos frontends (ex.: Storybook, Penpot, Supernova, Tokens Studio).

Para o ecossistema **`manager_products` + `ts1` + projetos futuros**, a abordagem mais eficiente em custo zero/baixo é **manter o `manager_products` como Control Plane customizado (Next.js + Neon/Drizzle)**, absorvendo padrões de **IDP (catálogo + telemetria de IA + API keys)** e integrando ferramentas gratuitas especializadas apenas onde construir do zero não compensa.

---

## 2. Matriz Comparativa de Soluções Profissionais (Free / Open-Source)

| Ferramenta | Categoria | Design / UI | Backend / API | Suporte Supabase & Neon | Otimização / Observabilidade | Plano Gratuito Profissional | Melhor Uso no Ecossistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Backstage** *(Spotify / CNCF)* | IDP / Catálogo | Médio (plugins React) | Alto (scaffolding + catálogo API) | Via plugins / Postgres | Alto (TechDocs, scorecards, plugins) | **100% Open-Source** (Apache 2.0) | Referência arquitetural para catálogo de projetos; pesado demais para 2–5 projetos solo. |
| **Port.io** | IDP SaaS | Alto (UI moderna) | Alto (webhooks, actions, blueprints) | Via integrações / webhooks | Alto (scorecards, DORA, custos) | Free tier até 15 usuários | Excelente para governança de múltiplos repositórios sem manter infra de IDP. |
| **Directus** | Headless CMS + Data Studio | Alto (Studio pronto) | Alto (REST/GraphQL automático + Flows) | **Nativo** (qualquer Postgres: Supabase/Neon) | Médio (logs, webhooks, cache) | **Self-hosted gratuito** (BSL; livre abaixo de US\$ 5M receita) | Melhor opção pronta se quiser CRUD instantâneo sobre tabelas Neon/Supabase. |
| **Appsmith / ToolJet** | Admin Panel Builder | Médio-Alto (drag & drop) | Alto (conectores SQL + REST) | **Nativo** (Postgres, Supabase API, Neon) | Médio (audit logs básicos no free) | **Open-Source self-hosted** + Cloud Free | Criar dashboards administrativos rápidos sem codar telas CRUD repetitivas. |
| **Coolify / Dokploy** | PaaS / Infra Aggregator | Médio (painel limpo) | Alto (Docker, Cron, Workers, DBs) | Gerencia Postgres local ou conecta externo | Alto (logs, CPU/RAM, backups, SSL) | **100% Open-Source** (paga só a VPS) | Alternativa profissional à Vercel/Heroku quando precisar de workers longos ou FFmpeg. |
| **Storybook + Tokens Studio** | Design System Hub | **Altíssimo** (tokens, docs, visual regression) | N/A | N/A | Alto (Chromatic free tier: 5.000 snapshots/mês) | **Open-Source** + Chromatic Free | Centralizar componentes e tokens compartilhados (ex.: `DESIGN_SYSTEM.md`). |
| **Grafana Cloud / PostHog** | Observabilidade & Analytics | Alto (dashboards) | API / OTel / SDKs | Conecta métricas Postgres + Vercel | **Altíssimo** (traces, logs, flags, session replay) | Free tiers generosos (PostHog 1M eventos/mês; Grafana 10k métricas) | Monitoramento real de performance, erros e funis sem construir telemetria pesada do zero. |
| **`manager_products` (Atual)** | Product Control Plane próprio | Customizado (Tailwind/Next) | API v1 (`x-api-key`) + Server Actions | **Nativo Neon (Drizzle)** + integração HTTP com `ts1` (Supabase) | Médio → Alto (métricas IA, audit logs, roadmap) | **Custo zero** (Vercel Hobby + Neon Free) | Já resolve CMS, Roadmap, Agenda, Estúdio Gráfico, Social Hub e Monitor de IA sob medida. |

---

## 3. Comparativo Técnico por Pilar

### 3.1 Banco de Dados: Supabase vs. Neon (Uso Conjunto)
- **Neon (Serverless Postgres)** — ideal para o **`manager_products`** (control plane, CMS, roadmap, logs):
  - *Scale-to-zero* reduz consumo em idle no plano gratuito.
  - **Database Branching** instantâneo facilita testar migrações Drizzle por preview deploy.
  - Combina perfeitamente com **Drizzle ORM** (bundle mínimo, SQL previsível, zero cold-start pesado).
- **Supabase** — ideal para produtos finais com usuários autenticados como o **`ts1`**:
  - Entrega Auth, RLS (Row-Level Security), Storage e Realtime integrados.
  - **Boa prática de agregação:** nunca acoplar o `manager_products` diretamente ao banco privado do `ts1` por credenciais soltas; manter comunicação via **API v1 autenticada por `x-api-key`** (padrão já adotado em `/api/v1/projects/[slug]/*`).

### 3.2 Design & Identidade Visual Multi-Produto
- **Ferramentas gratuitas recomendadas:**
  - **Penpot** (open-source, alternativa ao Figma com CSS Grid/Flex nativo e Design Tokens W3C).
  - **Tokens Studio + Style Dictionary** (exporta JSON de cores/tipografia para Tailwind CSS em múltiplos repositórios).
  - **Estúdio Gráfico do `manager_products`** (Canvas HTML5 local): elimina dependência de APIs pagas de renderização (Bannerbear, Placid, Cloudinary pago) para gerar mockups de TV, Instagram e cards com marca d'água/molduras.

### 3.3 Otimização de Performance e Custos (Stack Zero-Cost)
1. **Cache em Camadas:** usar `revalidate` / `Cache-Control` nas rotas públicas consumidas pelos projetos clientes (`/api/v1/projects/[slug]/blog` e `site-config`) para evitar wake-ups desnecessários no Neon.
2. **Telemetria de IA Unificada:** registrar toda chamada LLM (provider, modelo, tokens, latência, HTTP 429, fallback) em `audit_logs` com alertas de orçamento semanal — evita estouro de cota sem pagar ferramentas SaaS como Helicone/Langfuse Pro.
3. **Roteamento Multi-Provider Gratuito/Econômico:** combinar **Gemini Flash** (baixo custo/alta velocidade), **OpenRouter (tier free)** e **NVIDIA NIM** com fallback determinístico em código.
4. **Workers & Mídia Pesada:** quando FFmpeg ou jobs longos excederem limites serverless da Vercel Hobby, descarregar apenas os workers para **GitHub Actions (2.000 min/mês grátis)** ou uma VPS barata com **Coolify/Dokploy**.

---

## 4. Recomendações Práticas para o `manager_products`

| Prioridade | Ação Recomendada | Impacto | Custo |
| :--- | :--- | :--- | :--- |
| **P0** | Consolidar o **Monitor de IA por Provedor/Modelo** no dashboard e `/logs` (Gemini, OpenRouter, NVIDIA NIM, Pollinations, Determinístico). | Alto (controle de cota e resiliência) | R\$ 0 |
| **P0** | Expandir o **Estúdio Gráfico** com exportador Canvas de mockups (TV 16:9, Instagram 1:1 e 4:5, Cards 3:4) para eliminar ferramentas externas pagas. | Alto (velocidade editorial e padronização) | R\$ 0 |
| **P1** | Padronizar um **Manifesto de Projeto** (`metadata` no Neon) contendo `site-config`, módulos ativos, links rápidos e health endpoint (`/api/v1/projects/[slug]/ping`). | Médio-Alto (escalar para novos produtos) | R\$ 0 |
| **P2** | Integrar **PostHog (Free Tier)** ou **Vercel Web Analytics** nos produtos clientes para métricas de uso reais, mantendo no `manager_products` apenas os KPIs agregados. | Médio (observabilidade sem bloat no Neon) | R\$ 0 |
| **P2** | Adotar **Penpot + JSON de Design Tokens** caso o número de produtos ativos ultrapasse 3 frontends simultâneos. | Médio (consistência visual) | R\$ 0 |
