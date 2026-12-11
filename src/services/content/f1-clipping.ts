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
}

export const F1_CLIPPING_SOURCES: FeedSource[] = [
  // Site oficial da Formula 1 (prioridade máxima)
  {
    name: "Formula1.com (Oficial)",
    url: "https://www.formula1.com/en/latest/all.xml",
    tier: "official_f1",
  },
  // Portais especializados
  {
    name: "Motorsport.com",
    url: "https://www.motorsport.com/rss/f1/news/",
    tier: "specialist_portal",
  },
  {
    name: "Autosport",
    url: "https://www.autosport.com/rss/f1/news/",
    tier: "specialist_portal",
  },
  {
    name: "BBC Sport F1",
    url: "https://feeds.bbci.co.uk/sport/formula1/rss.xml",
    tier: "specialist_portal",
  },
  {
    name: "Sky Sports F1",
    url: "https://www.skysports.com/rss/12433",
    tier: "specialist_portal",
  },
  {
    name: "The Race",
    url: "https://www.the-race.com/feed/",
    tier: "specialist_portal",
  },
  // Canais oficiais das equipes (YouTube RSS oficial)
  {
    name: "Scuderia Ferrari (Oficial)",
    url: "https://www.youtube.com/feeds/videos.xml?channel_id=UCd8iY-kEHtaB8qt8MH--zGw",
    tier: "team_official",
  },
  {
    name: "Oracle Red Bull Racing (Oficial)",
    url: "https://www.youtube.com/feeds/videos.xml?channel_id=UCQIyqMWCdx1GBvbw_EZ6TuQ",
    tier: "team_official",
  },
  {
    name: "Mercedes-AMG F1 (Oficial)",
    url: "https://www.youtube.com/feeds/videos.xml?channel_id=UC7U9833vC4pL77s12iG7o8w",
    tier: "team_official",
  },
  {
    name: "McLaren Racing (Oficial)",
    url: "https://www.youtube.com/feeds/videos.xml?channel_id=UC8dxOgno7u5b42a_s-P41-A",
    tier: "team_official",
  },
];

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
    const key = item.title.toLowerCase().slice(0, 60);
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(item);
    }
  }

  return {
    items: unique.slice(0, limit),
    sourcesChecked: F1_CLIPPING_SOURCES.length,
    sourcesSucceeded,
  };
}
