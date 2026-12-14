export type ProjectModuleId =
  | "roadmap"
  | "agenda"
  | "scripts"
  | "daily-layout"
  | "graphic-studio"
  | "blog"
  | "social";

export type ProjectType = "app" | "content";

export interface ProjectModuleDefinition {
  id: ProjectModuleId;
  label: string;
  href: string;
  description: string;
}

export const PROJECT_MODULES: ProjectModuleDefinition[] = [
  {
    id: "roadmap",
    label: "Roadmap & Triagem",
    href: "/roadmap",
    description: "Backlog, tarefas agendadas e inbox de triagem",
  },
  {
    id: "agenda",
    label: "Agenda",
    href: "/agenda",
    description: "Diário de trabalho, commits e briefing matinal",
  },
  {
    id: "blog",
    label: "Blog & CMS",
    href: "/blog",
    description: "Matérias, automação de clipping e reportes de erro",
  },
  {
    id: "daily-layout",
    label: "Diagramação Daily",
    href: "/daily-layout",
    description: "Seleção editorial e espelho de capa do jornal Strategic Daily",
  },
  {
    id: "scripts",
    label: "Roteiros & Cenas",
    href: "/scripts",
    description: "Criação de roteiros, roteirização simples e diagramação preliminar",
  },
  {
    id: "graphic-studio",
    label: "Estúdio Gráfico",
    href: "/graphic-studio",
    description: "Edição de imagens, presets noir e fila de capas/cenas",
  },
  {
    id: "social",
    label: "Social Hub",
    href: "/social",
    description: "Roteiros, Video Kits 9:16, R2 e publicação via Webhook",
  },
];

export const ALL_MODULE_IDS: ProjectModuleId[] = PROJECT_MODULES.map((m) => m.id);

export const DEFAULT_CONTENT_MODULES: ProjectModuleId[] = [
  "roadmap",
  "agenda",
  "scripts",
  "graphic-studio",
  "social",
];

export function getProjectType(
  metadata?: Record<string, unknown> | null
): ProjectType {
  return metadata?.projectType === "content" ? "content" : "app";
}

export function normalizeHealthUrl(
  baseUrl: string,
  healthEndpoint: string
): string {
  const cleanBase = baseUrl.trim().replace(/\/+$/, "");
  if (!cleanBase) return "";
  const cleanEndpoint = healthEndpoint.trim().replace(/^\/+/, "");
  return cleanEndpoint ? `${cleanBase}/${cleanEndpoint}` : cleanBase;
}

export function getEnabledModules(
  metadata?: Record<string, unknown> | null
): ProjectModuleId[] {
  const raw = metadata?.enabledModules;
  if (!Array.isArray(raw)) {
    // Projetos existentes sem configuração explícita mantêm todos ativos por compatibilidade
    return [...ALL_MODULE_IDS];
  }
  return raw.filter((id): id is ProjectModuleId =>
    ALL_MODULE_IDS.includes(id as ProjectModuleId)
  );
}

export function isModuleEnabled(
  metadata: Record<string, unknown> | null | undefined,
  moduleId: ProjectModuleId
): boolean {
  return getEnabledModules(metadata).includes(moduleId);
}
