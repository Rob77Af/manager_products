import type { OutputAspectRatio } from "@/components/studio/graphic-style-workbench";
import {
  getFixedStylePrompt,
  pickDeterministicNoirVariation,
  stripBrandsForBing,
} from "@/lib/media/prompt-customizer";

export function getDimensionsForAspect(aspect: OutputAspectRatio): { w: number; h: number } {
  switch (aspect) {
    case "16:9":
      return { w: 1280, h: 720 };
    case "9:16":
      return { w: 1080, h: 1920 };
    case "4:5":
      return { w: 1080, h: 1350 };
    case "1:1":
      return { w: 1080, h: 1080 };
    default:
      return { w: 1280, h: 720 };
  }
}

export function buildGoogleImageSearchUrl(
  query: string,
  aspectRatio: OutputAspectRatio
): string {
  const orientationParam =
    aspectRatio === "16:9"
      ? "isz:l,iar:w"
      : aspectRatio === "9:16" || aspectRatio === "4:5"
        ? "isz:l,iar:t"
        : aspectRatio === "1:1"
          ? "isz:l,iar:s"
          : "isz:l";

  return `https://www.google.com/search?tbm=isch&tbs=${encodeURIComponent(
    orientationParam
  )}&q=${encodeURIComponent(query)}`;
}

export async function compressDataUrlForAspect(
  sourceDataUrl: string,
  aspect: OutputAspectRatio,
  maxBytes = 850_000
): Promise<string> {
  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("Falha ao carregar imagem."));
    img.src = sourceDataUrl;
  });

  const { w, h } = getDimensionsForAspect(aspect);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas indisponível");

  const scale = Math.max(w / img.width, h / img.height);
  const drawW = img.width * scale;
  const drawH = img.height * scale;
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, (w - drawW) / 2, (h - drawH) / 2, drawW, drawH);

  let quality = 0.84;
  let dataUrl = canvas.toDataURL("image/jpeg", quality);
  while (dataUrl.length > maxBytes && quality > 0.4) {
    quality -= 0.08;
    dataUrl = canvas.toDataURL("image/jpeg", quality);
  }
  return dataUrl;
}

const PT_STOPWORDS = new Set([
  "a", "o", "as", "os", "um", "uma", "uns", "umas",
  "de", "da", "do", "das", "dos", "em", "no", "na", "nos", "nas",
  "por", "para", "pro", "pra", "com", "sem", "sob", "sobre", "entre",
  "apos", "antes", "durante", "contra", "ate", "desde", "e", "ou",
  "mas", "que", "como", "quando", "onde", "qual", "quais", "ao", "aos",
  "se", "ja", "mais", "menos", "muito", "pouco", "novo", "nova", "novos",
  "novas", "grande", "grandes", "pode", "podem", "vai", "vao", "esta",
  "estao", "foi", "foram", "sera", "serao", "ter", "tem", "tinha",
  "f1", "formula",
]);

const PT_TO_EN_MOTORSPORT: Array<[RegExp, string]> = [
  [/\btreinos?\s+livres?\b/gi, "free practice"],
  [/\bvolta\s+rapida\b/gi, "fastest lap"],
  [/\bcaixa\s+de\s+cambio\b/gi, "gearbox"],
  [/\bbandeira\s+vermelha\b/gi, "red flag"],
  [/\bbandeira\s+amarela\b/gi, "yellow flag"],
  [/\bcarro\s+de\s+seguranca\b/gi, "safety car"],
  [/\bchefe\s+de\s+equipe\b/gi, "team principal"],
  [/\bpre[-\s]?temporada\b/gi, "pre-season testing"],
  [/\bgrande\s+premio\b/gi, "Grand Prix"],
  [/\bclassificacao\b/gi, "qualifying"],
  [/\bclassificatorio\b/gi, "qualifying"],
  [/\bcorrida\b/gi, "race"],
  [/\bpilotos?\b/gi, "driver"],
  [/\bequipes?\b/gi, "team"],
  [/\bescuderia\b/gi, "F1 team"],
  [/\bcarros?\b/gi, "race car"],
  [/\bmonoposto\b/gi, "Formula 1 car"],
  [/\bmotor(?:es)?\b/gi, "engine"],
  [/\bpneus?\b/gi, "tyres"],
  [/\bpista\b/gi, "race track"],
  [/\bcircuito\b/gi, "circuit"],
  [/\bpodio\b/gi, "podium"],
  [/\bvitoria\b/gi, "victory"],
  [/\blargada\b/gi, "race start"],
  [/\bchuva\b/gi, "rain wet track"],
  [/\bcontrato\b/gi, "contract"],
  [/\baerodinamica\b/gi, "aerodynamics"],
  [/\batualizac(?:ao|oes)\b/gi, "car upgrade"],
  [/\bregulamento\b/gi, "regulations"],
  [/\bcampeonato\b/gi, "championship"],
  [/\btemporada\b/gi, "season"],
  [/\bacidente\b/gi, "crash"],
  [/\bbatida\b/gi, "crash"],
  [/\bpenalidade\b/gi, "penalty"],
  [/\bpunicao\b/gi, "penalty"],
  [/\bcomissarios\b/gi, "FIA stewards"],
  [/\bestrategia\b/gi, "race strategy"],
  [/\bparada\b/gi, "pit stop"],
  [/\bbastidores\b/gi, "paddock"],
  [/\bgaragem\b/gi, "garage"],
  [/\bbox(?:es)?\b/gi, "pit lane"],
  [/\bcampeao\b/gi, "champion"],
  [/\blideranca\b/gi, "championship lead"],
  [/\bultrapassagem\b/gi, "overtake"],
  [/\basa\s+dianteira\b/gi, "front wing"],
  [/\basa\s+traseira\b/gi, "rear wing"],
  [/\bassoalho\b/gi, "car floor"],
  [/\bsuspensao\b/gi, "suspension"],
  [/\bfreios?\b/gi, "brakes"],
  [/\btitulo\b/gi, "championship title"],
  [/\bentrevista\b/gi, "press conference"],
  [/\bapresentacao\b/gi, "car launch"],
  [/\btestes?\b/gi, "testing"],
  [/\bsimulacao\b/gi, "simulation"],
  [/\btelemetria\b/gi, "telemetry"],
  [/\bvelocidade\b/gi, "high speed"],
  [/\bnoturno\b/gi, "night race"],
  [/\bnoite\b/gi, "night"],
  [/\bcalendario\b/gi, "race calendar"],
  [/\bnoticia\b/gi, "news"],
  [/\bdestaques?\b/gi, "highlights"],
  [/\bmercado\b/gi, "driver market"],
  [/\bdesempenho\b/gi, "performance"],
  [/\britmo\b/gi, "race pace"],
];

function stripAccents(text: string): string {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function translateMotorsportTermsToEnglish(raw: string): string {
  let normalized = stripAccents(raw);
  for (const [pattern, replacement] of PT_TO_EN_MOTORSPORT) {
    normalized = normalized.replace(pattern, ` ${replacement} `);
  }
  // Remove Portuguese stopwords & punctuation noise
  const tokens = normalized
    .replace(/[^\w\s-]/g, " ")
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 1 && !PT_STOPWORDS.has(t.toLowerCase()));

  // Deduplicate preserving order
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const token of tokens) {
    const key = token.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(token);
    }
  }
  return unique.join(" ");
}

/**
 * Builds a concise English-only search query for Wikimedia Commons / Google Images
 * from blog or social metadata so image searches always run in English.
 */
export function buildEnglishImageSearchQuery(input: {
  imageSearchQuery?: string;
  visualPrompt?: string;
  primaryKeyword?: string;
  secondaryKeywords?: string[];
  title?: string;
  isLandscape?: boolean;
}): string {
  const explicitSearch = input.imageSearchQuery?.trim();
  if (explicitSearch) {
    const cleaned = translateMotorsportTermsToEnglish(explicitSearch);
    if (cleaned) {
      return /\b(f1|formula|motorsport|grand prix)\b/i.test(cleaned)
        ? cleaned.split(/\s+/).slice(0, 7).join(" ")
        : `${cleaned.split(/\s+/).slice(0, 5).join(" ")} Formula 1`;
    }
  }

  const promptPart = input.visualPrompt
    ? translateMotorsportTermsToEnglish(
        input.visualPrompt
          .replace(/\b(vertical|horizontal|9:16|16:9|4:5|1:1|zero text|no text|cinematic|dramatic lighting|noir aesthetic|editorial|photography|shot)\b/gi, " ")
      )
    : "";

  const keywordParts = [
    input.primaryKeyword ?? "",
    ...(input.secondaryKeywords ?? []).slice(0, 2),
  ]
    .map((k) => translateMotorsportTermsToEnglish(k))
    .filter(Boolean)
    .join(" ");

  const titlePart = input.title ? translateMotorsportTermsToEnglish(input.title) : "";

  const base = (promptPart || keywordParts || titlePart || "Formula 1 race car")
    .split(/\s+/)
    .slice(0, 6)
    .join(" ");

  const withContext = /\b(f1|formula|motorsport|grand prix)\b/i.test(base)
    ? base
    : `${base} Formula 1`;

  return input.isLandscape && !/\bphoto\b/i.test(withContext)
    ? `${withContext} photo`
    : withContext;
}

/**
 * Builds an English-only image generation prompt for Blog covers and Social scenes.
 */
export function buildEnglishVisualPrompt(input: {
  visualPrompt?: string;
  primaryKeyword?: string;
  secondaryKeywords?: string[];
  title?: string;
  aspectRatio?: OutputAspectRatio;
}): string {
  const aspect: OutputAspectRatio = input.aspectRatio ?? "16:9";
  const fixedStyle = getFixedStylePrompt(aspect);

  if (input.visualPrompt?.trim()) {
    const translated = stripBrandsForBing(
      translateMotorsportTermsToEnglish(input.visualPrompt)
    );
    const subjectText = translated || "open-wheel race car on pit lane";
    const variation = pickDeterministicNoirVariation(subjectText);
    return `${fixedStyle} ${subjectText}, ${variation.camera.en}, ${variation.lighting.en}, unbranded, no logos.`;
  }

  const subject = stripBrandsForBing(
    buildEnglishImageSearchQuery({
      primaryKeyword: input.primaryKeyword,
      secondaryKeywords: input.secondaryKeywords,
      title: input.title,
    })
  ) || "open-wheel race car";
  const variation = pickDeterministicNoirVariation(subject || input.title || "f1");
  return `${fixedStyle} ${subject}, ${variation.scenario.en}, ${variation.camera.en}, ${variation.lighting.en}, unbranded, no logos.`;
}
