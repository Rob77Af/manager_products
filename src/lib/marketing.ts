export type AdChannel =
  | "meta_ads"
  | "google_ads"
  | "tiktok_ads"
  | "youtube_ads"
  | "x_ads"
  | "influencer"
  | "organic";

export type CampaignObjective = "traffic" | "leads" | "awareness" | "conversions";
export type CampaignStatus = "draft" | "active" | "paused" | "completed";
export type CreativeFormat = "feed_4_5" | "stories_9_16" | "landscape_16_9" | "square_1_1";
export type CreativeVariant = "A" | "B" | "C";
export type CreativeStatus = "testing" | "winner" | "paused";

export interface MarketingCampaign {
  id: string;
  name: string;
  channel: AdChannel;
  objective: CampaignObjective;
  status: CampaignStatus;
  budgetTotal: number;
  budgetDaily: number;
  spent: number;
  startDate: string;
  endDate: string;
  landingPath: string;
  utmCampaign: string;
  impressions: number;
  clicks: number;
  conversions: number;
  revenue: number;
  notes: string;
  updatedAt: string;
}

export interface SavedUtmLink {
  id: string;
  label: string;
  path: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  utmContent: string;
  utmTerm: string;
  fullUrl: string;
  createdAt: string;
}

export interface AdCreative {
  id: string;
  campaignId: string;
  name: string;
  format: CreativeFormat;
  imageUrl: string;
  headline: string;
  primaryText: string;
  ctaText: string;
  destinationUrl: string;
  variant: CreativeVariant;
  status: CreativeStatus;
  updatedAt: string;
}

export interface ProjectTrackingPixels {
  metaPixelId: string;
  ga4MeasurementId: string;
  googleAdsId: string;
  tiktokPixelId: string;
}

export interface ProjectMarketingState {
  campaigns: MarketingCampaign[];
  utmLinks: SavedUtmLink[];
  creatives: AdCreative[];
  tracking: ProjectTrackingPixels;
}

export const DEFAULT_TRACKING_PIXELS: ProjectTrackingPixels = {
  metaPixelId: "",
  ga4MeasurementId: "",
  googleAdsId: "",
  tiktokPixelId: "",
};

export const AD_CHANNEL_OPTIONS: Array<{ value: AdChannel; label: string; utmSource: string; utmMedium: string }> = [
  { value: "meta_ads", label: "Meta Ads (Instagram / Facebook)", utmSource: "meta", utmMedium: "paid_social" },
  { value: "google_ads", label: "Google Ads (Search / Display)", utmSource: "google", utmMedium: "cpc" },
  { value: "tiktok_ads", label: "TikTok Ads", utmSource: "tiktok", utmMedium: "paid_social" },
  { value: "youtube_ads", label: "YouTube Ads", utmSource: "youtube", utmMedium: "paid_video" },
  { value: "x_ads", label: "X (Twitter) Ads", utmSource: "x", utmMedium: "paid_social" },
  { value: "influencer", label: "Parceria / Influencer", utmSource: "influencer", utmMedium: "referral" },
  { value: "organic", label: "Orgânico / Bio / Comunidade", utmSource: "instagram", utmMedium: "bio" },
];

export const CAMPAIGN_OBJECTIVE_OPTIONS: Array<{ value: CampaignObjective; label: string }> = [
  { value: "leads", label: "Alistamento / Leads" },
  { value: "traffic", label: "Tráfego para Landing Page" },
  { value: "awareness", label: "Alcance / Marca" },
  { value: "conversions", label: "Conversões / Vendas" },
];

export const CAMPAIGN_STATUS_OPTIONS: Array<{ value: CampaignStatus; label: string }> = [
  { value: "draft", label: "Rascunho" },
  { value: "active", label: "Ativa" },
  { value: "paused", label: "Pausada" },
  { value: "completed", label: "Encerrada" },
];

function num(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

export function sanitizeTrackingPixels(raw: unknown): ProjectTrackingPixels {
  if (!raw || typeof raw !== "object") return { ...DEFAULT_TRACKING_PIXELS };
  const obj = raw as Record<string, unknown>;
  const cleanDigits = (v: unknown) =>
    typeof v === "string" ? v.trim().replace(/[^0-9]/g, "").slice(0, 24) : "";
  const cleanGa4 = (v: unknown) =>
    typeof v === "string" ? v.trim().toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 24) : "";
  const cleanAlnum = (v: unknown) =>
    typeof v === "string" ? v.trim().replace(/[^A-Za-z0-9_-]/g, "").slice(0, 32) : "";

  return {
    metaPixelId: cleanDigits(obj.metaPixelId),
    ga4MeasurementId: cleanGa4(obj.ga4MeasurementId),
    googleAdsId: cleanGa4(obj.googleAdsId),
    tiktokPixelId: cleanAlnum(obj.tiktokPixelId),
  };
}

export function getProjectMarketingState(
  metadata?: Record<string, unknown> | null
): ProjectMarketingState {
  const raw =
    metadata && metadata.marketing && typeof metadata.marketing === "object"
      ? (metadata.marketing as Record<string, unknown>)
      : {};

  const campaigns: MarketingCampaign[] = Array.isArray(raw.campaigns)
    ? raw.campaigns
        .filter((c): c is Record<string, unknown> => Boolean(c && typeof c === "object"))
        .map((c, idx) => ({
          id: typeof c.id === "string" && c.id ? c.id : `cmp_${idx + 1}`,
          name: typeof c.name === "string" ? c.name : "Campanha",
          channel: (typeof c.channel === "string" ? c.channel : "meta_ads") as AdChannel,
          objective: (typeof c.objective === "string" ? c.objective : "leads") as CampaignObjective,
          status: (typeof c.status === "string" ? c.status : "draft") as CampaignStatus,
          budgetTotal: num(c.budgetTotal),
          budgetDaily: num(c.budgetDaily),
          spent: num(c.spent),
          startDate: typeof c.startDate === "string" ? c.startDate : "",
          endDate: typeof c.endDate === "string" ? c.endDate : "",
          landingPath: typeof c.landingPath === "string" ? c.landingPath : "/",
          utmCampaign: typeof c.utmCampaign === "string" ? c.utmCampaign : "",
          impressions: Math.round(num(c.impressions)),
          clicks: Math.round(num(c.clicks)),
          conversions: Math.round(num(c.conversions)),
          revenue: num(c.revenue),
          notes: typeof c.notes === "string" ? c.notes : "",
          updatedAt: typeof c.updatedAt === "string" ? c.updatedAt : "",
        }))
    : [];

  const utmLinks: SavedUtmLink[] = Array.isArray(raw.utmLinks)
    ? raw.utmLinks
        .filter((u): u is Record<string, unknown> => Boolean(u && typeof u === "object"))
        .map((u, idx) => ({
          id: typeof u.id === "string" && u.id ? u.id : `utm_${idx + 1}`,
          label: typeof u.label === "string" ? u.label : "Link UTM",
          path: typeof u.path === "string" ? u.path : "/",
          utmSource: typeof u.utmSource === "string" ? u.utmSource : "",
          utmMedium: typeof u.utmMedium === "string" ? u.utmMedium : "",
          utmCampaign: typeof u.utmCampaign === "string" ? u.utmCampaign : "",
          utmContent: typeof u.utmContent === "string" ? u.utmContent : "",
          utmTerm: typeof u.utmTerm === "string" ? u.utmTerm : "",
          fullUrl: typeof u.fullUrl === "string" ? u.fullUrl : "",
          createdAt: typeof u.createdAt === "string" ? u.createdAt : "",
        }))
    : [];

  const creatives: AdCreative[] = Array.isArray(raw.creatives)
    ? raw.creatives
        .filter((cr): cr is Record<string, unknown> => Boolean(cr && typeof cr === "object"))
        .map((cr, idx) => ({
          id: typeof cr.id === "string" && cr.id ? cr.id : `cr_${idx + 1}`,
          campaignId: typeof cr.campaignId === "string" ? cr.campaignId : "",
          name: typeof cr.name === "string" ? cr.name : "Criativo",
          format: (typeof cr.format === "string" ? cr.format : "feed_4_5") as CreativeFormat,
          imageUrl: typeof cr.imageUrl === "string" ? cr.imageUrl : "",
          headline: typeof cr.headline === "string" ? cr.headline : "",
          primaryText: typeof cr.primaryText === "string" ? cr.primaryText : "",
          ctaText: typeof cr.ctaText === "string" ? cr.ctaText : "SAIBA MAIS",
          destinationUrl: typeof cr.destinationUrl === "string" ? cr.destinationUrl : "",
          variant: (cr.variant === "B" || cr.variant === "C" ? cr.variant : "A") as CreativeVariant,
          status: (cr.status === "winner" || cr.status === "paused"
            ? cr.status
            : "testing") as CreativeStatus,
          updatedAt: typeof cr.updatedAt === "string" ? cr.updatedAt : "",
        }))
    : [];

  return {
    campaigns,
    utmLinks,
    creatives,
    tracking: sanitizeTrackingPixels(raw.tracking),
  };
}

export function buildUtmUrl(input: {
  baseUrl: string;
  path: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  utmContent?: string;
  utmTerm?: string;
}): string {
  const cleanBase = (input.baseUrl || "https://www.thestrategist.one").replace(/\/+$/, "");
  const cleanPath = input.path.startsWith("/") ? input.path : `/${input.path}`;
  const params = new URLSearchParams();
  if (input.utmSource.trim()) params.set("utm_source", input.utmSource.trim().toLowerCase());
  if (input.utmMedium.trim()) params.set("utm_medium", input.utmMedium.trim().toLowerCase());
  if (input.utmCampaign.trim()) params.set("utm_campaign", input.utmCampaign.trim().toLowerCase());
  if (input.utmContent?.trim()) params.set("utm_content", input.utmContent.trim().toLowerCase());
  if (input.utmTerm?.trim()) params.set("utm_term", input.utmTerm.trim().toLowerCase());
  const qs = params.toString();
  return `${cleanBase}${cleanPath}${qs ? `?${qs}` : ""}`;
}

export function computeCampaignKpis(c: MarketingCampaign) {
  const ctr = c.impressions > 0 ? (c.clicks / c.impressions) * 100 : 0;
  const cpc = c.clicks > 0 ? c.spent / c.clicks : 0;
  const cpa = c.conversions > 0 ? c.spent / c.conversions : 0;
  const convRate = c.clicks > 0 ? (c.conversions / c.clicks) * 100 : 0;
  const roas = c.spent > 0 ? c.revenue / c.spent : 0;
  return { ctr, cpc, cpa, convRate, roas };
}
