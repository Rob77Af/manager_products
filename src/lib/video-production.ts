export type TargetPlatformProfileId =
  | "tiktok-9x16"
  | "reels-9x16"
  | "shorts-9x16"
  | "feed-4x5"
  | "youtube-16x9";

export interface PlatformProfileMeta {
  id: TargetPlatformProfileId;
  label: string;
  platform: "tiktok" | "instagram" | "youtube";
  format: "short" | "reel" | "post" | "video";
  width: number;
  height: number;
  aspectLabel: string;
  safeZone: {
    topPx: number;
    bottomPx: number;
    rightPx: number;
    leftPx: number;
    recommendedMarginV: number;
  };
}

export const TARGET_PLATFORM_PROFILES: Record<TargetPlatformProfileId, PlatformProfileMeta> = {
  "tiktok-9x16": {
    id: "tiktok-9x16",
    label: "TikTok (9:16)",
    platform: "tiktok",
    format: "short",
    width: 1080,
    height: 1920,
    aspectLabel: "9:16",
    safeZone: { topPx: 170, bottomPx: 360, rightPx: 135, leftPx: 50, recommendedMarginV: 390 },
  },
  "reels-9x16": {
    id: "reels-9x16",
    label: "Instagram Reels (9:16)",
    platform: "instagram",
    format: "reel",
    width: 1080,
    height: 1920,
    aspectLabel: "9:16",
    safeZone: { topPx: 160, bottomPx: 340, rightPx: 120, leftPx: 50, recommendedMarginV: 360 },
  },
  "shorts-9x16": {
    id: "shorts-9x16",
    label: "YouTube Shorts (9:16)",
    platform: "youtube",
    format: "short",
    width: 1080,
    height: 1920,
    aspectLabel: "9:16",
    safeZone: { topPx: 140, bottomPx: 310, rightPx: 120, leftPx: 50, recommendedMarginV: 340 },
  },
  "feed-4x5": {
    id: "feed-4x5",
    label: "Instagram Feed (4:5)",
    platform: "instagram",
    format: "post",
    width: 1080,
    height: 1350,
    aspectLabel: "4:5",
    safeZone: { topPx: 60, bottomPx: 90, rightPx: 48, leftPx: 48, recommendedMarginV: 120 },
  },
  "youtube-16x9": {
    id: "youtube-16x9",
    label: "YouTube Horizontal (16:9)",
    platform: "youtube",
    format: "video",
    width: 1920,
    height: 1080,
    aspectLabel: "16:9",
    safeZone: { topPx: 50, bottomPx: 100, rightPx: 60, leftPx: 60, recommendedMarginV: 90 },
  },
};

export interface SubtitleStyleConfig {
  enabled: boolean;
  fontFamily: "Play" | "DejaVu Sans";
  bold: boolean;
  fontSize: number;
  primaryColor: string;
  outlineColor: string;
  boxEnabled: boolean;
  boxColor: string;
  boxOpacity: number;
  outlineWidth: number;
  alignment: "bottom" | "middle" | "top";
  marginV: number;
}

export interface BrandSoundtrackTrack {
  id: string;
  title: string;
  url: string;
}

export interface SoundtrackSelectionConfig {
  enabled: boolean;
  trackUrl: string;
  trackLabel: string;
  volume: number;
  fadeOutSec: number;
  ducking: boolean;
}

export interface BrandingOverlayConfig {
  useIntro: boolean;
  introUrl: string;
  introDurationSec: number;
  useOutro: boolean;
  outroUrl: string;
  outroDurationSec: number;
  useWatermark: boolean;
  watermarkUrl: string;
  watermarkPosition: "top-left" | "top-right" | "bottom-right";
  watermarkOpacity: number;
  watermarkWidthPx: number;
}

export interface VideoBrandKitConfig {
  defaultProfile: TargetPlatformProfileId;
  subtitles: SubtitleStyleConfig;
  soundtrack: SoundtrackSelectionConfig;
  branding: BrandingOverlayConfig;
  tracksLibrary: BrandSoundtrackTrack[];
}

export interface PostVideoOverrideConfig {
  targetProfile?: TargetPlatformProfileId;
  subtitles?: Partial<SubtitleStyleConfig>;
  soundtrack?: Partial<SoundtrackSelectionConfig>;
  branding?: Partial<BrandingOverlayConfig>;
}

export interface ResolvedVideoConfig {
  targetProfile: TargetPlatformProfileId;
  profileMeta: PlatformProfileMeta;
  subtitles: SubtitleStyleConfig;
  soundtrack: SoundtrackSelectionConfig;
  branding: BrandingOverlayConfig;
}

export interface SrtBlock {
  index: number;
  startSec: number;
  endSec: number;
  text: string;
}

const TS1_R2_BASE = "https://pub-70e7bc2d28d343cc8bfaae101436cfb8.r2.dev";

export const TS1_SOUNDTRACK_PRESETS: BrandSoundtrackTrack[] = [
  {
    id: "ts1-theme",
    title: "The Strategist One (Theme)",
    url: `${TS1_R2_BASE}/${encodeURIComponent("The Strategist One (Theme).mp3")}`,
  },
  {
    id: "motorik-telemetry",
    title: "Motorik Telemetry",
    url: `${TS1_R2_BASE}/${encodeURIComponent("MOTORIK TELEMETRY.m4a")}`,
  },
  {
    id: "pitwall-nocturne",
    title: "Pitwall Nocturne",
    url: `${TS1_R2_BASE}/${encodeURIComponent("Pitwal Nocturne.m4a")}`,
  },
  {
    id: "night-stint",
    title: "Night Stint",
    url: `${TS1_R2_BASE}/${encodeURIComponent("Night Stint.m4a")}`,
  },
  {
    id: "strategist-ambient",
    title: "Strategist Terminal (Ambient)",
    url: `${TS1_R2_BASE}/${encodeURIComponent("Strategist Terminal (Ambient - No Drums).m4a")}`,
  },
  {
    id: "cold-war-engines",
    title: "Cold War Engines",
    url: `${TS1_R2_BASE}/${encodeURIComponent("COLD WAR ENGINES.m4a")}`,
  },
  {
    id: "brake-late",
    title: "Brake Late",
    url: `${TS1_R2_BASE}/${encodeURIComponent("Brake Late.m4a")}`,
  },
  {
    id: "checkered-flag",
    title: "Checkered Flag",
    url: `${TS1_R2_BASE}/${encodeURIComponent("Checkered Flag.m4a")}`,
  },
];

export const DEFAULT_VIDEO_BRAND_KIT: VideoBrandKitConfig = {
  defaultProfile: "tiktok-9x16",
  subtitles: {
    enabled: true,
    fontFamily: "Play",
    bold: true,
    fontSize: 56,
    primaryColor: "#FFFFFF",
    outlineColor: "#000000",
    boxEnabled: true,
    boxColor: "#000000",
    boxOpacity: 0.72,
    outlineWidth: 3,
    alignment: "bottom",
    marginV: 390,
  },
  soundtrack: {
    enabled: false,
    trackUrl: TS1_SOUNDTRACK_PRESETS[0].url,
    trackLabel: TS1_SOUNDTRACK_PRESETS[0].title,
    volume: 0.14,
    fadeOutSec: 1.5,
    ducking: true,
  },
  branding: {
    useIntro: false,
    introUrl: "",
    introDurationSec: 2.5,
    useOutro: false,
    outroUrl: "",
    outroDurationSec: 2.5,
    useWatermark: false,
    watermarkUrl: "",
    watermarkPosition: "top-right",
    watermarkOpacity: 0.88,
    watermarkWidthPx: 160,
  },
  tracksLibrary: TS1_SOUNDTRACK_PRESETS,
};

function sanitizeHexColor(value: unknown, fallback: string): string {
  if (typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value.trim())) {
    return value.trim().toUpperCase();
  }
  return fallback;
}

function clampNum(value: unknown, min: number, max: number, fallback: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function normalizeSubtitleConfig(
  raw: Partial<SubtitleStyleConfig> | undefined,
  base: SubtitleStyleConfig
): SubtitleStyleConfig {
  const r = raw ?? {};
  return {
    enabled: typeof r.enabled === "boolean" ? r.enabled : base.enabled,
    fontFamily: r.fontFamily === "DejaVu Sans" || r.fontFamily === "Play" ? r.fontFamily : base.fontFamily,
    bold: typeof r.bold === "boolean" ? r.bold : base.bold,
    fontSize: Math.round(clampNum(r.fontSize, 24, 110, base.fontSize)),
    primaryColor: sanitizeHexColor(r.primaryColor, base.primaryColor),
    outlineColor: sanitizeHexColor(r.outlineColor, base.outlineColor),
    boxEnabled: typeof r.boxEnabled === "boolean" ? r.boxEnabled : base.boxEnabled,
    boxColor: sanitizeHexColor(r.boxColor, base.boxColor),
    boxOpacity: Number(clampNum(r.boxOpacity, 0, 1, base.boxOpacity).toFixed(2)),
    outlineWidth: Math.round(clampNum(r.outlineWidth, 0, 10, base.outlineWidth)),
    alignment:
      r.alignment === "top" || r.alignment === "middle" || r.alignment === "bottom"
        ? r.alignment
        : base.alignment,
    marginV: Math.round(clampNum(r.marginV, 20, 700, base.marginV)),
  };
}

function normalizeSoundtrackConfig(
  raw: Partial<SoundtrackSelectionConfig> | undefined,
  base: SoundtrackSelectionConfig
): SoundtrackSelectionConfig {
  const r = raw ?? {};
  return {
    enabled: typeof r.enabled === "boolean" ? r.enabled : base.enabled,
    trackUrl: typeof r.trackUrl === "string" ? r.trackUrl.trim() : base.trackUrl,
    trackLabel: typeof r.trackLabel === "string" ? r.trackLabel.trim() : base.trackLabel,
    volume: Number(clampNum(r.volume, 0, 0.8, base.volume).toFixed(2)),
    fadeOutSec: Number(clampNum(r.fadeOutSec, 0, 5, base.fadeOutSec).toFixed(1)),
    ducking: typeof r.ducking === "boolean" ? r.ducking : base.ducking,
  };
}

function normalizeBrandingConfig(
  raw: Partial<BrandingOverlayConfig> | undefined,
  base: BrandingOverlayConfig
): BrandingOverlayConfig {
  const r = raw ?? {};
  return {
    useIntro: typeof r.useIntro === "boolean" ? r.useIntro : base.useIntro,
    introUrl: typeof r.introUrl === "string" ? r.introUrl.trim() : base.introUrl,
    introDurationSec: Number(clampNum(r.introDurationSec, 0.5, 8, base.introDurationSec).toFixed(1)),
    useOutro: typeof r.useOutro === "boolean" ? r.useOutro : base.useOutro,
    outroUrl: typeof r.outroUrl === "string" ? r.outroUrl.trim() : base.outroUrl,
    outroDurationSec: Number(clampNum(r.outroDurationSec, 0.5, 8, base.outroDurationSec).toFixed(1)),
    useWatermark: typeof r.useWatermark === "boolean" ? r.useWatermark : base.useWatermark,
    watermarkUrl: typeof r.watermarkUrl === "string" ? r.watermarkUrl.trim() : base.watermarkUrl,
    watermarkPosition:
      r.watermarkPosition === "top-left" ||
      r.watermarkPosition === "top-right" ||
      r.watermarkPosition === "bottom-right"
        ? r.watermarkPosition
        : base.watermarkPosition,
    watermarkOpacity: Number(clampNum(r.watermarkOpacity, 0.1, 1, base.watermarkOpacity).toFixed(2)),
    watermarkWidthPx: Math.round(clampNum(r.watermarkWidthPx, 60, 420, base.watermarkWidthPx)),
  };
}

/** Reads the project's Video Brand Kit from `projects.metadata` with safe defaults. */
export function getProjectVideoBrandKit(
  metadata?: Record<string, unknown> | null
): VideoBrandKitConfig {
  const raw =
    metadata?.videoBrandKit && typeof metadata.videoBrandKit === "object"
      ? (metadata.videoBrandKit as Partial<VideoBrandKitConfig>)
      : {};

  const defaultProfile =
    raw.defaultProfile && raw.defaultProfile in TARGET_PLATFORM_PROFILES
      ? (raw.defaultProfile as TargetPlatformProfileId)
      : DEFAULT_VIDEO_BRAND_KIT.defaultProfile;

  const tracksLibrary = Array.isArray(raw.tracksLibrary)
    ? raw.tracksLibrary
        .filter(
          (t): t is BrandSoundtrackTrack =>
            Boolean(t && typeof t.title === "string" && typeof t.url === "string" && t.url.trim())
        )
        .map((t, idx) => ({
          id: t.id?.trim() || `track-${idx + 1}`,
          title: t.title.trim(),
          url: t.url.trim(),
        }))
    : DEFAULT_VIDEO_BRAND_KIT.tracksLibrary;

  return {
    defaultProfile,
    subtitles: normalizeSubtitleConfig(raw.subtitles, DEFAULT_VIDEO_BRAND_KIT.subtitles),
    soundtrack: normalizeSoundtrackConfig(raw.soundtrack, DEFAULT_VIDEO_BRAND_KIT.soundtrack),
    branding: normalizeBrandingConfig(raw.branding, DEFAULT_VIDEO_BRAND_KIT.branding),
    tracksLibrary,
  };
}

/** Reads per-post video overrides from `projects.metadata.videoPostConfigs[postId]`. */
export function getPostVideoOverride(
  metadata: Record<string, unknown> | null | undefined,
  postId: string
): PostVideoOverrideConfig {
  const all =
    metadata?.videoPostConfigs && typeof metadata.videoPostConfigs === "object"
      ? (metadata.videoPostConfigs as Record<string, PostVideoOverrideConfig>)
      : {};
  const entry = all[postId];
  return entry && typeof entry === "object" ? entry : {};
}

/** Resolves the effective rendering config by merging Project Brand Kit + Post override. */
export function resolvePostVideoConfig(
  metadata: Record<string, unknown> | null | undefined,
  postId: string,
  postPlatform?: string
): ResolvedVideoConfig {
  const kit = getProjectVideoBrandKit(metadata);
  const override = getPostVideoOverride(metadata, postId);

  let fallbackProfile = kit.defaultProfile;
  if (postPlatform === "instagram") fallbackProfile = "reels-9x16";
  else if (postPlatform === "youtube") fallbackProfile = "shorts-9x16";
  else if (postPlatform === "tiktok") fallbackProfile = "tiktok-9x16";

  const targetProfile =
    override.targetProfile && override.targetProfile in TARGET_PLATFORM_PROFILES
      ? override.targetProfile
      : fallbackProfile;

  return {
    targetProfile,
    profileMeta: TARGET_PLATFORM_PROFILES[targetProfile],
    subtitles: normalizeSubtitleConfig(override.subtitles, kit.subtitles),
    soundtrack: normalizeSoundtrackConfig(override.soundtrack, kit.soundtrack),
    branding: normalizeBrandingConfig(override.branding, kit.branding),
  };
}

function parseSrtTimestamp(raw: string): number {
  const m = raw.trim().match(/^(\d{2}):(\d{2}):(\d{2})[,.](\d{1,3})$/);
  if (!m) return 0;
  const h = Number(m[1]);
  const min = Number(m[2]);
  const s = Number(m[3]);
  const ms = Number(m[4].padEnd(3, "0"));
  return h * 3600 + min * 60 + s + ms / 1000;
}

export function formatSrtTimestamp(totalSeconds: number): string {
  const clamped = Math.max(0, totalSeconds);
  const totalMs = Math.round(clamped * 1000);
  const hours = Math.floor(totalMs / 3_600_000);
  const mins = Math.floor((totalMs % 3_600_000) / 60_000);
  const secs = Math.floor((totalMs % 60_000) / 1000);
  const ms = totalMs % 1000;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
}

/** Parses standard `.srt` subtitle content into structured editable blocks. */
export function parseSrtBlocks(srt: string): SrtBlock[] {
  const chunks = srt
    .replace(/\r\n/g, "\n")
    .trim()
    .split(/\n\s*\n/);

  const blocks: SrtBlock[] = [];
  for (const chunk of chunks) {
    const lines = chunk.split("\n").map((l) => l.trimEnd()).filter(Boolean);
    if (lines.length < 2) continue;

    const timingLineIndex = lines[1].includes("-->") ? 1 : lines[0].includes("-->") ? 0 : -1;
    if (timingLineIndex === -1) continue;

    const [rawStart, rawEnd] = lines[timingLineIndex].split("-->").map((s) => s.trim());
    const text = lines
      .slice(timingLineIndex + 1)
      .join("\n")
      .trim();

    blocks.push({
      index: blocks.length + 1,
      startSec: Number(parseSrtTimestamp(rawStart).toFixed(2)),
      endSec: Number(parseSrtTimestamp(rawEnd).toFixed(2)),
      text,
    });
  }
  return blocks;
}

/** Serializes editable subtitle blocks back into `.srt` format. */
export function serializeSrtBlocks(blocks: SrtBlock[]): string {
  return blocks
    .filter((b) => b.text.trim().length > 0)
    .map((b, idx) => {
      const start = formatSrtTimestamp(b.startSec);
      const end = formatSrtTimestamp(Math.max(b.startSec + 0.4, b.endSec));
      return `${idx + 1}\n${start} --> ${end}\n${b.text.trim()}`;
    })
    .join("\n\n");
}

/** Proportionally redistributes subtitle timestamps across the real audio duration by word count. */
export function resyncSrtBlocksToDuration(blocks: SrtBlock[], totalSec: number): SrtBlock[] {
  const safeDuration = Math.max(1, totalSec);
  const nonEmpty = blocks.filter((b) => b.text.trim().length > 0);
  if (nonEmpty.length === 0) return [];

  const weights = nonEmpty.map((b) => Math.max(1, b.text.trim().split(/\s+/).length));
  const totalWeight = weights.reduce((acc, w) => acc + w, 0);

  let cursor = 0;
  return nonEmpty.map((b, i) => {
    const slice = (weights[i] / totalWeight) * safeDuration;
    const startSec = Number(cursor.toFixed(2));
    cursor += slice;
    const endSec = Number((i === nonEmpty.length - 1 ? safeDuration : cursor).toFixed(2));
    return {
      ...b,
      index: i + 1,
      startSec,
      endSec,
    };
  });
}
