/**
 * lib/roadmap-tags.ts
 * Etiquetas padronizadas para categorizar requisições no Roadmap & Triagem
 * e informar rapidamente à IA / equipe o domínio da solicitação.
 */

export const ROADMAP_TAG_IDS = [
  "ui-ux",
  "frontend",
  "backend",
  "database",
  "api",
  "ai",
  "devops",
  "bug",
  "performance",
  "security",
  "content",
  "product",
] as const;

export type RoadmapTagId = (typeof ROADMAP_TAG_IDS)[number];

export interface RoadmapTagMeta {
  id: RoadmapTagId;
  label: string;
  description: string;
  badgeClass: string;
}

export const ROADMAP_TAGS: Record<RoadmapTagId, RoadmapTagMeta> = {
  "ui-ux": {
    id: "ui-ux",
    label: "UI/UX",
    description: "Layout, usabilidade, design, responsividade, cores, tipografia e fluxo visual",
    badgeClass: "border-fuchsia-500/40 bg-fuchsia-500/15 text-fuchsia-300",
  },
  frontend: {
    id: "frontend",
    label: "Frontend",
    description: "Componentes React/Next.js, estado no cliente, interações, formulários e rotas de UI",
    badgeClass: "border-sky-500/40 bg-sky-500/15 text-sky-300",
  },
  backend: {
    id: "backend",
    label: "Backend",
    description: "Server Actions, lógica de negócio no servidor, serviços, filas, cron e webhooks",
    badgeClass: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
  },
  database: {
    id: "database",
    label: "Banco de Dados",
    description: "Schema Drizzle/Postgres, queries, índices, migrações e modelagem de dados",
    badgeClass: "border-amber-500/40 bg-amber-500/15 text-amber-300",
  },
  api: {
    id: "api",
    label: "API / Integração",
    description: "Endpoints REST, autenticação de API, integrações externas e contratos JSON",
    badgeClass: "border-cyan-500/40 bg-cyan-500/15 text-cyan-300",
  },
  ai: {
    id: "ai",
    label: "IA / Automação",
    description: "Prompts, LLMs, agentes, classificação automática, geração de conteúdo e pipelines de IA",
    badgeClass: "border-violet-500/40 bg-violet-500/15 text-violet-300",
  },
  devops: {
    id: "devops",
    label: "Infra / DevOps",
    description: "Deploy, Vercel, CI/CD, GitHub Actions, variáveis de ambiente, logs e monitoramento",
    badgeClass: "border-orange-500/40 bg-orange-500/15 text-orange-300",
  },
  bug: {
    id: "bug",
    label: "Bug / Correção",
    description: "Erros em produção, regressões, falhas de build ou comportamento incorreto",
    badgeClass: "border-red-500/40 bg-red-500/15 text-red-300",
  },
  performance: {
    id: "performance",
    label: "Performance",
    description: "Otimização de velocidade, cache, bundle, Core Web Vitals e redução de latência",
    badgeClass: "border-lime-500/40 bg-lime-500/15 text-lime-300",
  },
  security: {
    id: "security",
    label: "Segurança",
    description: "Autenticação, permissões, proteção de rotas, segredos, validação e auditoria",
    badgeClass: "border-rose-500/40 bg-rose-500/15 text-rose-300",
  },
  content: {
    id: "content",
    label: "Conteúdo / Editorial",
    description: "Blog, SEO, copywriting, roteiros, social media e ativos editoriais",
    badgeClass: "border-teal-500/40 bg-teal-500/15 text-teal-300",
  },
  product: {
    id: "product",
    label: "Produto / Ideia",
    description: "Novas funcionalidades estratégicas, escopo, métricas e planejamento de produto",
    badgeClass: "border-indigo-500/40 bg-indigo-500/15 text-indigo-300",
  },
};

export const ROADMAP_TAG_LIST: RoadmapTagMeta[] = ROADMAP_TAG_IDS.map((id) => ROADMAP_TAGS[id]);

const LABEL_TO_TAG_ID = new Map<string, RoadmapTagId>();
for (const tag of ROADMAP_TAG_LIST) {
  LABEL_TO_TAG_ID.set(tag.id.toLowerCase(), tag.id);
  LABEL_TO_TAG_ID.set(tag.label.toLowerCase(), tag.id);
}
// Aliases comuns retornados por modelos ou digitados manualmente
LABEL_TO_TAG_ID.set("ui/ux", "ui-ux");
LABEL_TO_TAG_ID.set("ui ux", "ui-ux");
LABEL_TO_TAG_ID.set("ui", "ui-ux");
LABEL_TO_TAG_ID.set("ux", "ui-ux");
LABEL_TO_TAG_ID.set("design", "ui-ux");
LABEL_TO_TAG_ID.set("front-end", "frontend");
LABEL_TO_TAG_ID.set("front", "frontend");
LABEL_TO_TAG_ID.set("back-end", "backend");
LABEL_TO_TAG_ID.set("back", "backend");
LABEL_TO_TAG_ID.set("db", "database");
LABEL_TO_TAG_ID.set("banco", "database");
LABEL_TO_TAG_ID.set("sql", "database");
LABEL_TO_TAG_ID.set("postgres", "database");
LABEL_TO_TAG_ID.set("ia", "ai");
LABEL_TO_TAG_ID.set("llm", "ai");
LABEL_TO_TAG_ID.set("infra", "devops");
LABEL_TO_TAG_ID.set("deploy", "devops");
LABEL_TO_TAG_ID.set("fix", "bug");
LABEL_TO_TAG_ID.set("erro", "bug");
LABEL_TO_TAG_ID.set("seguranca", "security");
LABEL_TO_TAG_ID.set("auth", "security");
LABEL_TO_TAG_ID.set("conteudo", "content");
LABEL_TO_TAG_ID.set("seo", "content");
LABEL_TO_TAG_ID.set("blog", "content");
LABEL_TO_TAG_ID.set("produto", "product");

export function normalizeRoadmapTag(raw: string | null | undefined): RoadmapTagId | null {
  if (!raw) return null;
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/^\[|\]$/g, "")
    .replace(/^["'`]|["'`]$/g, "")
    .trim();

  const direct = LABEL_TO_TAG_ID.get(cleaned);
  if (direct) return direct;

  for (const [key, id] of LABEL_TO_TAG_ID.entries()) {
    if (cleaned === key || cleaned.includes(key)) {
      return id;
    }
  }
  return null;
}

const PREFIX_REGEX = /^\[([^\]]{2,32})\]\s*/;

/**
 * Extrai a etiqueta prefixada no título (ex.: "[UI/UX] Melhorar botão")
 * mantendo compatibilidade total com o schema atual e com agentes de IA que leem o título.
 */
export function parseTaggedTitle(rawTitle: string): {
  tag: RoadmapTagMeta | null;
  cleanTitle: string;
} {
  const match = rawTitle.match(PREFIX_REGEX);
  if (!match) {
    return { tag: null, cleanTitle: rawTitle };
  }
  const tagId = normalizeRoadmapTag(match[1]);
  if (!tagId) {
    return { tag: null, cleanTitle: rawTitle };
  }
  return {
    tag: ROADMAP_TAGS[tagId],
    cleanTitle: rawTitle.slice(match[0].length).trim() || rawTitle,
  };
}

/**
 * Aplica (ou substitui) a etiqueta no título: "[UI/UX] Título limpo".
 */
export function applyTagToTitle(rawTitle: string, tagId: RoadmapTagId | null): string {
  const { cleanTitle } = parseTaggedTitle(rawTitle.trim());
  if (!tagId) return cleanTitle;
  return `[${ROADMAP_TAGS[tagId].label}] ${cleanTitle}`;
}
