import f1SourcesConfig from "../../../config/f1-sources.json";

export interface ClippingItem {
  title: string;
  link: string;
  summary: string;
  publishedAt: string;
  sourceName: string;
  sourceTier: "official_f1" | "team_official" | "specialist_portal";
  imageUrl?: string;
}

interface FeedSource {
  name: string;
  url: string;
  tier: ClippingItem["sourceTier"];
  enabled?: boolean;
}

export const F1_CLIPPING_SOURCES: FeedSource[] = (
  f1SourcesConfig.sources as FeedSource[]
).filter((source) => source.enabled !== false);

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractTag(block: string, tag: string): string {
  const regex = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i");
  const match = block.match(regex);
  return match ? decodeHtmlEntities(match[1]) : "";
}

function extractAttr(block: string, tag: string, attr: string): string {
  const regex = new RegExp(`<${tag}[^>]*\\b${attr}=["']([^"']+)["'][^>]*>`, "i");
  const match = block.match(regex);
  return match ? match[1].trim() : "";
}

function parseRssOrAtom(xml: string, source: FeedSource): ClippingItem[] {
  const items: ClippingItem[] = [];

  // RSS 2.0 <item>
  const rssMatches = xml.match(/<item\b[\s\S]*?<\/item>/gi) ?? [];
  for (const block of rssMatches.slice(0, 8)) {
    const title = extractTag(block, "title");
    const link = extractTag(block, "link");
    if (!title || !link) continue;

    const summary = (
      extractTag(block, "description") || extractTag(block, "content:encoded")
    ).slice(0, 360);
    const pubDate = extractTag(block, "pubDate") || new Date().toISOString();
    const imageUrl =
      extractAttr(block, "media:content", "url") ||
      extractAttr(block, "media:thumbnail", "url") ||
      extractAttr(block, "enclosure", "url") ||
      undefined;

    items.push({
      title,
      link,
      summary,
      publishedAt: Number.isNaN(Date.parse(pubDate))
        ? new Date().toISOString()
        : new Date(pubDate).toISOString(),
      sourceName: source.name,
      sourceTier: source.tier,
      imageUrl,
    });
  }

  if (items.length > 0) return items;

  // Atom <entry> (usado por YouTube / feeds Atom)
  const atomMatches = xml.match(/<entry\b[\s\S]*?<\/entry>/gi) ?? [];
  for (const block of atomMatches.slice(0, 5)) {
    const title = extractTag(block, "title");
    const link = extractAttr(block, "link", "href") || extractTag(block, "link");
    if (!title || !link) continue;

    const summary = (
      extractTag(block, "media:description") ||
      extractTag(block, "summary") ||
      extractTag(block, "content")
    ).slice(0, 360);
    const pubDate =
      extractTag(block, "published") ||
      extractTag(block, "updated") ||
      new Date().toISOString();
    const imageUrl = extractAttr(block, "media:thumbnail", "url") || undefined;

    items.push({
      title,
      link,
      summary,
      publishedAt: Number.isNaN(Date.parse(pubDate))
        ? new Date().toISOString()
        : new Date(pubDate).toISOString(),
      sourceName: source.name,
      sourceTier: source.tier,
      imageUrl,
    });
  }

  return items;
}

export async function collectF1Clipping(limit = 20): Promise<{
  items: ClippingItem[];
  sourcesChecked: number;
  sourcesSucceeded: number;
}> {
  const results = await Promise.allSettled(
    F1_CLIPPING_SOURCES.map(async (source) => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      try {
        const res = await fetch(source.url, {
          signal: controller.signal,
          headers: {
            "User-Agent": "ManagerProductsBot/1.0 (+https://manager-products-five.vercel.app)",
            Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml",
          },
          cache: "no-store",
        });
        if (!res.ok) return [];
        const xml = await res.text();
        return parseRssOrAtom(xml, source);
      } finally {
        clearTimeout(timeout);
      }
    })
  );

  const allItems: ClippingItem[] = [];
  let sourcesSucceeded = 0;

  for (const r of results) {
    if (r.status === "fulfilled" && r.value.length > 0) {
      sourcesSucceeded += 1;
      allItems.push(...r.value);
    }
  }

  // Prioriza site oficial da F1 e itens mais recentes
  const tierWeight: Record<ClippingItem["sourceTier"], number> = {
    official_f1: 3,
    team_official: 2,
    specialist_portal: 1,
  };

  allItems.sort((a, b) => {
    const timeDiff = Date.parse(b.publishedAt) - Date.parse(a.publishedAt);
    if (Math.abs(timeDiff) > 6 * 3600 * 1000) return timeDiff;
    return tierWeight[b.sourceTier] - tierWeight[a.sourceTier];
  });

  const seen = new Set<string>();
  const unique: ClippingItem[] = [];
  for (const item of allItems) {
    const key = normalizeClippingLink(item.link);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    unique.push(item);
  }

  return {
    items: unique.slice(0, limit),
    sourcesChecked: F1_CLIPPING_SOURCES.length,
    sourcesSucceeded,
  };
}

/** Normalizes article URLs so deduplication keys strictly on link_original rather than title similarity. */
export function normalizeClippingLink(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    parsed.hash = "";
    const dropParams = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "fbclid", "gclid", "mc_cid", "mc_eid"];
    for (const p of dropParams) {
      parsed.searchParams.delete(p);
    }
    parsed.hostname = parsed.hostname.toLowerCase();
    const pathname = parsed.pathname.replace(/\/+$/, "") || "/";
    const query = parsed.searchParams.toString();
    return `${parsed.protocol}//${parsed.hostname}${pathname}${query ? `?${query}` : ""}`;
  } catch {
    return trimmed.replace(/\/+$/, "");
  }
}

export interface PrioritizedClippingItem extends ClippingItem {
  normalizedLink: string;
  priority: 1 | 2 | 3;
  impacto: string;
}

const P1_PATTERN =
  /\b(penalt|grid|drop|steward|disqualif|dsq|reprimand|engine|power unit|gearbox|pu |swap|replace|lin[e-]?up|punic|punição|punicao|troca de piloto|motor|câmbio|cambio|abandono|dnf|dns|crash)\b/i;
const P2_PATTERN =
  /\b(interview|entrevista|says|admits|warns|reveals|claims|expects|believes|verstappen|hamilton|leclerc|norris|piastri|russell|sainz|alonso|antonelli|top 10|podium|title)\b/i;
const P3_PATTERN =
  /\b(upgrade|update|floor|aero|wing|diffuser|suspension|setup|tyre|tire|pneu|weather|rain|chuva|clima|wind|telemetry|telemetria|analysis|análise|analise|technical|técnic|tecnic)\b/i;

export function classifyClippingImpact(item: ClippingItem): {
  priority: 1 | 2 | 3;
  impacto: string;
} {
  const haystack = `${item.title} ${item.summary}`;
  if (P1_PATTERN.test(haystack)) {
    return { priority: 1, impacto: "ALTO" };
  }
  if (P2_PATTERN.test(haystack)) {
    return { priority: 2, impacto: "MEDIO" };
  }
  if (P3_PATTERN.test(haystack)) {
    return { priority: 3, impacto: "TECNICO" };
  }
  return { priority: 3, impacto: "TECNICO" };
}

/**
 * Selects up to `max` (default 5) unique-link items ranked by F1 fantasy impact:
 * 1. Penalty / grid / driver swap / engine issue
 * 2. Interview impacting Top 10
 * 3. Technical analysis / weather
 */
export function selectPriorityClippingItems(
  items: ClippingItem[],
  max = 5
): PrioritizedClippingItem[] {
  const tierWeight: Record<ClippingItem["sourceTier"], number> = {
    official_f1: 3,
    team_official: 2,
    specialist_portal: 1,
  };

  const seenLinks = new Set<string>();
  const candidates: PrioritizedClippingItem[] = [];

  for (const item of items) {
    const normalizedLink = normalizeClippingLink(item.link);
    if (!normalizedLink || seenLinks.has(normalizedLink)) continue;
    seenLinks.add(normalizedLink);
    const { priority, impacto } = classifyClippingImpact(item);
    candidates.push({
      ...item,
      normalizedLink,
      priority,
      impacto,
    });
  }

  candidates.sort((a, b) => {
    if (a.priority !== b.priority) return a.priority - b.priority;
    const timeDiff = Date.parse(b.publishedAt) - Date.parse(a.publishedAt);
    if (!Number.isNaN(timeDiff) && timeDiff !== 0) return timeDiff;
    return tierWeight[b.sourceTier] - tierWeight[a.sourceTier];
  });

  return candidates.slice(0, max);
}
