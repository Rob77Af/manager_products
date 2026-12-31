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
export type ManagedPageAccess = "public" | "private";

/** Rotas de autenticação que permanecem sempre públicas para evitar bloqueio de acesso. */
export const LOCKED_PUBLIC_PATHS = new Set<string>([
  "/superlicense",
  "/invite",
  "/nc/invite",
  "/auth/confirm",
]);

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
export type TitleShadowKey =
  | "broadcast"
  | "soft"
  | "deep"
  | "hard-offset"
  | "accent-glow"
  | "layered"
  | "none";
export type PageAnimationEffect =
  | "none"
  | "fade-in"
  | "slide-up"
  | "slide-down"
  | "slide-left"
  | "slide-right"
  | "zoom-in"
  | "blur-in";
export type PageAnimationEasing =
  | "ease-out"
  | "ease-in-out"
  | "cubic-smooth"
  | "spring"
  | "linear";
export type ContentMaxWidthKey = "sm" | "md" | "lg" | "full";
export type BackgroundPositionKey = "center" | "top" | "bottom" | "left" | "right";
export type BackgroundSizeKey = "cover" | "contain";
export type BackgroundFilterKey =
  | "none"
  | "grayscale"
  | "cinematic"
  | "blur-sm"
  | "blur-md"
  | "sepia"
  | "vivid"
  | "dark-moody";
export type BackgroundAnimationKey =
  | "none"
  | "ken-burns"
  | "slow-zoom-out"
  | "pan-horizontal"
  | "subtle-pulse"
  | "fade-in";
export type BlockAlignKey = "left" | "center" | "right";

export const BACKGROUND_FILTER_OPTIONS: Array<{
  value: BackgroundFilterKey;
  label: string;
  cssFilter: string;
  extraScale?: boolean;
}> = [
  { value: "none", label: "Original (Sem filtro)", cssFilter: "none" },
  { value: "grayscale", label: "Preto & Branco (Noir)", cssFilter: "grayscale(100%) contrast(1.15)" },
  { value: "cinematic", label: "Cinema Alto Contraste", cssFilter: "contrast(1.22) saturate(0.82) brightness(0.92)" },
  { value: "blur-sm", label: "Desfoque Suave", cssFilter: "blur(4px)", extraScale: true },
  { value: "blur-md", label: "Desfoque Profundo", cssFilter: "blur(10px)", extraScale: true },
  { value: "sepia", label: "Sépia Editorial", cssFilter: "sepia(65%) contrast(1.1)" },
  { value: "vivid", label: "Cores Vibrantes", cssFilter: "saturate(1.45) contrast(1.08)" },
  { value: "dark-moody", label: "Escuro Dramático", cssFilter: "brightness(0.68) contrast(1.25) saturate(0.75)" },
];

export const BACKGROUND_ANIMATION_OPTIONS: Array<{
  value: BackgroundAnimationKey;
  label: string;
}> = [
  { value: "none", label: "Estático (Sem movimento)" },
  { value: "ken-burns", label: "Ken Burns (Zoom lento contínuo)" },
  { value: "slow-zoom-out", label: "Zoom Out suave na entrada" },
  { value: "pan-horizontal", label: "Panorâmica Horizontal lenta" },
  { value: "subtle-pulse", label: "Respiração / Brilho sutil" },
  { value: "fade-in", label: "Fade In suave" },
];

export function getBackgroundFilterCss(filter?: BackgroundFilterKey | string): string {
  return BACKGROUND_FILTER_OPTIONS.find((f) => f.value === filter)?.cssFilter ?? "none";
}

export function buildBackgroundAnimationStyle(
  anim?: BackgroundAnimationKey | string
): { animation?: string } {
  switch (anim) {
    case "ken-burns":
      return { animation: "mpBgKenBurns 18s ease-in-out infinite alternate" };
    case "slow-zoom-out":
      return { animation: "mpBgZoomOut 2.2s cubic-bezier(0.22, 1, 0.36, 1) both" };
    case "pan-horizontal":
      return { animation: "mpBgPanX 20s ease-in-out infinite alternate" };
    case "subtle-pulse":
      return { animation: "mpBgPulse 8s ease-in-out infinite alternate" };
    case "fade-in":
      return { animation: "mpAnimFadeIn 1.4s ease-out both" };
    default:
      return {};
  }
}

export const TITLE_SHADOW_OPTIONS: Array<{ value: TitleShadowKey; label: string }> = [
  { value: "broadcast", label: "Contorno Broadcast (TS1)" },
  { value: "soft", label: "Sombra Suave Cinema" },
  { value: "deep", label: "Elevação Profunda" },
  { value: "hard-offset", label: "Sombra Pôster (Offset)" },
  { value: "accent-glow", label: "Brilho na Cor de Destaque" },
  { value: "layered", label: "Editorial 3D em Camadas" },
  { value: "none", label: "Sem Sombra" },
];

export const PAGE_ANIMATION_OPTIONS: Array<{ value: PageAnimationEffect; label: string }> = [
  { value: "none", label: "Sem animação" },
  { value: "fade-in", label: "Fade In (Suave)" },
  { value: "slide-up", label: "Slide Up + Fade" },
  { value: "slide-down", label: "Slide Down + Fade" },
  { value: "slide-left", label: "Slide Left + Fade" },
  { value: "slide-right", label: "Slide Right + Fade" },
  { value: "zoom-in", label: "Zoom In + Fade" },
  { value: "blur-in", label: "Blur In (Desfoque → Nítido)" },
];

export const PAGE_EASING_OPTIONS: Array<{
  value: PageAnimationEasing;
  label: string;
  css: string;
}> = [
  { value: "ease-out", label: "Ease Out (Suave)", css: "ease-out" },
  { value: "ease-in-out", label: "Ease In-Out", css: "ease-in-out" },
  { value: "cubic-smooth", label: "Cinema Smooth", css: "cubic-bezier(0.22, 1, 0.36, 1)" },
  { value: "spring", label: "Spring (Elástico)", css: "cubic-bezier(0.34, 1.56, 0.64, 1)" },
  { value: "linear", label: "Linear", css: "linear" },
];

export function getEasingCss(easing?: PageAnimationEasing | string): string {
  return PAGE_EASING_OPTIONS.find((e) => e.value === easing)?.css ?? "ease-out";
}

export function getTitleTextShadowCss(
  shadow: TitleShadowKey | undefined,
  titleStroke: boolean,
  accentColor: string
): string {
  const effective: TitleShadowKey = shadow ?? (titleStroke ? "broadcast" : "soft");
  switch (effective) {
    case "broadcast":
      return "-3px -3px 0 #000000, 3px -3px 0 #000000, -3px 3px 0 #000000, 3px 3px 0 #000000, 0 6px 0 #000000, 0 14px 32px rgba(0, 0, 0, 0.95)";
    case "soft":
      return "0 8px 30px rgba(0, 0, 0, 0.65)";
    case "deep":
      return "0 14px 42px rgba(0, 0, 0, 0.95), 0 4px 12px rgba(0, 0, 0, 0.85)";
    case "hard-offset":
      return "4px 4px 0 rgba(0, 0, 0, 0.95), 0 10px 24px rgba(0, 0, 0, 0.65)";
    case "accent-glow":
      return `0 0 28px ${accentColor}99, 0 4px 18px rgba(0, 0, 0, 0.9)`;
    case "layered":
      return `2px 2px 0 #000000, 5px 5px 0 ${accentColor}AA, 0 14px 28px rgba(0, 0, 0, 0.85)`;
    case "none":
      return "none";
  }
}

export const PAGE_ANIMATION_KEYFRAMES_CSS = `
@keyframes mpAnimFadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}
@keyframes mpAnimSlideUp {
  from { opacity: 0; transform: translateY(28px); }
  to { opacity: 1; transform: translateY(0); }
}
@keyframes mpAnimSlideDown {
  from { opacity: 0; transform: translateY(-28px); }
  to { opacity: 1; transform: translateY(0); }
}
@keyframes mpAnimSlideLeft {
  from { opacity: 0; transform: translateX(36px); }
  to { opacity: 1; transform: translateX(0); }
}
@keyframes mpAnimSlideRight {
  from { opacity: 0; transform: translateX(-36px); }
  to { opacity: 1; transform: translateX(0); }
}
@keyframes mpAnimZoomIn {
  from { opacity: 0; transform: scale(0.92); }
  to { opacity: 1; transform: scale(1); }
}
@keyframes mpAnimBlurIn {
  from { opacity: 0; filter: blur(10px); transform: translateY(10px); }
  to { opacity: 1; filter: blur(0); transform: translateY(0); }
}
@keyframes mpBgKenBurns {
  from { transform: scale(1.02); }
  to { transform: scale(1.14); }
}
@keyframes mpBgZoomOut {
  from { transform: scale(1.16); opacity: 0.7; }
  to { transform: scale(1.03); opacity: 1; }
}
@keyframes mpBgPanX {
  from { transform: scale(1.12) translateX(-3%); }
  to { transform: scale(1.12) translateX(3%); }
}
@keyframes mpBgPulse {
  from { opacity: 0.85; transform: scale(1.02); }
  to { opacity: 1; transform: scale(1.06); }
}
@keyframes mpMarquee {
  from { transform: translateX(0); }
  to { transform: translateX(-50%); }
}
`;

export function buildAnimationStyle(input: {
  effect?: PageAnimationEffect | string;
  easing?: PageAnimationEasing | string;
  durationMs?: number;
  delayMs?: number;
}): { animation?: string } {
  const effect = input.effect;
  if (!effect || effect === "none") return {};
  const map: Record<Exclude<PageAnimationEffect, "none">, string> = {
    "fade-in": "mpAnimFadeIn",
    "slide-up": "mpAnimSlideUp",
    "slide-down": "mpAnimSlideDown",
    "slide-left": "mpAnimSlideLeft",
    "slide-right": "mpAnimSlideRight",
    "zoom-in": "mpAnimZoomIn",
    "blur-in": "mpAnimBlurIn",
  };
  const keyframe = map[effect as Exclude<PageAnimationEffect, "none">];
  if (!keyframe) return {};
  const duration = Math.max(150, Math.min(3000, Number(input.durationMs) || 700));
  const delay = Math.max(0, Math.min(2000, Number(input.delayMs) || 0));
  const easing = getEasingCss(input.easing);
  return {
    animation: `${keyframe} ${duration}ms ${easing} ${delay}ms both`,
  };
}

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
  titleShadow: TitleShadowKey;
  heroAnimation: PageAnimationEffect;
  heroEasing: PageAnimationEasing;
  heroDurationMs: number;
  heroDelayMs: number;
  subtitleColor: string;
  accentColor: string;
  backgroundColor: string;
  backgroundPosition: BackgroundPositionKey;
  backgroundSize: BackgroundSizeKey;
  backgroundFilter: BackgroundFilterKey;
  backgroundAnimation: BackgroundAnimationKey;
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
  titleShadow: "broadcast",
  heroAnimation: "none",
  heroEasing: "ease-out",
  heroDurationMs: 700,
  heroDelayMs: 0,
  subtitleColor: "#E4E4E7",
  accentColor: "#F5C518",
  backgroundColor: "#000000",
  backgroundPosition: "center",
  backgroundSize: "cover",
  backgroundFilter: "none",
  backgroundAnimation: "none",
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

export type ManagedPageBlockType =
  | "text"
  | "image"
  | "cta"
  | "split"
  | "cards"
  | "bento"
  | "marquee"
  | "gallery"
  | "video"
  | "banner"
  | "faq"
  | "stats"
  | "spacer"
  | "component";

export type HeroActionStyle = "primary" | "outline" | "link";

export interface ManagedHeroAction {
  id: string;
  label: string;
  href: string;
  style: HeroActionStyle;
  openInNewTab?: boolean;
}

export interface ManagedPageBlock {
  id: string;
  type: ManagedPageBlockType;
  data: Record<string, unknown>;
}

export interface ManagedPageCustomCode {
  enabled: boolean;
  html: string;
  css: string;
  js: string;
}

export const DEFAULT_CUSTOM_CODE: ManagedPageCustomCode = {
  enabled: false,
  html: "",
  css: "",
  js: "",
};

export interface ManagedPageAudio {
  enabled: boolean;
  url: string;
  title: string;
  autoplay: boolean;
  loop: boolean;
  volume: number; // 0..100
  showPlayer: boolean;
}

export const DEFAULT_PAGE_AUDIO: ManagedPageAudio = {
  enabled: false,
  url: "",
  title: "Trilha Ambiente",
  autoplay: false,
  loop: true,
  volume: 45,
  showPlayer: true,
};

export interface ManagedPageConfig {
  path: string;
  label: string;
  kind: ManagedPageKind;
  eyebrow: string;
  title: string;
  subtitle: string;
  heroActions: ManagedHeroAction[];
  backgroundImageUrl: string | null;
  showNavbar: boolean;
  /** Applicable mainly to "/" secondary login bar */
  showAuthBar: boolean;
  showFooter: boolean;
  titlePosition: TitlePosition;
  published: boolean;
  access: ManagedPageAccess;
  template: ManagedPageTemplate;
  style: ManagedPageStyle;
  blocks: ManagedPageBlock[];
  customCode: ManagedPageCustomCode;
  audio: ManagedPageAudio;
  updatedAt: string;
}

export type StarterTemplateId =
  | "blank"
  | "campaign"
  | "institutional"
  | "partners"
  | "link-hub";

export interface PageStarterTemplate {
  id: StarterTemplateId;
  name: string;
  description: string;
  template: ManagedPageTemplate;
  eyebrow: string;
  subtitle: string;
  titlePosition: TitlePosition;
  style: Partial<ManagedPageStyle>;
  blocks: ManagedPageBlock[];
}

export const PAGE_STARTER_TEMPLATES: PageStarterTemplate[] = [
  {
    id: "blank",
    name: "Em Branco (Hero Limpo)",
    description: "Tela cheia minimalista pronta para começar do zero.",
    template: "clean-hero",
    eyebrow: "",
    subtitle: "",
    titlePosition: "center",
    style: {},
    blocks: [],
  },
  {
    id: "campaign",
    name: "Landing de Campanha / GP",
    description: "Hero cinema + métricas + seção split + cards + banner de conversão.",
    template: "editorial",
    eyebrow: "EDIÇÃO ESPECIAL · TEMPORADA 2026",
    subtitle: "Prepare sua estratégia, monte sua equipe e dispute ponto a ponto no grid.",
    titlePosition: "center-left",
    style: {
      headingFont: "Barlow Condensed",
      bodyFont: "Inter",
      titleSize: "2xl",
      titleWeight: "800",
      titleItalic: true,
      titleUppercase: true,
      accentColor: "#F5C518",
      overlayOpacity: 50,
    },
    blocks: [
      {
        id: "tpl_stats_1",
        type: "stats",
        data: {
          backgroundColor: "#0A0A0A",
          items: [
            { id: "st_1", value: "24", label: "GRANDES PRÊMIOS" },
            { id: "st_2", value: "22", label: "PILOTOS NO GRID" },
            { id: "st_3", value: "11", label: "EQUIPES OFICIAIS" },
            { id: "st_4", value: "100%", label: "ESTRATÉGIA REAL" },
          ],
        },
      },
      {
        id: "tpl_split_1",
        type: "split",
        data: {
          imageUrl: "",
          imagePosition: "left",
          eyebrow: "NO PITWALL",
          heading: "Cada decisão muda o campeonato",
          body: "Escolha seus palpites de classificação, corrida e estratégia de equipe com telemetria ao vivo.",
          ctaLabel: "GARANTIR VAGA",
          ctaHref: "/invite",
          backgroundColor: "#050505",
        },
      },
      {
        id: "tpl_cards_1",
        type: "cards",
        data: {
          eyebrow: "DESTAQUES",
          heading: "Como funciona o desafio",
          columns: 3,
          backgroundColor: "#000000",
          cardBgColor: "#0E0E10",
          items: [
            {
              id: "c_1",
              imageUrl: "",
              eyebrow: "ETAPA 01",
              title: "Poletime & Grid",
              description: "Crave o tempo da pole e os destaques da classificação.",
              ctaLabel: "",
              ctaHref: "",
            },
            {
              id: "c_2",
              imageUrl: "",
              eyebrow: "ETAPA 02",
              title: "Estratégia de Corrida",
              description: "Antecipe ultrapassagens, voltas rápidas e incidentes.",
              ctaLabel: "",
              ctaHref: "",
            },
            {
              id: "c_3",
              imageUrl: "",
              eyebrow: "ETAPA 03",
              title: "Ranking Global",
              description: "Suba na tabela e conquiste sua Superlicença.",
              ctaLabel: "",
              ctaHref: "",
            },
          ],
        },
      },
      {
        id: "tpl_banner_1",
        type: "banner",
        data: {
          eyebrow: "PRÓXIMA LARGADA",
          heading: "Pronto para assumir o rádio?",
          body: "Entre agora gratuitamente e participe da próxima etapa.",
          ctaLabel: "ALISTAR-SE AGORA",
          ctaHref: "/invite",
          backgroundImageUrl: "",
          backgroundColor: "#141417",
          textColor: "#FFFFFF",
          overlayOpacity: 40,
          align: "center",
        },
      },
    ],
  },
  {
    id: "institutional",
    name: "Institucional / Editorial",
    description: "Hero elegante + manifesto editorial + galeria + perguntas frequentes (FAQ).",
    template: "editorial",
    eyebrow: "MANIFESTO",
    subtitle: "Conheça a visão, a estética e os bastidores do projeto.",
    titlePosition: "bottom-left",
    style: {
      headingFont: "Playfair Display",
      bodyFont: "Montserrat",
      titleSize: "xl",
      titleWeight: "700",
      titleItalic: false,
      titleUppercase: false,
      titleStroke: false,
      accentColor: "#D4AF37",
      overlayOpacity: 50,
    },
    blocks: [
      {
        id: "tpl_txt_1",
        type: "text",
        data: {
          eyebrow: "NOSSA HISTÓRIA",
          heading: "Construído com obsessão pelos detalhes",
          body: "Substitua este texto pela narrativa da sua página. Você pode ajustar fonte, cor de fundo, cor de texto e alinhamento direto no editor.",
          align: "left",
          textColor: "#FFFFFF",
          backgroundColor: "#0A0A0A",
          fontFamily: "",
        },
      },
      {
        id: "tpl_gal_1",
        type: "gallery",
        data: {
          heading: "Galeria Visual",
          columns: 3,
          aspectRatio: "16:9",
          backgroundColor: "#000000",
          items: [
            { id: "g_1", imageUrl: "", caption: "Cena 01" },
            { id: "g_2", imageUrl: "", caption: "Cena 02" },
            { id: "g_3", imageUrl: "", caption: "Cena 03" },
          ],
        },
      },
      {
        id: "tpl_faq_1",
        type: "faq",
        data: {
          eyebrow: "DÚVIDAS",
          heading: "Perguntas Frequentes",
          backgroundColor: "#0A0A0A",
          items: [
            {
              id: "f_1",
              question: "Como participar gratuitamente?",
              answer: "Basta criar sua conta na página de alistamento e montar sua equipe antes do fechamento do grid.",
            },
            {
              id: "f_2",
              question: "Quando os pontos são calculados?",
              answer: "Os pontos são apurados logo após a confirmação oficial da classificação e da corrida.",
            },
          ],
        },
      },
    ],
  },
  {
    id: "partners",
    name: "Vitrine de Parceiros / Produtos",
    description: "Hero limpo + grade de 3 colunas + banner de contato.",
    template: "editorial",
    eyebrow: "PARCEIROS OFICIAIS",
    subtitle: "Marcas e criadores que aceleram junto com a nossa comunidade.",
    titlePosition: "center",
    style: {
      headingFont: "Space Grotesk",
      bodyFont: "Inter",
      titleSize: "xl",
      titleWeight: "700",
      titleItalic: false,
      titleUppercase: true,
      titleStroke: false,
      accentColor: "#F5C518",
      overlayOpacity: 40,
    },
    blocks: [
      {
        id: "tpl_p_cards",
        type: "cards",
        data: {
          eyebrow: "GRID DE PARCEIROS",
          heading: "Nossos Parceiros",
          columns: 3,
          backgroundColor: "#050505",
          cardBgColor: "#111114",
          items: [
            {
              id: "p_1",
              imageUrl: "",
              eyebrow: "PARCEIRO MASTER",
              title: "Nome do Parceiro 1",
              description: "Breve descrição do parceiro ou benefício exclusivo.",
              ctaLabel: "CONHECER",
              ctaHref: "/",
            },
            {
              id: "p_2",
              imageUrl: "",
              eyebrow: "PARCEIRO TÉCNICO",
              title: "Nome do Parceiro 2",
              description: "Breve descrição do parceiro ou benefício exclusivo.",
              ctaLabel: "CONHECER",
              ctaHref: "/",
            },
            {
              id: "p_3",
              imageUrl: "",
              eyebrow: "COMUNIDADE",
              title: "Nome do Parceiro 3",
              description: "Breve descrição do parceiro ou benefício exclusivo.",
              ctaLabel: "CONHECER",
              ctaHref: "/",
            },
          ],
        },
      },
      {
        id: "tpl_p_banner",
        type: "banner",
        data: {
          eyebrow: "SEJA PARCEIRO",
          heading: "Quer exibir sua marca no Pitwall?",
          body: "Fale com a equipe comercial e conheça os formatos editoriais e digitais.",
          ctaLabel: "ENTRAR EM CONTATO",
          ctaHref: "/partners",
          backgroundImageUrl: "",
          backgroundColor: "#111114",
          textColor: "#FFFFFF",
          overlayOpacity: 35,
          align: "center",
        },
      },
    ],
  },
  {
    id: "link-hub",
    name: "Hub de Links (Link-in-Bio)",
    description: "Página enxuta focada em botões de ação para bio do Instagram e campanhas.",
    template: "clean-hero",
    eyebrow: "LINKS OFICIAIS",
    subtitle: "Acesse rapidamente nossos canais, notícias e tabelas.",
    titlePosition: "center",
    style: {
      headingFont: "Oswald",
      bodyFont: "Inter",
      titleSize: "lg",
      titleWeight: "700",
      titleItalic: false,
      titleUppercase: true,
      titleStroke: false,
      accentColor: "#F5C518",
      overlayOpacity: 50,
    },
    blocks: [
      {
        id: "tpl_lh_1",
        type: "cta",
        data: {
          label: "ACESSAR O PITWALL (HOME)",
          href: "/",
          style: "primary",
          bgColor: "#F5C518",
          textColor: "#000000",
          align: "center",
          openInNewTab: false,
        },
      },
      {
        id: "tpl_lh_2",
        type: "cta",
        data: {
          label: "LER PADDOCK NEWS",
          href: "/news",
          style: "outline",
          bgColor: "#F5C518",
          textColor: "#FFFFFF",
          align: "center",
          openInNewTab: false,
        },
      },
      {
        id: "tpl_lh_3",
        type: "cta",
        data: {
          label: "REGULAMENTO OFICIAL",
          href: "/rules",
          style: "outline",
          bgColor: "#FFFFFF",
          textColor: "#FFFFFF",
          align: "center",
          openInNewTab: false,
        },
      },
    ],
  },
];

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
const VALID_TITLE_SHADOWS = new Set<TitleShadowKey>([
  "broadcast",
  "soft",
  "deep",
  "hard-offset",
  "accent-glow",
  "layered",
  "none",
]);
const VALID_ANIMATIONS = new Set<PageAnimationEffect>([
  "none",
  "fade-in",
  "slide-up",
  "slide-down",
  "slide-left",
  "slide-right",
  "zoom-in",
  "blur-in",
]);
const VALID_EASINGS = new Set<PageAnimationEasing>([
  "ease-out",
  "ease-in-out",
  "cubic-smooth",
  "spring",
  "linear",
]);
const VALID_CONTENT_WIDTHS = new Set<ContentMaxWidthKey>(["sm", "md", "lg", "full"]);
const VALID_BG_POSITIONS = new Set<BackgroundPositionKey>(["center", "top", "bottom", "left", "right"]);
const VALID_BG_SIZES = new Set<BackgroundSizeKey>(["cover", "contain"]);
const VALID_BG_FILTERS = new Set<BackgroundFilterKey>([
  "none",
  "grayscale",
  "cinematic",
  "blur-sm",
  "blur-md",
  "sepia",
  "vivid",
  "dark-moody",
]);
const VALID_BG_ANIMATIONS = new Set<BackgroundAnimationKey>([
  "none",
  "ken-burns",
  "slow-zoom-out",
  "pan-horizontal",
  "subtle-pulse",
  "fade-in",
]);
const VALID_BLOCK_TYPES = new Set<ManagedPageBlockType>([
  "text",
  "image",
  "cta",
  "split",
  "cards",
  "bento",
  "marquee",
  "gallery",
  "video",
  "banner",
  "faq",
  "stats",
  "spacer",
  "component",
]);

function createDefaultExistingPage(input: {
  path: string;
  label: string;
  title: string;
  access: ManagedPageAccess;
  template?: ManagedPageTemplate;
  titlePosition?: TitlePosition;
  showAuthBar?: boolean;
}): ManagedPageConfig {
  return {
    path: input.path,
    label: input.label,
    kind: "existing",
    eyebrow: "",
    title: input.title,
    subtitle: "",
    heroActions: [],
    backgroundImageUrl: null,
    showNavbar: true,
    showAuthBar: input.showAuthBar ?? false,
    showFooter: true,
    titlePosition: input.titlePosition ?? "center-left",
    published: true,
    access: input.access,
    template: input.template ?? "editorial",
    style: { ...DEFAULT_PAGE_STYLE },
    blocks: [],
    customCode: { ...DEFAULT_CUSTOM_CODE },
    audio: { ...DEFAULT_PAGE_AUDIO },
    updatedAt: "",
  };
}

export const DEFAULT_EXISTING_PAGES: ManagedPageConfig[] = [
  createDefaultExistingPage({
    path: "/",
    label: "Página Inicial (Home)",
    title: "THE STRATEGIST ONE",
    access: "public",
    template: "clean-hero",
    titlePosition: "center",
    showAuthBar: true,
  }),
  createDefaultExistingPage({
    path: "/f1",
    label: "F1 Hub / Grid",
    title: "FORMULA 1 HUB",
    access: "public",
    titlePosition: "top-left",
  }),
  createDefaultExistingPage({
    path: "/news",
    label: "Paddock News",
    title: "PADDOCK NEWS",
    access: "public",
    titlePosition: "top-left",
    showAuthBar: true,
  }),
  createDefaultExistingPage({
    path: "/terms-conditions",
    label: "Termos e Condições",
    title: "TERMOS E CONDIÇÕES",
    access: "public",
  }),
  createDefaultExistingPage({
    path: "/lore",
    label: "Universo TS1 (Lore)",
    title: "UNIVERSO TS1",
    access: "private",
  }),
  createDefaultExistingPage({
    path: "/rules",
    label: "Regulamento (Rules)",
    title: "REGULAMENTO OFICIAL",
    access: "private",
  }),
  createDefaultExistingPage({
    path: "/partners",
    label: "Parceiros (Partners)",
    title: "PARCEIROS",
    access: "private",
    titlePosition: "center",
  }),
  createDefaultExistingPage({
    path: "/daily",
    label: "TS1 Daily (Jornal)",
    title: "TS1 DAILY",
    access: "private",
    titlePosition: "top-left",
  }),
  createDefaultExistingPage({
    path: "/schedule",
    label: "Calendário (Schedule)",
    title: "CALENDÁRIO DA TEMPORADA",
    access: "private",
  }),
  createDefaultExistingPage({
    path: "/rankings",
    label: "Rankings & Classificação",
    title: "RANKINGS",
    access: "private",
  }),
  createDefaultExistingPage({
    path: "/positions",
    label: "Palpites (Positions)",
    title: "POSITIONS",
    access: "private",
  }),
  createDefaultExistingPage({
    path: "/war-room",
    label: "War Room (Mesa Tática)",
    title: "WAR ROOM",
    access: "private",
  }),
  createDefaultExistingPage({
    path: "/pitwall-nocturne",
    label: "Pitwall Nocturne",
    title: "PITWALL NOCTURNE",
    access: "private",
  }),
  createDefaultExistingPage({
    path: "/telemetry",
    label: "Telemetria",
    title: "TELEMETRIA",
    access: "private",
  }),
  createDefaultExistingPage({
    path: "/stewards",
    label: "Stewards (Comissários)",
    title: "STEWARDS",
    access: "private",
  }),
  createDefaultExistingPage({
    path: "/headquarters",
    label: "Headquarters (QG)",
    title: "HEADQUARTERS",
    access: "private",
  }),
  createDefaultExistingPage({
    path: "/crew",
    label: "Paddock Crew (Equipes)",
    title: "PADDOCK CREW",
    access: "private",
  }),
  createDefaultExistingPage({
    path: "/orders",
    label: "Ordens de Equipe (Orders)",
    title: "TEAM ORDERS",
    access: "private",
  }),
  createDefaultExistingPage({
    path: "/podium",
    label: "Pódio (Podium)",
    title: "PODIUM",
    access: "private",
  }),
  createDefaultExistingPage({
    path: "/night-lab",
    label: "Night Lab",
    title: "NIGHT LAB",
    access: "private",
  }),
  createDefaultExistingPage({
    path: "/c",
    label: "Comunidades (Paddock Clubs)",
    title: "COMUNIDADES",
    access: "private",
  }),
  createDefaultExistingPage({
    path: "/f1-results",
    label: "Resultados F1",
    title: "RESULTADOS OFICIAIS F1",
    access: "private",
  }),
  createDefaultExistingPage({
    path: "/assets",
    label: "Assets & Garagem",
    title: "ASSETS",
    access: "private",
  }),
  createDefaultExistingPage({
    path: "/admin",
    label: "Painel Admin",
    title: "ADMIN",
    access: "private",
  }),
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

export function parseVideoEmbedUrl(
  rawUrl: string
): { kind: "iframe" | "video"; src: string } | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(trimmed)) {
    if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
      return { kind: "video", src: trimmed };
    }
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        return { kind: "video", src: trimmed };
      }
    } catch {
      return null;
    }
  }

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();

    if (host === "youtube.com" || host === "m.youtube.com") {
      if (parsed.pathname.startsWith("/embed/")) {
        const id = parsed.pathname.split("/")[2];
        if (id && /^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
          return { kind: "iframe", src: `https://www.youtube.com/embed/${id}` };
        }
      }
      if (parsed.pathname.startsWith("/shorts/")) {
        const id = parsed.pathname.split("/")[2];
        if (id && /^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
          return { kind: "iframe", src: `https://www.youtube.com/embed/${id}` };
        }
      }
      const v = parsed.searchParams.get("v");
      if (v && /^[a-zA-Z0-9_-]{6,20}$/.test(v)) {
        return { kind: "iframe", src: `https://www.youtube.com/embed/${v}` };
      }
    }

    if (host === "youtu.be") {
      const id = parsed.pathname.replace(/^\/+/, "").split("/")[0];
      if (id && /^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
        return { kind: "iframe", src: `https://www.youtube.com/embed/${id}` };
      }
    }

    if (host === "vimeo.com" || host === "player.vimeo.com") {
      const match = parsed.pathname.match(/\/(?:video\/)?(\d{5,15})/);
      if (match?.[1]) {
        return { kind: "iframe", src: `https://player.vimeo.com/video/${match[1]}` };
      }
    }
  } catch {
    return null;
  }

  return null;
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
    titleShadow:
      typeof obj.titleShadow === "string" &&
      VALID_TITLE_SHADOWS.has(obj.titleShadow as TitleShadowKey)
        ? (obj.titleShadow as TitleShadowKey)
        : fallback.titleShadow,
    heroAnimation:
      typeof obj.heroAnimation === "string" &&
      VALID_ANIMATIONS.has(obj.heroAnimation as PageAnimationEffect)
        ? (obj.heroAnimation as PageAnimationEffect)
        : fallback.heroAnimation,
    heroEasing:
      typeof obj.heroEasing === "string" &&
      VALID_EASINGS.has(obj.heroEasing as PageAnimationEasing)
        ? (obj.heroEasing as PageAnimationEasing)
        : fallback.heroEasing,
    heroDurationMs:
      typeof obj.heroDurationMs === "number" && Number.isFinite(obj.heroDurationMs)
        ? Math.max(150, Math.min(3000, Math.round(obj.heroDurationMs)))
        : fallback.heroDurationMs,
    heroDelayMs:
      typeof obj.heroDelayMs === "number" && Number.isFinite(obj.heroDelayMs)
        ? Math.max(0, Math.min(2000, Math.round(obj.heroDelayMs)))
        : fallback.heroDelayMs,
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
    backgroundFilter:
      typeof obj.backgroundFilter === "string" &&
      VALID_BG_FILTERS.has(obj.backgroundFilter as BackgroundFilterKey)
        ? (obj.backgroundFilter as BackgroundFilterKey)
        : fallback.backgroundFilter,
    backgroundAnimation:
      typeof obj.backgroundAnimation === "string" &&
      VALID_BG_ANIMATIONS.has(obj.backgroundAnimation as BackgroundAnimationKey)
        ? (obj.backgroundAnimation as BackgroundAnimationKey)
        : fallback.backgroundAnimation,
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

function sanitizeColumns(raw: unknown, fallback: 2 | 3 | 4 = 3): 2 | 3 | 4 {
  const num = Number(raw);
  if (num === 2 || num === 3 || num === 4) return num;
  return fallback;
}

function sanitizeBlockEffects(rawData: Record<string, unknown>): Record<string, unknown> {
  const effects: Record<string, unknown> = {};
  if (
    typeof rawData.animation === "string" &&
    VALID_ANIMATIONS.has(rawData.animation as PageAnimationEffect) &&
    rawData.animation !== "none"
  ) {
    effects.animation = rawData.animation;
  }
  if (
    typeof rawData.animationEasing === "string" &&
    VALID_EASINGS.has(rawData.animationEasing as PageAnimationEasing)
  ) {
    effects.animationEasing = rawData.animationEasing;
  }
  if (typeof rawData.animationDurationMs === "number" && Number.isFinite(rawData.animationDurationMs)) {
    effects.animationDurationMs = Math.max(150, Math.min(3000, Math.round(rawData.animationDurationMs)));
  }
  if (typeof rawData.animationDelayMs === "number" && Number.isFinite(rawData.animationDelayMs)) {
    effects.animationDelayMs = Math.max(0, Math.min(2000, Math.round(rawData.animationDelayMs)));
  }
  if (
    typeof rawData.textShadow === "string" &&
    VALID_TITLE_SHADOWS.has(rawData.textShadow as TitleShadowKey) &&
    rawData.textShadow !== "none"
  ) {
    effects.textShadow = rawData.textShadow;
  }
  return effects;
}

export function sanitizeBlocks(raw: unknown): ManagedPageBlock[] {
  if (!Array.isArray(raw)) return [];
  const blocks: ManagedPageBlock[] = [];

  for (const item of raw.slice(0, 40)) {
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
    const commonEffects = sanitizeBlockEffects(rawData);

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
    } else if (type === "cards") {
      const rawItems = Array.isArray(rawData.items) ? rawData.items : [];
      const items = rawItems
        .slice(0, 12)
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === "object"))
        .map((it, idx) => {
          const img = typeof it.imageUrl === "string" ? it.imageUrl.trim() : "";
          return {
            id: typeof it.id === "string" && it.id.trim() ? it.id.trim().slice(0, 48) : `card_${idx + 1}`,
            imageUrl: img && isValidPageBackgroundUrl(img) ? img : "",
            eyebrow: typeof it.eyebrow === "string" ? it.eyebrow.trim().slice(0, 80) : "",
            title: typeof it.title === "string" ? it.title.trim().slice(0, 120) : "",
            description: typeof it.description === "string" ? it.description.slice(0, 600) : "",
            ctaLabel: typeof it.ctaLabel === "string" ? it.ctaLabel.trim().slice(0, 50) : "",
            ctaHref: sanitizeHref(it.ctaHref),
          };
        });
      blocks.push({
        id,
        type: "cards",
        data: {
          eyebrow: typeof rawData.eyebrow === "string" ? rawData.eyebrow.trim().slice(0, 100) : "",
          heading: typeof rawData.heading === "string" ? rawData.heading.trim().slice(0, 180) : "",
          columns: sanitizeColumns(rawData.columns, 3),
          backgroundColor: sanitizeColor(rawData.backgroundColor, "#000000"),
          cardBgColor: sanitizeColor(rawData.cardBgColor, "#0E0E10"),
          items,
        },
      });
    } else if (type === "bento") {
      const rawItems = Array.isArray(rawData.items) ? rawData.items : [];
      const items = rawItems
        .slice(0, 8)
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === "object"))
        .map((it, idx) => {
          const img = typeof it.imageUrl === "string" ? it.imageUrl.trim() : "";
          return {
            id: typeof it.id === "string" && it.id.trim() ? it.id.trim().slice(0, 48) : `bento_${idx + 1}`,
            span: it.span === "wide" ? "wide" : "normal",
            imageUrl: img && isValidPageBackgroundUrl(img) ? img : "",
            eyebrow: typeof it.eyebrow === "string" ? it.eyebrow.trim().slice(0, 80) : "",
            title: typeof it.title === "string" ? it.title.trim().slice(0, 120) : "",
            description: typeof it.description === "string" ? it.description.slice(0, 500) : "",
            ctaLabel: typeof it.ctaLabel === "string" ? it.ctaLabel.trim().slice(0, 50) : "",
            ctaHref: sanitizeHref(it.ctaHref),
          };
        });
      blocks.push({
        id,
        type: "bento",
        data: {
          eyebrow: typeof rawData.eyebrow === "string" ? rawData.eyebrow.trim().slice(0, 100) : "",
          heading: typeof rawData.heading === "string" ? rawData.heading.trim().slice(0, 180) : "",
          backgroundColor: sanitizeColor(rawData.backgroundColor, "#000000"),
          cardBgColor: sanitizeColor(rawData.cardBgColor, "#0C0C0E"),
          items,
        },
      });
    } else if (type === "marquee") {
      const rawItems = Array.isArray(rawData.items)
        ? rawData.items.filter((x): x is string => typeof x === "string" && x.trim().length > 0)
        : typeof rawData.text === "string"
          ? rawData.text
              .split("|")
              .map((s) => s.trim())
              .filter(Boolean)
          : [];
      const speed =
        rawData.speed === "slow" || rawData.speed === "fast" ? rawData.speed : "normal";
      blocks.push({
        id,
        type: "marquee",
        data: {
          items: rawItems.slice(0, 20).map((s) => s.trim().slice(0, 80)),
          speed,
          backgroundColor: sanitizeColor(rawData.backgroundColor, "#0A0A0A"),
          textColor: sanitizeColor(rawData.textColor, "#FFFFFF"),
          uppercase: typeof rawData.uppercase === "boolean" ? rawData.uppercase : true,
        },
      });
    } else if (type === "gallery") {
      const rawItems = Array.isArray(rawData.items) ? rawData.items : [];
      const aspect =
        rawData.aspectRatio === "16:9" ||
        rawData.aspectRatio === "4:3" ||
        rawData.aspectRatio === "1:1"
          ? rawData.aspectRatio
          : "16:9";
      const items = rawItems
        .slice(0, 16)
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === "object"))
        .map((it, idx) => {
          const img = typeof it.imageUrl === "string" ? it.imageUrl.trim() : "";
          return {
            id: typeof it.id === "string" && it.id.trim() ? it.id.trim().slice(0, 48) : `gal_${idx + 1}`,
            imageUrl: img && isValidPageBackgroundUrl(img) ? img : "",
            caption: typeof it.caption === "string" ? it.caption.trim().slice(0, 160) : "",
          };
        });
      blocks.push({
        id,
        type: "gallery",
        data: {
          heading: typeof rawData.heading === "string" ? rawData.heading.trim().slice(0, 160) : "",
          columns: sanitizeColumns(rawData.columns, 3),
          aspectRatio: aspect,
          backgroundColor: sanitizeColor(rawData.backgroundColor, "#000000"),
          items,
        },
      });
    } else if (type === "video") {
      const rawUrl = typeof rawData.videoUrl === "string" ? rawData.videoUrl.trim().slice(0, 1024) : "";
      const width =
        rawData.width === "full" || rawData.width === "wide" || rawData.width === "medium"
          ? rawData.width
          : "wide";
      blocks.push({
        id,
        type: "video",
        data: {
          heading: typeof rawData.heading === "string" ? rawData.heading.trim().slice(0, 160) : "",
          videoUrl: rawUrl,
          caption: typeof rawData.caption === "string" ? rawData.caption.trim().slice(0, 240) : "",
          width,
          backgroundColor: sanitizeColor(rawData.backgroundColor, "#000000"),
        },
      });
    } else if (type === "banner") {
      const bgImg =
        typeof rawData.backgroundImageUrl === "string" ? rawData.backgroundImageUrl.trim() : "";
      const opacityRaw =
        typeof rawData.overlayOpacity === "number" && Number.isFinite(rawData.overlayOpacity)
          ? Math.max(0, Math.min(90, Math.round(rawData.overlayOpacity)))
          : 45;
      blocks.push({
        id,
        type: "banner",
        data: {
          eyebrow: typeof rawData.eyebrow === "string" ? rawData.eyebrow.trim().slice(0, 100) : "",
          heading: typeof rawData.heading === "string" ? rawData.heading.trim().slice(0, 180) : "",
          body: typeof rawData.body === "string" ? rawData.body.slice(0, 1200) : "",
          ctaLabel: typeof rawData.ctaLabel === "string" ? rawData.ctaLabel.trim().slice(0, 60) : "",
          ctaHref: sanitizeHref(rawData.ctaHref),
          backgroundImageUrl: bgImg && isValidPageBackgroundUrl(bgImg) ? bgImg : "",
          backgroundColor: sanitizeColor(rawData.backgroundColor, "#141417"),
          textColor: sanitizeColor(rawData.textColor, "#FFFFFF"),
          overlayOpacity: opacityRaw,
          align: sanitizeAlign(rawData.align, "center"),
        },
      });
    } else if (type === "faq") {
      const rawItems = Array.isArray(rawData.items) ? rawData.items : [];
      const items = rawItems
        .slice(0, 20)
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === "object"))
        .map((it, idx) => ({
          id: typeof it.id === "string" && it.id.trim() ? it.id.trim().slice(0, 48) : `faq_${idx + 1}`,
          question: typeof it.question === "string" ? it.question.trim().slice(0, 220) : "",
          answer: typeof it.answer === "string" ? it.answer.slice(0, 2000) : "",
        }));
      blocks.push({
        id,
        type: "faq",
        data: {
          eyebrow: typeof rawData.eyebrow === "string" ? rawData.eyebrow.trim().slice(0, 100) : "",
          heading: typeof rawData.heading === "string" ? rawData.heading.trim().slice(0, 180) : "",
          backgroundColor: sanitizeColor(rawData.backgroundColor, "#0A0A0A"),
          items,
        },
      });
    } else if (type === "stats") {
      const rawItems = Array.isArray(rawData.items) ? rawData.items : [];
      const items = rawItems
        .slice(0, 6)
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === "object"))
        .map((it, idx) => ({
          id: typeof it.id === "string" && it.id.trim() ? it.id.trim().slice(0, 48) : `stat_${idx + 1}`,
          value: typeof it.value === "string" ? it.value.trim().slice(0, 40) : "",
          label: typeof it.label === "string" ? it.label.trim().slice(0, 80) : "",
        }));
      blocks.push({
        id,
        type: "stats",
        data: {
          backgroundColor: sanitizeColor(rawData.backgroundColor, "#0A0A0A"),
          items,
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
    const last = blocks[blocks.length - 1];
    if (last && Object.keys(commonEffects).length > 0) {
      last.data = { ...last.data, ...commonEffects };
    }
  }
  return blocks;
}

export function isValidAudioUrl(value: string): boolean {
  if (!value) return true;
  if (value.startsWith("data:audio/")) {
    return (
      value.length <= 3_000_000 &&
      /^data:audio\/(mpeg|mp3|ogg|wav|webm|mp4|x-m4a|aac);base64,[A-Za-z0-9+/=]+$/.test(value)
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

export function sanitizePageAudio(
  raw: unknown,
  fallback: ManagedPageAudio = DEFAULT_PAGE_AUDIO
): ManagedPageAudio {
  if (!raw || typeof raw !== "object") return { ...fallback };
  const obj = raw as Record<string, unknown>;
  const rawUrl = typeof obj.url === "string" ? obj.url.trim() : fallback.url;
  return {
    enabled: typeof obj.enabled === "boolean" ? obj.enabled : fallback.enabled,
    url: rawUrl && isValidAudioUrl(rawUrl) ? rawUrl : "",
    title:
      typeof obj.title === "string" && obj.title.trim()
        ? obj.title.trim().slice(0, 80)
        : fallback.title,
    autoplay: typeof obj.autoplay === "boolean" ? obj.autoplay : fallback.autoplay,
    loop: typeof obj.loop === "boolean" ? obj.loop : fallback.loop,
    volume:
      typeof obj.volume === "number" && Number.isFinite(obj.volume)
        ? Math.max(0, Math.min(100, Math.round(obj.volume)))
        : fallback.volume,
    showPlayer: typeof obj.showPlayer === "boolean" ? obj.showPlayer : fallback.showPlayer,
  };
}

export function sanitizeCustomCode(
  raw: unknown,
  fallback: ManagedPageCustomCode = DEFAULT_CUSTOM_CODE
): ManagedPageCustomCode {
  if (!raw || typeof raw !== "object") return { ...fallback };
  const obj = raw as Record<string, unknown>;
  return {
    enabled: typeof obj.enabled === "boolean" ? obj.enabled : fallback.enabled,
    html: typeof obj.html === "string" ? obj.html.slice(0, 250_000) : fallback.html,
    css: typeof obj.css === "string" ? obj.css.slice(0, 120_000) : fallback.css,
    js: typeof obj.js === "string" ? obj.js.slice(0, 120_000) : fallback.js,
  };
}

export function buildCustomCodeSrcDoc(code: ManagedPageCustomCode): string {
  const html = code.html || "";
  const css = code.css?.trim() || "";
  const js = code.js?.trim() || "";

  const isFullDocument = /<!doctype\s+html|<html[\s>]/i.test(html);
  if (isFullDocument) {
    let doc = html;
    if (css) {
      const styleTag = `<style>${css}</style>`;
      doc = /<\/head>/i.test(doc) ? doc.replace(/<\/head>/i, `${styleTag}</head>`) : `${styleTag}${doc}`;
    }
    if (js) {
      const scriptTag = `<script>${js}<\/script>`;
      doc = /<\/body>/i.test(doc) ? doc.replace(/<\/body>/i, `${scriptTag}</body>`) : `${doc}${scriptTag}`;
    }
    return doc;
  }

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; background: #000000; color: #ffffff; font-family: system-ui, -apple-system, sans-serif; }
    ${css}
  </style>
</head>
<body>
  ${html}
  ${js ? `<script>${js}<\/script>` : ""}
</body>
</html>`;
}

export function sanitizeHeroActions(raw: unknown): ManagedHeroAction[] {
  if (!Array.isArray(raw)) return [];
  const actions: ManagedHeroAction[] = [];
  for (const item of raw.slice(0, 6)) {
    if (!item || typeof item !== "object") continue;
    const obj = item as Record<string, unknown>;
    const label = typeof obj.label === "string" ? obj.label.trim().slice(0, 60) : "";
    if (!label) continue;
    const href = sanitizeHref(obj.href) || "/";
    const style: HeroActionStyle =
      obj.style === "primary" || obj.style === "outline" || obj.style === "link"
        ? obj.style
        : "outline";
    actions.push({
      id:
        typeof obj.id === "string" && obj.id.trim()
          ? obj.id.trim().slice(0, 48)
          : `ha_${actions.length + 1}`,
      label,
      href,
      style,
      openInNewTab: Boolean(obj.openInNewTab),
    });
  }
  return actions;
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
      heroActions: [],
      backgroundImageUrl: null,
      showNavbar: true,
      showAuthBar: true,
      showFooter: true,
      titlePosition: "center" as TitlePosition,
      published: true,
      access: (LOCKED_PUBLIC_PATHS.has(path) ? "public" : "private") as ManagedPageAccess,
      template: "clean-hero" as ManagedPageTemplate,
      style: { ...DEFAULT_PAGE_STYLE },
      blocks: [],
      customCode: { ...DEFAULT_CUSTOM_CODE },
      audio: { ...DEFAULT_PAGE_AUDIO },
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
    heroActions:
      obj.heroActions !== undefined
        ? sanitizeHeroActions(obj.heroActions)
        : base.heroActions ?? [],
    backgroundImageUrl,
    showNavbar: typeof obj.showNavbar === "boolean" ? obj.showNavbar : base.showNavbar,
    showAuthBar: typeof obj.showAuthBar === "boolean" ? obj.showAuthBar : base.showAuthBar,
    showFooter: typeof obj.showFooter === "boolean" ? obj.showFooter : base.showFooter,
    titlePosition: isValidTitlePosition(obj.titlePosition)
      ? obj.titlePosition
      : base.titlePosition,
    published: typeof obj.published === "boolean" ? obj.published : base.published,
    access: LOCKED_PUBLIC_PATHS.has(path)
      ? "public"
      : obj.access === "public" || obj.access === "private"
        ? obj.access
        : base.access,
    template:
      obj.template === "editorial" || obj.template === "clean-hero"
        ? obj.template
        : base.template,
    style: sanitizePageStyle(obj.style, base.style),
    blocks: obj.blocks !== undefined ? sanitizeBlocks(obj.blocks) : base.blocks,
    customCode: sanitizeCustomCode(obj.customCode, base.customCode),
    audio: sanitizePageAudio(obj.audio, base.audio),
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
