import { NextRequest, NextResponse } from "next/server";

export interface WikimediaImageResult {
  title: string;
  thumbUrl: string;
  fullUrl: string;
  width: number;
  height: number;
  license: string;
}

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q")?.trim();
  const aspect = request.nextUrl.searchParams.get("aspect")?.trim() || "original";

  if (!q) {
    return NextResponse.json({ results: [] });
  }

  try {
    const apiUrl = new URL("https://commons.wikimedia.org/w/api.php");
    apiUrl.searchParams.set("action", "query");
    apiUrl.searchParams.set("format", "json");
    apiUrl.searchParams.set("generator", "search");
    apiUrl.searchParams.set("gsrsearch", `filetype:bitmap ${q}`);
    apiUrl.searchParams.set("gsrnamespace", "6");
    apiUrl.searchParams.set("gsrlimit", "20");
    apiUrl.searchParams.set("prop", "imageinfo");
    apiUrl.searchParams.set("iiprop", "url|size|mime|extmetadata");
    apiUrl.searchParams.set("iiurlwidth", "640");
    apiUrl.searchParams.set("origin", "*");

    const res = await fetch(apiUrl.toString(), {
      headers: {
        "User-Agent": "ManagerProductsStudio/1.0 (https://manager-products-five.vercel.app)",
      },
      cache: "no-store",
    });

    if (!res.ok) {
      return NextResponse.json({ results: [], error: `Wikimedia HTTP ${res.status}` }, { status: 502 });
    }

    const data = (await res.json()) as {
      query?: {
        pages?: Record<
          string,
          {
            title?: string;
            imageinfo?: Array<{
              url?: string;
              thumburl?: string;
              width?: number;
              height?: number;
              mime?: string;
              extmetadata?: { LicenseShortName?: { value?: string } };
            }>;
          }
        >;
      };
    };

    const pages = Object.values(data.query?.pages ?? {});
    const all: WikimediaImageResult[] = [];

    for (const page of pages) {
      const info = page.imageinfo?.[0];
      if (!info?.url || !info.mime?.startsWith("image/")) continue;
      if (info.mime === "image/svg+xml" || info.mime === "image/gif") continue;
      const w = info.width ?? 0;
      const h = info.height ?? 0;
      if (w < 500 || h < 400) continue;

      all.push({
        title: (page.title ?? "").replace(/^File:/i, "").replace(/\.[^.]+$/, ""),
        thumbUrl: info.thumburl || info.url,
        fullUrl: info.url,
        width: w,
        height: h,
        license: info.extmetadata?.LicenseShortName?.value || "CC",
      });
    }

    // Prioriza orientação compatível com o formato pedido (sem descartar tudo se houver poucas)
    const matchesOrientation = (img: WikimediaImageResult) => {
      if (aspect === "16:9") return img.width > img.height;
      if (aspect === "9:16" || aspect === "4:5") return img.height >= img.width * 0.85;
      return true;
    };

    const sorted = [
      ...all.filter(matchesOrientation),
      ...all.filter((img) => !matchesOrientation(img)),
    ].slice(0, 12);

    return NextResponse.json({ results: sorted });
  } catch (err) {
    return NextResponse.json(
      { results: [], error: err instanceof Error ? err.message : "Erro ao buscar na Wikimedia." },
      { status: 500 }
    );
  }
}
