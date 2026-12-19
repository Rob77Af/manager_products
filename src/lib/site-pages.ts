import { getProjectHomeBackgroundUrl } from "@/lib/project-gallery";

export type TitlePosition =
  | "top-left"
  | "top-center"
  | "top-right"
  | "center-left"
  | "center"
  | "center-right"
  | "bottom-left"
  | "bottom-center"
  | "bottom-right";

export type ManagedPageKind = "existing" | "custom";
export type ManagedPageTemplate = "clean-hero" | "editorial";

export interface ManagedPageBlock {
  id: string;
  type: "text" | "cta" | "component";
  data?: Record<string, unknown>;
}

export interface ManagedPageConfig {
  path: string;
  label: string;
  kind: ManagedPageKind;
  title: string;
  backgroundImageUrl: string | null;
  showNavbar: boolean;
  /** Applicable mainly to "/" secondary login bar */
  showAuthBar: boolean;
  titlePosition: TitlePosition;
  published: boolean;
  template: ManagedPageTemplate;
  blocks: ManagedPageBlock[];
  updatedAt: string;
}

export const TITLE_POSITION_OPTIONS: Array<{
  value: TitlePosition;
  label: string;
  shortLabel: string;
}> = [
  { value: "top-left", label: "Superior Esquerdo", shortLabel: "Sup. Esq." },
  { value: "top-center", label: "Superior Centro", shortLabel: "Sup. Centro" },
  { value: "top-right", label: "Superior Direito", shortLabel: "Sup. Dir." },
  { value: "center-left", label: "Meio Esquerdo", shortLabel: "Meio Esq." },
  { value: "center", label: "Centro (Meio)", shortLabel: "Centro" },
  { value: "center-right", label: "Meio Direito", shortLabel: "Meio Dir." },
  { value: "bottom-left", label: "Inferior Esquerdo", shortLabel: "Inf. Esq." },
  { value: "bottom-center", label: "Inferior Centro", shortLabel: "Inf. Centro" },
  { value: "bottom-right", label: "Inferior Direito", shortLabel: "Inf. Dir." },
];

const VALID_TITLE_POSITIONS = new Set<TitlePosition>(
  TITLE_POSITION_OPTIONS.map((o) => o.value)
);

export const DEFAULT_EXISTING_PAGES: ManagedPageConfig[] = [
  {
    path: "/",
    label: "Página Inicial (Home)",
    kind: "existing",
    title: "THE STRATEGIST ONE",
    backgroundImageUrl: null,
    showNavbar: true,
    showAuthBar: true,
    titlePosition: "center",
    published: true,
    template: "clean-hero",
    blocks: [],
    updatedAt: "",
  },
  {
    path: "/news",
    label: "Paddock News",
    kind: "existing",
    title: "PADDOCK NEWS",
    backgroundImageUrl: null,
    showNavbar: true,
    showAuthBar: true,
    titlePosition: "top-left",
    published: true,
    template: "editorial",
    blocks: [],
    updatedAt: "",
  },
];

const EXISTING_PAGE_PATHS = new Set(DEFAULT_EXISTING_PAGES.map((p) => p.path));

export function isValidTitlePosition(value: unknown): value is TitlePosition {
  return typeof value === "string" && VALID_TITLE_POSITIONS.has(value as TitlePosition);
}

export function isValidPageBackgroundUrl(value: string): boolean {
  if (!value) return true;
  if (value.startsWith("data:image/")) {
    return (
      value.length <= 1_400_000 &&
      /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value)
    );
  }
  if (value.length > 2048) return false;
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function normalizeCustomPagePath(rawInput: string): string | null {
  const trimmed = rawInput.trim().toLowerCase();
  if (!trimmed) return null;
  const withoutPrefix = trimmed
    .replace(/^https?:\/\/[^/]+/i, "")
    .replace(/^\/+/, "")
    .replace(/^p\//, "");

  const slug = withoutPrefix
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 64);

  if (!slug) return null;
  return `/p/${slug}`;
}

export function normalizePagePath(rawPath: string): string | null {
  const trimmed = rawPath.trim();
  if (EXISTING_PAGE_PATHS.has(trimmed)) return trimmed;
  return normalizeCustomPagePath(trimmed);
}

function sanitizeBlocks(raw: unknown): ManagedPageBlock[] {
  if (!Array.isArray(raw)) return [];
  const blocks: ManagedPageBlock[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const obj = item as Record<string, unknown>;
    const id = typeof obj.id === "string" && obj.id.trim() ? obj.id.trim() : "";
    const type = obj.type;
    if (!id || (type !== "text" && type !== "cta" && type !== "component")) continue;
    blocks.push({
      id,
      type,
      data: obj.data && typeof obj.data === "object" ? (obj.data as Record<string, unknown>) : {},
    });
  }
  return blocks;
}

export function sanitizeManagedPageConfig(
  raw: unknown,
  fallback?: ManagedPageConfig
): ManagedPageConfig | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const rawPath = typeof obj.path === "string" ? obj.path : fallback?.path ?? "";
  const path = normalizePagePath(rawPath);
  if (!path) return null;

  const isExisting = EXISTING_PAGE_PATHS.has(path);
  const base =
    fallback ??
    DEFAULT_EXISTING_PAGES.find((p) => p.path === path) ?? {
      path,
      label: path.replace(/^\/p\//, ""),
      kind: isExisting ? "existing" : "custom",
      title: "",
      backgroundImageUrl: null,
      showNavbar: true,
      showAuthBar: true,
      titlePosition: "center" as TitlePosition,
      published: true,
      template: "clean-hero" as ManagedPageTemplate,
      blocks: [],
      updatedAt: "",
    };

  const bgRaw =
    typeof obj.backgroundImageUrl === "string"
      ? obj.backgroundImageUrl.trim()
      : obj.backgroundImageUrl === null
        ? ""
        : base.backgroundImageUrl ?? "";

  const backgroundImageUrl = bgRaw && isValidPageBackgroundUrl(bgRaw) ? bgRaw : null;

  return {
    path,
    label:
      typeof obj.label === "string" && obj.label.trim()
        ? obj.label.trim().slice(0, 80)
        : base.label,
    kind: isExisting ? "existing" : "custom",
    title:
      typeof obj.title === "string"
        ? obj.title.trim().slice(0, 140)
        : base.title,
    backgroundImageUrl,
    showNavbar: typeof obj.showNavbar === "boolean" ? obj.showNavbar : base.showNavbar,
    showAuthBar: typeof obj.showAuthBar === "boolean" ? obj.showAuthBar : base.showAuthBar,
    titlePosition: isValidTitlePosition(obj.titlePosition)
      ? obj.titlePosition
      : base.titlePosition,
    published: typeof obj.published === "boolean" ? obj.published : base.published,
    template:
      obj.template === "editorial" || obj.template === "clean-hero"
        ? obj.template
        : base.template,
    blocks: obj.blocks !== undefined ? sanitizeBlocks(obj.blocks) : base.blocks,
    updatedAt:
      typeof obj.updatedAt === "string" && obj.updatedAt.trim()
        ? obj.updatedAt
        : base.updatedAt || new Date().toISOString(),
  };
}

export function getProjectSitePages(
  metadata?: Record<string, unknown> | null
): ManagedPageConfig[] {
  const homeBgLegacy = getProjectHomeBackgroundUrl(metadata);
  const rawList = metadata && Array.isArray(metadata.sitePages) ? metadata.sitePages : [];

  const byPath = new Map<string, ManagedPageConfig>();
  for (const def of DEFAULT_EXISTING_PAGES) {
    byPath.set(def.path, {
      ...def,
      backgroundImageUrl: def.path === "/" ? homeBgLegacy : def.backgroundImageUrl,
    });
  }

  for (const item of rawList) {
    if (!item || typeof item !== "object") continue;
    const rawPath = typeof (item as Record<string, unknown>).path === "string"
      ? ((item as Record<string, unknown>).path as string)
      : "";
    const normalizedPath = normalizePagePath(rawPath);
    if (!normalizedPath) continue;
    const sanitized = sanitizeManagedPageConfig(item, byPath.get(normalizedPath));
    if (sanitized) {
      byPath.set(sanitized.path, sanitized);
    }
  }

  // Keep "/" background synced if legacy homeBackgroundImageUrl exists and "/" has null
  const home = byPath.get("/");
  if (home && !home.backgroundImageUrl && homeBgLegacy) {
    byPath.set("/", { ...home, backgroundImageUrl: homeBgLegacy });
  }

  const orderedExisting = DEFAULT_EXISTING_PAGES.map((d) => byPath.get(d.path)!);
  const customPages = Array.from(byPath.values())
    .filter((p) => p.kind === "custom")
    .sort((a, b) => a.path.localeCompare(b.path));

  return [...orderedExisting, ...customPages];
}
