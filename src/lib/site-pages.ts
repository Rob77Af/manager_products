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

export type PageFontId =
  | "Play"
  | "Oswald"
  | "Anton"
  | "Bebas Neue"
  | "Rajdhani"
  | "Barlow Condensed"
  | "Space Grotesk"
  | "Cinzel"
  | "Playfair Display"
  | "Montserrat"
  | "Inter";

export type TitleSizeKey = "sm" | "md" | "lg" | "xl" | "2xl";
export type TitleWeightKey = "400" | "600" | "700" | "800" | "900";
export type TitleTrackingKey = "tight" | "normal" | "wide" | "widest";
export type ContentMaxWidthKey = "sm" | "md" | "lg" | "full";
export type BackgroundPositionKey = "center" | "top" | "bottom" | "left" | "right";
export type BackgroundSizeKey = "cover" | "contain";
export type BlockAlignKey = "left" | "center" | "right";

export interface PageFontOption {
  id: PageFontId;
  label: string;
  category: string;
  googleSpec: string;
}

export const PAGE_FONT_OPTIONS: PageFontOption[] = [
  { id: "Play", label: "Play", category: "Broadcast TS1 (Padrão)", googleSpec: "Play:wght@400;700" },
  { id: "Oswald", label: "Oswald", category: "Condensada Impacto", googleSpec: "Oswald:wght@400;600;700" },
  { id: "Anton", label: "Anton", category: "Display Pôster", googleSpec: "Anton" },
  { id: "Bebas Neue", label: "Bebas Neue", category: "Editorial Esportiva", googleSpec: "Bebas+Neue" },
  { id: "Rajdhani", label: "Rajdhani", category: "Técnica Motorsport", googleSpec: "Rajdhani:wght@400;600;700" },
  { id: "Barlow Condensed", label: "Barlow Condensed", category: "Broadcast FIA", googleSpec: "Barlow+Condensed:ital,wght@0,400;0,600;0,700;0,800;1,700" },
  { id: "Space Grotesk", label: "Space Grotesk", category: "Geométrica Moderna", googleSpec: "Space+Grotesk:wght@400;600;700" },
  { id: "Cinzel", label: "Cinzel", category: "Clássica / Gala", googleSpec: "Cinzel:wght@400;600;700;800" },
  { id: "Playfair Display", label: "Playfair Display", category: "Editorial Serifada", googleSpec: "Playfair+Display:ital,wght@0,400;0,700;0,800;1,700" },
  { id: "Montserrat", label: "Montserrat", category: "Clean Contemporânea", googleSpec: "Montserrat:ital,wght@0,400;0,600;0,700;0,800;0,900;1,700" },
  { id: "Inter", label: "Inter", category: "UI / Leitura", googleSpec: "Inter:wght@400;600;700;800" },
];

const VALID_FONTS = new Set<PageFontId>(PAGE_FONT_OPTIONS.map((f) => f.id));

export function buildGoogleFontsUrl(fonts: Array<PageFontId | undefined | null>): string | null {
  const unique = Array.from(
    new Set(fonts.filter((f): f is PageFontId => Boolean(f && VALID_FONTS.has(f))))
  );
  if (unique.length === 0) return null;
  const families = unique
    .map((id) => PAGE_FONT_OPTIONS.find((f) => f.id === id)?.googleSpec)
    .filter(Boolean)
    .map((spec) => `family=${spec}`);
  if (families.length === 0) return null;
  return `https://fonts.googleapis.com/css2?${families.join("&")}&display=swap`;
}

export interface ManagedPageStyle {
  headingFont: PageFontId;
  bodyFont: PageFontId;
  titleSize: TitleSizeKey;
  titleWeight: TitleWeightKey;
  titleItalic: boolean;
  titleUppercase: boolean;
  titleTracking: TitleTrackingKey;
  titleColor: string;
  titleStroke: boolean;
  subtitleColor: string;
  accentColor: string;
  backgroundColor: string;
  backgroundPosition: BackgroundPositionKey;
  backgroundSize: BackgroundSizeKey;
  overlayColor: string;
  overlayOpacity: number; // 0..90
  contentMaxWidth: ContentMaxWidthKey;
}

export const DEFAULT_PAGE_STYLE: ManagedPageStyle = {
  headingFont: "Play",
  bodyFont: "Play",
  titleSize: "xl",
  titleWeight: "700",
  titleItalic: true,
  titleUppercase: true,
  titleTracking: "normal",
  titleColor: "#FFFFFF",
  titleStroke: true,
  subtitleColor: "#E4E4E7",
  accentColor: "#F5C518",
  backgroundColor: "#000000",
  backgroundPosition: "center",
  backgroundSize: "cover",
  overlayColor: "#000000",
  overlayOpacity: 45,
  contentMaxWidth: "lg",
};

export interface ArtisticPreset {
  id: string;
  name: string;
  description: string;
  style: Partial<ManagedPageStyle>;
}

export const ARTISTIC_PRESETS: ArtisticPreset[] = [
  {
    id: "pitwall-noir",
    name: "Pitwall Noir (TS1)",
    description: "Broadcast F1 clássico: Play itálico, contorno duro e amarelo #F5C518.",
    style: {
      headingFont: "Play",
      bodyFont: "Play",
      titleSize: "xl",
      titleWeight: "700",
      titleItalic: true,
      titleUppercase: true,
      titleTracking: "normal",
      titleColor: "#FFFFFF",
      titleStroke: true,
      subtitleColor: "#E4E4E7",
      accentColor: "#F5C518",
      backgroundColor: "#000000",
      overlayColor: "#000000",
      overlayOpacity: 45,
    },
  },
  {
    id: "cinema-poster",
    name: "Cinema Pôster",
    description: "Display condensado de alto impacto com vinheta dramática.",
    style: {
      headingFont: "Anton",
      bodyFont: "Inter",
      titleSize: "2xl",
      titleWeight: "400",
      titleItalic: false,
      titleUppercase: true,
      titleTracking: "wide",
      titleColor: "#FFFFFF",
      titleStroke: false,
      subtitleColor: "#D4D4D8",
      accentColor: "#E10600",
      backgroundColor: "#050505",
      overlayColor: "#000000",
      overlayOpacity: 55,
    },
  },
  {
    id: "editorial-luxury",
    name: "Editorial Gala",
    description: "Serifada clássica refinada para campanhas e apresentações especiais.",
    style: {
      headingFont: "Playfair Display",
      bodyFont: "Montserrat",
      titleSize: "xl",
      titleWeight: "700",
      titleItalic: false,
      titleUppercase: false,
      titleTracking: "tight",
      titleColor: "#FAFAFA",
      titleStroke: false,
      subtitleColor: "#E5E5E5",
      accentColor: "#D4AF37",
      backgroundColor: "#0A0A0A",
      overlayColor: "#09090B",
      overlayOpacity: 50,
    },
  },
  {
    id: "clean-minimal",
    name: "Minimalista Clean",
    description: "Tipografia moderna sem contorno, foco em fotografia limpa.",
    style: {
      headingFont: "Space Grotesk",
      bodyFont: "Inter",
      titleSize: "lg",
      titleWeight: "700",
      titleItalic: false,
      titleUppercase: false,
      titleTracking: "tight",
      titleColor: "#FFFFFF",
      titleStroke: false,
      subtitleColor: "#F4F4F5",
      accentColor: "#FFFFFF",
      backgroundColor: "#09090B",
      overlayColor: "#000000",
      overlayOpacity: 30,
    },
  },
];

export type ManagedPageBlockType = "text" | "image" | "cta" | "split" | "spacer" | "component";

export interface ManagedPageBlock {
  id: string;
  type: ManagedPageBlockType;
  data: Record<string, unknown>;
}

export interface ManagedPageConfig {
  path: string;
  label: string;
  kind: ManagedPageKind;
  eyebrow: string;
  title: string;
  subtitle: string;
  backgroundImageUrl: string | null;
  showNavbar: boolean;
  /** Applicable mainly to "/" secondary login bar */
  showAuthBar: boolean;
  showFooter: boolean;
  titlePosition: TitlePosition;
  published: boolean;
  template: ManagedPageTemplate;
  style: ManagedPageStyle;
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

const VALID_TITLE_SIZES = new Set<TitleSizeKey>(["sm", "md", "lg", "xl", "2xl"]);
const VALID_TITLE_WEIGHTS = new Set<TitleWeightKey>(["400", "600", "700", "800", "900"]);
const VALID_TITLE_TRACKINGS = new Set<TitleTrackingKey>(["tight", "normal", "wide", "widest"]);
const VALID_CONTENT_WIDTHS = new Set<ContentMaxWidthKey>(["sm", "md", "lg", "full"]);
const VALID_BG_POSITIONS = new Set<BackgroundPositionKey>(["center", "top", "bottom", "left", "right"]);
const VALID_BG_SIZES = new Set<BackgroundSizeKey>(["cover", "contain"]);
const VALID_BLOCK_TYPES = new Set<ManagedPageBlockType>([
  "text",
  "image",
  "cta",
  "split",
  "spacer",
  "component",
]);

export const DEFAULT_EXISTING_PAGES: ManagedPageConfig[] = [
  {
    path: "/",
    label: "Página Inicial (Home)",
    kind: "existing",
    eyebrow: "",
    title: "THE STRATEGIST ONE",
    subtitle: "",
    backgroundImageUrl: null,
    showNavbar: true,
    showAuthBar: true,
    showFooter: true,
    titlePosition: "center",
    published: true,
    template: "clean-hero",
    style: { ...DEFAULT_PAGE_STYLE },
    blocks: [],
    updatedAt: "",
  },
  {
    path: "/news",
    label: "Paddock News",
    kind: "existing",
    eyebrow: "",
    title: "PADDOCK NEWS",
    subtitle: "",
    backgroundImageUrl: null,
    showNavbar: true,
    showAuthBar: true,
    showFooter: true,
    titlePosition: "top-left",
    published: true,
    template: "editorial",
    style: { ...DEFAULT_PAGE_STYLE },
    blocks: [],
    updatedAt: "",
  },
];

const EXISTING_PAGE_PATHS = new Set(DEFAULT_EXISTING_PAGES.map((p) => p.path));

export function isValidTitlePosition(value: unknown): value is TitlePosition {
  return typeof value === "string" && VALID_TITLE_POSITIONS.has(value as TitlePosition);
}

export function isValidHexColor(value: unknown): value is string {
  return typeof value === "string" && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value.trim());
}

function sanitizeColor(value: unknown, fallback: string): string {
  if (isValidHexColor(value)) return value.trim();
  return fallback;
}

export function isValidPageBackgroundUrl(value: string): boolean {
  if (!value) return true;
  if (value.startsWith("data:image/")) {
    return (
      value.length <= 1_800_000 &&
      /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(value)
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

export function sanitizePageStyle(
  raw: unknown,
  fallback: ManagedPageStyle = DEFAULT_PAGE_STYLE
): ManagedPageStyle {
  if (!raw || typeof raw !== "object") return { ...fallback };
  const obj = raw as Record<string, unknown>;

  const opacityRaw =
    typeof obj.overlayOpacity === "number" && Number.isFinite(obj.overlayOpacity)
      ? Math.max(0, Math.min(90, Math.round(obj.overlayOpacity)))
      : fallback.overlayOpacity;

  return {
    headingFont:
      typeof obj.headingFont === "string" && VALID_FONTS.has(obj.headingFont as PageFontId)
        ? (obj.headingFont as PageFontId)
        : fallback.headingFont,
    bodyFont:
      typeof obj.bodyFont === "string" && VALID_FONTS.has(obj.bodyFont as PageFontId)
        ? (obj.bodyFont as PageFontId)
        : fallback.bodyFont,
    titleSize:
      typeof obj.titleSize === "string" && VALID_TITLE_SIZES.has(obj.titleSize as TitleSizeKey)
        ? (obj.titleSize as TitleSizeKey)
        : fallback.titleSize,
    titleWeight:
      typeof obj.titleWeight === "string" && VALID_TITLE_WEIGHTS.has(obj.titleWeight as TitleWeightKey)
        ? (obj.titleWeight as TitleWeightKey)
        : fallback.titleWeight,
    titleItalic: typeof obj.titleItalic === "boolean" ? obj.titleItalic : fallback.titleItalic,
    titleUppercase:
      typeof obj.titleUppercase === "boolean" ? obj.titleUppercase : fallback.titleUppercase,
    titleTracking:
      typeof obj.titleTracking === "string" &&
      VALID_TITLE_TRACKINGS.has(obj.titleTracking as TitleTrackingKey)
        ? (obj.titleTracking as TitleTrackingKey)
        : fallback.titleTracking,
    titleColor: sanitizeColor(obj.titleColor, fallback.titleColor),
    titleStroke: typeof obj.titleStroke === "boolean" ? obj.titleStroke : fallback.titleStroke,
    subtitleColor: sanitizeColor(obj.subtitleColor, fallback.subtitleColor),
    accentColor: sanitizeColor(obj.accentColor, fallback.accentColor),
    backgroundColor: sanitizeColor(obj.backgroundColor, fallback.backgroundColor),
    backgroundPosition:
      typeof obj.backgroundPosition === "string" &&
      VALID_BG_POSITIONS.has(obj.backgroundPosition as BackgroundPositionKey)
        ? (obj.backgroundPosition as BackgroundPositionKey)
        : fallback.backgroundPosition,
    backgroundSize:
      typeof obj.backgroundSize === "string" &&
      VALID_BG_SIZES.has(obj.backgroundSize as BackgroundSizeKey)
        ? (obj.backgroundSize as BackgroundSizeKey)
        : fallback.backgroundSize,
    overlayColor: sanitizeColor(obj.overlayColor, fallback.overlayColor),
    overlayOpacity: opacityRaw,
    contentMaxWidth:
      typeof obj.contentMaxWidth === "string" &&
      VALID_CONTENT_WIDTHS.has(obj.contentMaxWidth as ContentMaxWidthKey)
        ? (obj.contentMaxWidth as ContentMaxWidthKey)
        : fallback.contentMaxWidth,
  };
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

function sanitizeHref(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const v = raw.trim();
  if (!v) return "";
  if (v.startsWith("/") && !v.startsWith("//")) return v.slice(0, 512);
  if (v.startsWith("#")) return v.slice(0, 128);
  try {
    const parsed = new URL(v);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return v.slice(0, 1024);
    }
  } catch {
    return "";
  }
  return "";
}

function sanitizeAlign(raw: unknown, fallback: BlockAlignKey = "left"): BlockAlignKey {
  return raw === "left" || raw === "center" || raw === "right" ? raw : fallback;
}

export function sanitizeBlocks(raw: unknown): ManagedPageBlock[] {
  if (!Array.isArray(raw)) return [];
  const blocks: ManagedPageBlock[] = [];

  for (const item of raw.slice(0, 30)) {
    if (!item || typeof item !== "object") continue;
    const obj = item as Record<string, unknown>;
    const id =
      typeof obj.id === "string" && obj.id.trim()
        ? obj.id.trim().slice(0, 64)
        : `blk_${blocks.length + 1}`;
    const type = obj.type;
    if (typeof type !== "string" || !VALID_BLOCK_TYPES.has(type as ManagedPageBlockType)) {
      continue;
    }

    const rawData =
      obj.data && typeof obj.data === "object" ? (obj.data as Record<string, unknown>) : {};

    if (type === "text") {
      blocks.push({
        id,
        type: "text",
        data: {
          eyebrow: typeof rawData.eyebrow === "string" ? rawData.eyebrow.trim().slice(0, 100) : "",
          heading: typeof rawData.heading === "string" ? rawData.heading.trim().slice(0, 180) : "",
          body: typeof rawData.body === "string" ? rawData.body.slice(0, 4000) : "",
          align: sanitizeAlign(rawData.align, "left"),
          textColor: sanitizeColor(rawData.textColor, "#FFFFFF"),
          backgroundColor: sanitizeColor(rawData.backgroundColor, "#0A0A0A"),
          fontFamily:
            typeof rawData.fontFamily === "string" &&
            VALID_FONTS.has(rawData.fontFamily as PageFontId)
              ? rawData.fontFamily
              : "",
        },
      });
    } else if (type === "image") {
      const imgUrl = typeof rawData.imageUrl === "string" ? rawData.imageUrl.trim() : "";
      const aspect =
        rawData.aspectRatio === "16:9" ||
        rawData.aspectRatio === "4:3" ||
        rawData.aspectRatio === "1:1" ||
        rawData.aspectRatio === "21:9" ||
        rawData.aspectRatio === "auto"
          ? rawData.aspectRatio
          : "16:9";
      const width =
        rawData.width === "full" || rawData.width === "wide" || rawData.width === "medium"
          ? rawData.width
          : "wide";
      blocks.push({
        id,
        type: "image",
        data: {
          imageUrl: imgUrl && isValidPageBackgroundUrl(imgUrl) ? imgUrl : "",
          alt: typeof rawData.alt === "string" ? rawData.alt.trim().slice(0, 160) : "",
          caption: typeof rawData.caption === "string" ? rawData.caption.trim().slice(0, 260) : "",
          aspectRatio: aspect,
          width,
        },
      });
    } else if (type === "cta") {
      const btnStyle =
        rawData.style === "primary" || rawData.style === "outline" || rawData.style === "ghost"
          ? rawData.style
          : "primary";
      blocks.push({
        id,
        type: "cta",
        data: {
          label: typeof rawData.label === "string" ? rawData.label.trim().slice(0, 80) : "SAIBA MAIS",
          href: sanitizeHref(rawData.href) || "/",
          style: btnStyle,
          bgColor: sanitizeColor(rawData.bgColor, "#F5C518"),
          textColor: sanitizeColor(rawData.textColor, "#000000"),
          align: sanitizeAlign(rawData.align, "center"),
          openInNewTab: Boolean(rawData.openInNewTab),
        },
      });
    } else if (type === "split") {
      const imgUrl = typeof rawData.imageUrl === "string" ? rawData.imageUrl.trim() : "";
      blocks.push({
        id,
        type: "split",
        data: {
          imageUrl: imgUrl && isValidPageBackgroundUrl(imgUrl) ? imgUrl : "",
          imagePosition: rawData.imagePosition === "right" ? "right" : "left",
          eyebrow: typeof rawData.eyebrow === "string" ? rawData.eyebrow.trim().slice(0, 100) : "",
          heading: typeof rawData.heading === "string" ? rawData.heading.trim().slice(0, 180) : "",
          body: typeof rawData.body === "string" ? rawData.body.slice(0, 3000) : "",
          ctaLabel: typeof rawData.ctaLabel === "string" ? rawData.ctaLabel.trim().slice(0, 60) : "",
          ctaHref: sanitizeHref(rawData.ctaHref),
          backgroundColor: sanitizeColor(rawData.backgroundColor, "#0A0A0A"),
        },
      });
    } else if (type === "spacer") {
      const height =
        rawData.height === "sm" || rawData.height === "md" || rawData.height === "lg"
          ? rawData.height
          : "md";
      blocks.push({
        id,
        type: "spacer",
        data: {
          height,
          showLine: Boolean(rawData.showLine),
          lineColor: sanitizeColor(rawData.lineColor, "#27272A"),
        },
      });
    } else {
      blocks.push({
        id,
        type: "component",
        data: rawData,
      });
    }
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
      eyebrow: "",
      title: "",
      subtitle: "",
      backgroundImageUrl: null,
      showNavbar: true,
      showAuthBar: true,
      showFooter: true,
      titlePosition: "center" as TitlePosition,
      published: true,
      template: "clean-hero" as ManagedPageTemplate,
      style: { ...DEFAULT_PAGE_STYLE },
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
    eyebrow:
      typeof obj.eyebrow === "string"
        ? obj.eyebrow.trim().slice(0, 120)
        : base.eyebrow,
    title:
      typeof obj.title === "string"
        ? obj.title.trim().slice(0, 160)
        : base.title,
    subtitle:
      typeof obj.subtitle === "string"
        ? obj.subtitle.trim().slice(0, 420)
        : base.subtitle,
    backgroundImageUrl,
    showNavbar: typeof obj.showNavbar === "boolean" ? obj.showNavbar : base.showNavbar,
    showAuthBar: typeof obj.showAuthBar === "boolean" ? obj.showAuthBar : base.showAuthBar,
    showFooter: typeof obj.showFooter === "boolean" ? obj.showFooter : base.showFooter,
    titlePosition: isValidTitlePosition(obj.titlePosition)
      ? obj.titlePosition
      : base.titlePosition,
    published: typeof obj.published === "boolean" ? obj.published : base.published,
    template:
      obj.template === "editorial" || obj.template === "clean-hero"
        ? obj.template
        : base.template,
    style: sanitizePageStyle(obj.style, base.style),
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
      style: { ...def.style },
      backgroundImageUrl: def.path === "/" ? homeBgLegacy : def.backgroundImageUrl,
    });
  }

  for (const item of rawList) {
    if (!item || typeof item !== "object") continue;
    const rawPath =
      typeof (item as Record<string, unknown>).path === "string"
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
