export type ManualCategoryId = "start" | "global" | "content" | "infra";

export interface ManualCategoryMeta {
  id: ManualCategoryId;
  label: string;
  description: string;
}

export const MANUAL_CATEGORIES: ManualCategoryMeta[] = [
  {
    id: "start",
    label: "Comece Aqui",
    description: "Arquitetura do CMS e fluxos ponta a ponta do dia a dia",
  },
  {
    id: "global",
    label: "App (Global)",
    description: "Recursos que funcionam entre todos os projetos",
  },
  {
    id: "content",
    label: "Fluxo de Conteúdo",
    description: "Módulos editoriais, visuais, páginas, marketing e redes sociais",
  },
  {
    id: "infra",
    label: "Infra & APIs",
    description: "Chaves de API, endpoints, crons, telemetria e logs",
  },
];

export interface ManualDefinition {
  slug: string;
  order: string;
  category: ManualCategoryId;
  title: string;
  summary: string;
  routeHref: string;
  routeLabel: string;
  fileName: string;
  tags: string[];
}

export interface ManualHeading {
  id: string;
  level: 2 | 3;
  text: string;
}

export interface LoadedManual extends ManualDefinition {
  content: string;
  headings: ManualHeading[];
}

export const MANUAL_CATALOG: ManualDefinition[] = [
  {
    slug: "visao-geral-e-fluxos",
    order: "00",
    category: "start",
    title: "Visão Geral do CMS & Fluxos Ponta a Ponta",
    summary:
      "Entenda App Global vs. Projeto Ativo, módulos da barra lateral e os 4 fluxos completos do dia a dia.",
    routeHref: "/",
    routeLabel: "Ir para Visão Geral",
    fileName: "00-visao-geral-e-fluxos.md",
    tags: ["inicio", "fluxos", "navegacao", "sidebar", "projeto ativo"],
  },
  {
    slug: "visao-geral",
    order: "01",
    category: "global",
    title: "Visão Geral (Dashboard)",
    summary:
      "Torre de controle com status dos projetos, pendências do fluxo de conteúdo, consumo de IA e atividade recente.",
    routeHref: "/",
    routeLabel: "Abrir Visão Geral",
    fileName: "01-visao-geral.md",
    tags: ["dashboard", "kpi", "resumo", "status", "health"],
  },
  {
    slug: "roadmap-e-triagem",
    order: "02",
    category: "global",
    title: "Roadmap & Triagem",
    summary:
      "Capture ideias rápidas na Triagem com classificação automática por IA e promova para o Roadmap.",
    routeHref: "/roadmap",
    routeLabel: "Abrir Roadmap",
    fileName: "02-roadmap-e-triagem.md",
    tags: ["tarefas", "triagem", "inbox", "etiquetas", "ia", "kanban"],
  },
  {
    slug: "agenda",
    order: "03",
    category: "global",
    title: "Agenda de Trabalho",
    summary:
      "Diário executivo de entregas, commits e geração automática do Morning Briefing diário.",
    routeHref: "/agenda",
    routeLabel: "Abrir Agenda",
    fileName: "03-agenda.md",
    tags: ["diario", "briefing", "commits", "cron", "planejamento"],
  },
  {
    slug: "projetos",
    order: "04",
    category: "global",
    title: "Projetos",
    summary:
      "Cadastre projetos (App ou Conteúdo), ative/desative módulos do menu, faça Ping e configure Links Rápidos.",
    routeHref: "/projects",
    routeLabel: "Abrir Projetos",
    fileName: "04-projetos.md",
    tags: ["multi-projeto", "modulos", "ping", "health check", "links rapidos"],
  },
  {
    slug: "modelos-ia",
    order: "05",
    category: "global",
    title: "Modelos IA (Free)",
    summary:
      "Teste prompts e alterne entre provedores gratuitos (NVIDIA NIM e OpenRouter) via /api/chat.",
    routeHref: "/ai-chat",
    routeLabel: "Abrir Modelos IA",
    fileName: "05-modelos-ia.md",
    tags: ["chat", "openrouter", "nvidia", "llm", "prompts"],
  },
  {
    slug: "blog-cms",
    order: "06",
    category: "content",
    title: "Blog & CMS",
    summary:
      "Crie e publique matérias em Markdown, rode automação de clipping, reescreva com IA e gere Video Kits 9:16.",
    routeHref: "/blog",
    routeLabel: "Abrir Blog & CMS",
    fileName: "06-blog-cms.md",
    tags: ["materias", "markdown", "clipping", "reescrita ia", "reportes"],
  },
  {
    slug: "pautas-muse",
    order: "07",
    category: "content",
    title: "Pautas Muse",
    summary:
      "Revise lotes de pautas enviados pelo agente Muse, gerencie autores virtuais e converta em rascunho no Blog.",
    routeHref: "/pautas",
    routeLabel: "Abrir Pautas Muse",
    fileName: "07-pautas-muse.md",
    tags: ["muse", "pautas", "autores", "revisao", "lotes"],
  },
  {
    slug: "diagramacao-daily",
    order: "08",
    category: "content",
    title: "Diagramação Daily",
    summary:
      "Monte o espelho de capa do Strategic Daily distribuindo matérias nos 7 slots e ocultando itens do automático.",
    routeHref: "/daily-layout",
    routeLabel: "Abrir Diagramação",
    fileName: "08-diagramacao-daily.md",
    tags: ["capa", "jornal", "strategic daily", "slots", "manchete"],
  },
  {
    slug: "roteiros-e-cenas",
    order: "09",
    category: "content",
    title: "Roteiros & Cenas",
    summary:
      "Estruture episódios, Shorts e Reels com templates prontos, decupagem cena a cena e diagramação preliminar.",
    routeHref: "/scripts",
    routeLabel: "Abrir Roteiros",
    fileName: "09-roteiros-e-cenas.md",
    tags: ["roteiro", "storyboard", "cenas", "webserie", "shorts"],
  },
  {
    slug: "estudio-grafico",
    order: "10",
    category: "content",
    title: "Estúdio Gráfico",
    summary:
      "Trate imagens, aplique presets visuais, busque no Wikimedia e salve direto na capa do Blog ou cena do Vídeo.",
    routeHref: "/graphic-studio",
    routeLabel: "Abrir Estúdio Gráfico",
    fileName: "10-estudio-grafico.md",
    tags: ["imagens", "capas", "wikimedia", "presets", "mockups", "fila"],
  },
  {
    slug: "galeria-de-imagens",
    order: "11",
    category: "content",
    title: "Galeria de Imagens",
    summary:
      "Centralize assets do projeto, reutilize imagens no Blog/Social em 1 clique e defina o background da Home.",
    routeHref: "/gallery",
    routeLabel: "Abrir Galeria",
    fileName: "11-galeria-de-imagens.md",
    tags: ["assets", "upload", "reutilizar", "background", "home"],
  },
  {
    slug: "paginas-e-layout",
    order: "12",
    category: "content",
    title: "Páginas & Layout",
    summary:
      "Edite a Home e crie Landing Pages (/p/[slug]) com blocos, tipografia, áudio ambiente, AI Design e Live Preview.",
    routeHref: "/pages",
    routeLabel: "Abrir Páginas",
    fileName: "12-paginas-e-layout.md",
    tags: ["landing page", "blocos", "hero", "ai design", "preview", "site-config"],
  },
  {
    slug: "marketing-e-ads",
    order: "13",
    category: "content",
    title: "Marketing & Ads",
    summary:
      "Configure Pixels (Meta, GA4, Google Ads, TikTok) sem deploy, gere UTMs, gerencie Criativos A/B e Campanhas.",
    routeHref: "/marketing",
    routeLabel: "Abrir Marketing",
    fileName: "13-marketing-e-ads.md",
    tags: ["pixels", "utm", "criativos", "campanhas", "meta ads", "ga4"],
  },
  {
    slug: "social-hub-e-video-studio",
    order: "14",
    category: "content",
    title: "Social Hub & Video Studio",
    summary:
      "Configure o Brand Kit 9:16, finalize vídeos no Video Studio, renderize MP4 e publique via Webhooks (Make/n8n).",
    routeHref: "/social",
    routeLabel: "Abrir Social Hub",
    fileName: "14-social-hub-e-video-studio.md",
    tags: ["video studio", "brand kit", "webhooks", "tiktok", "reels", "shorts"],
  },
  {
    slug: "api-keys-e-integracoes",
    order: "15",
    category: "infra",
    title: "API Keys & Integrações",
    summary:
      "Gere e revogue chaves de acesso, consulte todos os endpoints /api/v1/*, /api/muse/* e rotas de Cron.",
    routeHref: "/api-keys",
    routeLabel: "Abrir API Keys",
    fileName: "15-api-keys-e-integracoes.md",
    tags: ["api", "chaves", "x-api-key", "bearer", "cron", "endpoints"],
  },
  {
    slug: "logs-e-eventos",
    order: "16",
    category: "infra",
    title: "Logs & Eventos",
    summary:
      "Acompanhe o consumo semanal de tokens de IA, alertas de pico, erros 429 e os últimos 50 eventos de auditoria.",
    routeHref: "/logs",
    routeLabel: "Abrir Logs",
    fileName: "16-logs-e-eventos.md",
    tags: ["logs", "auditoria", "tokens", "metricas ia", "telemetria"],
  },
];

export function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
