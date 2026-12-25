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
  "melhor", "melhores", "pior", "piores", "momento", "momentos",
  "tudo", "veja", "saiba", "entenda", "confira", "analise", "resumo",
  // English editorial filler words
  "the", "and", "for", "from", "with", "about", "into", "over", "after",
  "before", "during", "best", "worst", "moments", "moment", "top", "how",
  "why", "what", "when", "where", "who", "its", "their", "your", "our",
  "this", "that", "these", "those", "review", "report", "guide", "story",
  "stories", "look", "back", "things", "learned", "winners", "losers",
  "f1", "formula",
]);

interface TeamVisualProfile {
  name: string;
  pattern: RegExp;
  liveryEn: string;
  searchTerm: string;
}

const F1_TEAM_PROFILES: TeamVisualProfile[] = [
  { name: "Audi", pattern: /\baudi\b/i, liveryEn: "titanium silver and lava red", searchTerm: "Audi F1" },
  { name: "Ferrari", pattern: /\bferrari\b/i, liveryEn: "deep crimson red", searchTerm: "Ferrari F1" },
  { name: "Mercedes", pattern: /\bmercedes\b/i, liveryEn: "metallic silver and obsidian black", searchTerm: "Mercedes F1" },
  { name: "Red Bull", pattern: /\bred\s*bull\b/i, liveryEn: "matte midnight navy with red and yellow accents", searchTerm: "Red Bull Racing F1" },
  { name: "McLaren", pattern: /\bmclaren\b/i, liveryEn: "papaya orange and exposed carbon", searchTerm: "McLaren F1" },
  { name: "Aston Martin", pattern: /\baston\s*martin\b/i, liveryEn: "British racing green with lime accents", searchTerm: "Aston Martin F1" },
  { name: "Alpine", pattern: /\balpine\b/i, liveryEn: "metallic blue and carbon", searchTerm: "Alpine F1" },
  { name: "Williams", pattern: /\bwilliams\b/i, liveryEn: "royal racing blue", searchTerm: "Williams F1" },
  { name: "Haas", pattern: /\bhaas\b/i, liveryEn: "crisp white, black and red", searchTerm: "Haas F1" },
  { name: "Cadillac", pattern: /\bcadillac\b/i, liveryEn: "stealth black and warm gold", searchTerm: "Cadillac F1" },
  { name: "Racing Bulls", pattern: /\b(racing\s*bulls|vcarb|rb\s*f1)\b/i, liveryEn: "crisp white and dark navy", searchTerm: "Racing Bulls F1" },
  { name: "Sauber", pattern: /\bsauber\b/i, liveryEn: "matte black and vivid green", searchTerm: "Sauber F1" },
];

const F1_DRIVERS: Array<{ name: string; pattern: RegExp }> = [
  { name: "Max Verstappen", pattern: /\bverstappen\b/i },
  { name: "Lewis Hamilton", pattern: /\bhamilton\b/i },
  { name: "Charles Leclerc", pattern: /\bleclerc\b/i },
  { name: "Lando Norris", pattern: /\bnorris\b/i },
  { name: "Oscar Piastri", pattern: /\bpiastri\b/i },
  { name: "George Russell", pattern: /\brussell\b/i },
  { name: "Kimi Antonelli", pattern: /\bantonelli\b/i },
  { name: "Fernando Alonso", pattern: /\balonso\b/i },
  { name: "Lance Stroll", pattern: /\bstroll\b/i },
  { name: "Carlos Sainz", pattern: /\bsainz\b/i },
  { name: "Alex Albon", pattern: /\balbon\b/i },
  { name: "Pierre Gasly", pattern: /\bgasly\b/i },
  { name: "Nico Hulkenberg", pattern: /\bh[uü]lkenberg\b/i },
  { name: "Gabriel Bortoleto", pattern: /\bbortoleto\b/i },
  { name: "Oliver Bearman", pattern: /\bbearman\b/i },
  { name: "Esteban Ocon", pattern: /\bocon\b/i },
  { name: "Yuki Tsunoda", pattern: /\btsunoda\b/i },
  { name: "Liam Lawson", pattern: /\blawson\b/i },
  { name: "Isack Hadjar", pattern: /\bhadjar\b/i },
  { name: "Franco Colapinto", pattern: /\bcolapinto\b/i },
  { name: "Arvid Lindblad", pattern: /\blindblad\b/i },
];

const F1_CIRCUITS: Array<{ name: string; pattern: RegExp; sceneEn: string }> = [
  { name: "Melbourne", pattern: /\b(melbourne|albert\s*park|australia|australian)\b/i, sceneEn: "Albert Park lakeside circuit" },
  { name: "Bahrain", pattern: /\b(bahrain|sakhir|bahrein)\b/i, sceneEn: "Sakhir desert circuit under night floodlights" },
  { name: "Jeddah", pattern: /\b(jeddah|saudi|arabia)\b/i, sceneEn: "high-speed Jeddah night street circuit" },
  { name: "Suzuka", pattern: /\b(suzuka|japan|japao)\b/i, sceneEn: "Suzuka circuit sweeping esses" },
  { name: "Shanghai", pattern: /\b(shanghai|china|chinese)\b/i, sceneEn: "Shanghai International Circuit" },
  { name: "Miami", pattern: /\b(miami)\b/i, sceneEn: "Miami street circuit" },
  { name: "Imola", pattern: /\b(imola|emilia)\b/i, sceneEn: "historic Imola circuit" },
  { name: "Monaco", pattern: /\b(monaco|monte\s*carlo)\b/i, sceneEn: "tight Monaco harbor street circuit" },
  { name: "Barcelona", pattern: /\b(barcelona|spain|espanha|catalunya)\b/i, sceneEn: "Circuit de Barcelona-Catalunya" },
  { name: "Montreal", pattern: /\b(montreal|canada|canadian)\b/i, sceneEn: "Circuit Gilles Villeneuve in Montreal" },
  { name: "Spielberg", pattern: /\b(austria|spielberg|red\s*bull\s*ring)\b/i, sceneEn: "alpine Spielberg circuit" },
  { name: "Silverstone", pattern: /\b(silverstone|british|britain)\b/i, sceneEn: "fast Silverstone circuit under overcast skies" },
  { name: "Spa", pattern: /\b(spa|francorchamps|belgium|belgica)\b/i, sceneEn: "misty Spa-Francorchamps forest circuit" },
  { name: "Monza", pattern: /\b(monza|italy|italia)\b/i, sceneEn: "high-speed Monza temple of speed" },
  { name: "Baku", pattern: /\b(baku|azerbaijan)\b/i, sceneEn: "narrow Baku city street circuit" },
  { name: "Singapore", pattern: /\b(singapore|cingapura|marina\s*bay)\b/i, sceneEn: "Marina Bay night street circuit" },
  { name: "Austin", pattern: /\b(austin|cota|texas)\b/i, sceneEn: "Circuit of the Americas in Austin" },
  { name: "Interlagos", pattern: /\b(interlagos|brazil|brasil|sao\s*paulo)\b/i, sceneEn: "dramatic Interlagos circuit in Sao Paulo" },
  { name: "Las Vegas", pattern: /\b(las\s*vegas|vegas)\b/i, sceneEn: "floodlit Las Vegas night street circuit" },
  { name: "Qatar", pattern: /\b(qatar|catar|lusail)\b/i, sceneEn: "Lusail night desert circuit" },
  { name: "Abu Dhabi", pattern: /\b(abu\s*dhabi|yas\s*marina)\b/i, sceneEn: "Yas Marina twilight circuit" },
];

const STORY_MOODS: Array<{ label: string; pattern: RegExp; visualEn: string }> = [
  {
    label: "Retrospectiva / Altos e Baixos",
    pattern: /\b(best\s+and\s+worst|highs\s+and\s+lows|retrospectiva|balanco|season\s+review|moments)\b/i,
    visualEn: "dramatic contrast of season triumph and pit-wall tension, race car emerging from deep garage shadows into bright floodlights",
  },
  {
    label: "Chuva / Pista Molhada",
    pattern: /\b(rain|wet|chuva|storm|intermediarios|molhada)\b/i,
    visualEn: "heavy rain spray trailing off slick tyres on glistening dark asphalt under floodlights",
  },
  {
    label: "Acidente / Abandono",
    pattern: /\b(crash|accident|dnf|retirement|batida|acidente|abandon|failure|breakdown)\b/i,
    visualEn: "tense post-incident pit garage moment with mechanics inspecting carbon bodywork under stark overhead lights",
  },
  {
    label: "Pódio / Vitória",
    pattern: /\b(podium|victory|win|winner|champion|podio|vitoria|campeao|triumph)\b/i,
    visualEn: "triumphant parc ferme atmosphere under night floodlights, glowing brake discs and celebratory sparks",
  },
  {
    label: "Técnica / Atualização",
    pattern: /\b(upgrade|aerodynamic|floor|engine|power\s*unit|chassis|technical|motor|assoalho|atualizac|regulamento|2026)\b/i,
    visualEn: "tight editorial shot of exposed carbon fiber aerodynamics and suspension components inside a dim pit box",
  },
  {
    label: "Estratégia / Pit Stop",
    pattern: /\b(strategy|pit\s*stop|undercut|overcut|tyre|tire|estrategia|parada|pneus)\b/i,
    visualEn: "high-tension pit lane stop with glowing timing screens and blurred mechanics in motion",
  },
  {
    label: "Lançamento / Pintura",
    pattern: /\b(launch|livery|reveal|unveil|apresentacao|pintura)\b/i,
    visualEn: "dramatic dark studio car reveal with rim lighting sculpting sharp aerodynamic curves",
  },
];

export interface EditorialImageContext {
  teams: TeamVisualProfile[];
  drivers: string[];
  circuits: Array<{ name: string; sceneEn: string }>;
  year: string | null;
  mood: { label: string; visualEn: string } | null;
  searchQuery: string;
  searchSuggestions: string[];
  contextSummary: string;
}

export function extractEditorialImageContext(input: {
  imageSearchQuery?: string;
  visualPrompt?: string;
  primaryKeyword?: string;
  secondaryKeywords?: string[];
  title?: string;
  deck?: string | null;
  contentMd?: string | null;
  category?: string | null;
  isLandscape?: boolean;
}): EditorialImageContext {
  const fullText = [
    input.title ?? "",
    input.deck ?? "",
    input.primaryKeyword ?? "",
    ...(input.secondaryKeywords ?? []),
    input.category ?? "",
    (input.contentMd ?? "").slice(0, 1500),
  ]
    .filter(Boolean)
    .join(" ");

  const teams = F1_TEAM_PROFILES.filter((t) => t.pattern.test(fullText));
  const drivers = F1_DRIVERS.filter((d) => d.pattern.test(fullText)).map((d) => d.name);
  const circuits = F1_CIRCUITS.filter((c) => c.pattern.test(fullText)).map((c) => ({
    name: c.name,
    sceneEn: c.sceneEn,
  }));
  const yearMatch = fullText.match(/\b(202[4-9]|2030)\b/);
  const year = yearMatch ? yearMatch[1] : null;
  const mood = STORY_MOODS.find((m) => m.pattern.test(fullText)) ?? null;

  const suggestions: string[] = [];
  const pushSuggestion = (q: string) => {
    const clean = q.replace(/\s+/g, " ").trim();
    if (clean && !suggestions.some((s) => s.toLowerCase() === clean.toLowerCase())) {
      suggestions.push(clean);
    }
  };

  const primaryTeam = teams[0];
  const primaryDriver = drivers[0];
  const primaryCircuit = circuits[0];

  if (primaryTeam && primaryDriver) {
    pushSuggestion(`${primaryDriver} ${primaryTeam.searchTerm}`);
  }
  if (primaryTeam) {
    pushSuggestion(`${primaryTeam.searchTerm}${year ? ` ${year}` : ""} Formula 1`);
  }
  if (primaryDriver) {
    pushSuggestion(`${primaryDriver} Formula 1`);
  }
  if (primaryCircuit) {
    pushSuggestion(
      `${primaryTeam ? `${primaryTeam.name} ` : ""}${primaryCircuit.name} Grand Prix Formula 1`
    );
  }
  if (teams[1]) {
    pushSuggestion(`${teams[1].searchTerm} Formula 1`);
  }
  if (drivers[1]) {
    pushSuggestion(`${drivers[1]} Formula 1`);
  }

  // Fallback smart query from cleaned title/keywords
  const explicitSearch = input.imageSearchQuery?.trim();
  let primaryQuery = "";
  if (explicitSearch) {
    const cleaned = translateMotorsportTermsToEnglish(explicitSearch);
    if (cleaned) {
      primaryQuery = /\b(f1|formula|motorsport|grand prix)\b/i.test(cleaned)
        ? cleaned.split(/\s+/).slice(0, 7).join(" ")
        : `${cleaned.split(/\s+/).slice(0, 5).join(" ")} Formula 1`;
    }
  }

  if (!primaryQuery && suggestions.length > 0) {
    primaryQuery = suggestions[0];
  }

  if (!primaryQuery) {
    const promptPart = input.visualPrompt
      ? translateMotorsportTermsToEnglish(
          input.visualPrompt.replace(
            /\b(vertical|horizontal|9:16|16:9|4:5|1:1|zero text|no text|cinematic|dramatic lighting|noir aesthetic|editorial|photography|shot)\b/gi,
            " "
          )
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
    primaryQuery = /\b(f1|formula|motorsport|grand prix)\b/i.test(base)
      ? base
      : `${base} Formula 1`;
  }

  pushSuggestion(primaryQuery);
  if (primaryTeam) {
    pushSuggestion(`${primaryTeam.name} motorsport pit garage`);
  }

  const summaryParts: string[] = [];
  if (teams.length > 0) summaryParts.push(teams.slice(0, 2).map((t) => t.name).join(" & "));
  if (drivers.length > 0) summaryParts.push(drivers.slice(0, 2).join(", "));
  if (circuits.length > 0) summaryParts.push(circuits[0].name);
  if (year) summaryParts.push(year);
  if (mood) summaryParts.push(mood.label);

  return {
    teams,
    drivers,
    circuits,
    year,
    mood,
    searchQuery: primaryQuery,
    searchSuggestions: suggestions.slice(0, 4),
    contextSummary: summaryParts.join(" · "),
  };
}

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
  deck?: string | null;
  contentMd?: string | null;
  category?: string | null;
  isLandscape?: boolean;
}): string {
  const ctx = extractEditorialImageContext(input);
  return ctx.searchQuery;
}

/**
 * Builds an English-only image generation prompt for Blog covers and Social scenes,
 * enriched with real editorial context (team livery colors, circuit, story mood).
 */
export function buildEnglishVisualPrompt(input: {
  visualPrompt?: string;
  primaryKeyword?: string;
  secondaryKeywords?: string[];
  title?: string;
  deck?: string | null;
  contentMd?: string | null;
  category?: string | null;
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

  const ctx = extractEditorialImageContext(input);
  const parts: string[] = [];

  if (ctx.teams[0]) {
    parts.push(`an unbranded ${ctx.teams[0].liveryEn} open-wheel Formula 1 race car`);
  } else {
    const fallbackSubject = stripBrandsForBing(ctx.searchQuery) || "open-wheel Formula 1 race car";
    parts.push(fallbackSubject);
  }

  if (ctx.circuits[0]) {
    parts.push(`at ${ctx.circuits[0].sceneEn}`);
  }
  if (ctx.mood) {
    parts.push(ctx.mood.visualEn);
  }

  const variation = pickDeterministicNoirVariation(
    `${input.title ?? ""}|${ctx.searchQuery}`
  );
  if (!ctx.circuits[0]) {
    parts.push(variation.scenario.en);
  }
  parts.push(variation.camera.en);
  parts.push(variation.lighting.en);

  return `${fixedStyle} ${parts.join(", ")}, unbranded, no logos.`;
}
