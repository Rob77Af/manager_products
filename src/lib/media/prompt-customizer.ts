import type { OutputAspectRatio } from "@/components/studio/graphic-style-workbench";

export const BING_PROMPT_SOFT_LIMIT = 480;

export type PromptSubjectMode =
  | "item_context"
  | "noir_recolor"
  | "noir_atmosphere"
  | "f1_car_box"
  | "custom";
export type PromptLanguage = "en" | "pt";

export interface PromptOption {
  id: string;
  label: string;
  en: string;
  pt: string;
}

export interface PromptColorPreset {
  id: string;
  label: string;
  en: string;
  pt: string;
}

export const PRIMARY_COLOR_PRESETS: PromptColorPreset[] = [
  { id: "matte-black", label: "Preto fosco", en: "matte black", pt: "preto fosco" },
  { id: "crimson-red", label: "Vermelho", en: "crimson red", pt: "vermelho escuro" },
  { id: "silver", label: "Prata", en: "metallic silver", pt: "prata metálico" },
  { id: "midnight-blue", label: "Azul escuro", en: "midnight navy blue", pt: "azul escuro" },
  { id: "racing-green", label: "Verde inglês", en: "British racing green", pt: "verde britânico" },
  { id: "papaya", label: "Laranja", en: "papaya orange", pt: "laranja vibrante" },
  { id: "pearl-white", label: "Branco", en: "pearl white", pt: "branco pérola" },
];

export const SECONDARY_COLOR_PRESETS: PromptColorPreset[] = [
  { id: "gold", label: "Dourado TS1", en: "warm gold", pt: "dourado" },
  { id: "red", label: "Vermelho", en: "racing red", pt: "vermelho" },
  { id: "teal", label: "Verde-água", en: "vivid teal", pt: "verde-água" },
  { id: "yellow", label: "Amarelo", en: "bright yellow", pt: "amarelo" },
  { id: "white", label: "Branco", en: "crisp white", pt: "branco" },
  { id: "carbon", label: "Carbono exposto", en: "exposed carbon fiber", pt: "carbono exposto" },
];

export const NOIR_ATMOSPHERE_PRESETS: PromptOption[] = [
  {
    id: "pitlane-engineer",
    label: "Pit lane noturna + engenheiro",
    en: "A dim-lit pit lane at night, empty asphalt, wet tarmac reflecting floodlights, raindrops on the lens. A blurred figure of a race engineer with a headset, out of focus in the background. Deep shadows, cinematic contrast, moody atmosphere of a season that just ended",
    pt: "Um pit lane pouco iluminado à noite, asfalto vazio e molhado refletindo holofotes, gotas de chuva na lente. A silhueta desfocada de um engenheiro de corrida com fone de ouvido ao fundo. Sombras profundas, contraste cinematográfico e atmosfera de fim de temporada",
  },
  {
    id: "empty-war-room",
    label: "Sala de telemetria vazia",
    en: "An empty dark motorsport strategy room after midnight, glowing amber timing monitors reflecting on a black desk, headphones resting beside folded track maps, silent tension",
    pt: "Uma sala de estratégia escura e vazia após a meia-noite, monitores de cronometragem âmbar refletindo sobre a mesa preta, fones de ouvido ao lado de mapas do traçado, tensão silenciosa",
  },
  {
    id: "post-race-garage",
    label: "Garagem pós-corrida sob chuva",
    en: "A quiet open-wheel racing garage after the checkered flag, rolled tool chests, wet concrete floor near the open shutter door, distant rain outside, dramatic chiaroscuro",
    pt: "Uma garagem silenciosa de monopostos após a bandeirada, caixas de ferramentas recolhidas, piso de concreto molhado junto ao portão aberto, chuva distante lá fora, claro-escuro dramático",
  },
  {
    id: "blurred-mechanics",
    label: "Sombras de mecânicos no paddock",
    en: "Out-of-focus silhouettes of racing mechanics wheeling stacked slick tyres across a misty floodlit paddock at night, wet reflections, documentary candid framing",
    pt: "Silhuetas desfocadas de mecânicos empurrando pilhas de pneus slick por um paddock enevoado sob holofotes noturnos, reflexos molhados, enquadramento documental espontâneo",
  },
  {
    id: "night-tarmac-curve",
    label: "Curva noturna em asfalto molhado",
    en: "An empty sweeping circuit corner under night floodlights after rain, glistening black tarmac, painted kerbs in deep shadow, mist rising from the barriers",
    pt: "Uma curva aberta e vazia de circuito sob holofotes noturnos após a chuva, asfalto preto reluzente, zebras na sombra profunda, névoa subindo das barreiras",
  },
];

export const PROMPT_SCENARIOS: PromptOption[] = [
  {
    id: "pit-lane",
    label: "Pit lane movimentada",
    en: "busy active pit lane with mechanics and equipment in motion",
    pt: "pit lane movimentada com mecânicos e equipamentos em ação",
  },
  {
    id: "empty-garage",
    label: "Garagem vazia",
    en: "empty silent open-wheel racing garage after hours",
    pt: "garagem vazia e silenciosa após o expediente",
  },
  {
    id: "access-tunnel",
    label: "Túnel de acesso",
    en: "concrete paddock access tunnel with deep perspective",
    pt: "túnel de acesso de concreto do paddock em perspectiva profunda",
  },
  {
    id: "night-helipad",
    label: "Heliponto noturno",
    en: "nighttime circuit helipad overlooking floodlit grandstands",
    pt: "heliponto noturno do circuito com arquibancadas iluminadas ao fundo",
  },
  {
    id: "wet-apron",
    label: "Pátio molhado",
    en: "rain-slicked paddock apron reflecting dark skies",
    pt: "pátio molhado do paddock refletindo o céu noturno",
  },
  {
    id: "car-lift",
    label: "Elevador de carros",
    en: "industrial paddock car lift platform suspended in shadows",
    pt: "elevador industrial de carros do paddock suspenso nas sombras",
  },
];

export const PROMPT_CAMERAS: PromptOption[] = [
  {
    id: "low-angle",
    label: "Contra-plongée baixo",
    en: "extreme low-angle upward shot from asphalt level",
    pt: "contra-plongée baixo rente ao asfalto",
  },
  {
    id: "wide-24mm",
    label: "Grandangular 24mm",
    en: "wide-angle 24mm editorial lens capturing the full environment",
    pt: "lente grandangular 24mm capturando todo o ambiente",
  },
  {
    id: "wheel-closeup",
    label: "Close na roda",
    en: "tight macro close-up on the front wheel, carbon brake duct and slick tyre",
    pt: "close fechado na roda dianteira, duto de freio em carbono e pneu slick",
  },
  {
    id: "garage-glass",
    label: "Através do vidro do box",
    en: "framed through tinted pit garage glass with subtle reflections",
    pt: "enquadrado através do vidro fumê do box com reflexos sutis",
  },
  {
    id: "silhouette",
    label: "Alto-contraste em silhueta",
    en: "high-contrast backlit silhouette framing with deep blacks",
    pt: "enquadramento em silhueta de alto contraste com pretos profundos",
  },
];

export const PROMPT_LIGHTINGS: PromptOption[] = [
  {
    id: "cold-fluorescent",
    label: "Fluorescente fria do box",
    en: "cold overhead garage fluorescent tubes casting sharp highlights",
    pt: "luz fluorescente fria do teto do box criando reflexos precisos",
  },
  {
    id: "single-beam",
    label: "Farol único na escuridão",
    en: "single stark beam of light slicing through pitch darkness",
    pt: "farol único cortando a escuridão absoluta",
  },
  {
    id: "sodium-orange",
    label: "Luz de sódio laranja",
    en: "warm orange sodium-vapor paddock streetlamps in mist",
    pt: "luz de sódio laranja das luminárias do paddock na névoa",
  },
  {
    id: "gold-signage",
    label: "Reflexo de letreiro dourado",
    en: "warm golden signage reflections glinting off carbon bodywork",
    pt: "reflexo de letreiro dourado brilhando na carenagem de carbono",
  },
  {
    id: "rain-asphalt",
    label: "Chuva e água no asfalto",
    en: "heavy night rain with specular light streaks on wet asphalt",
    pt: "chuva noturna intensa com faixas de luz refletidas na água no asfalto",
  },
];

const BRAND_REPLACEMENTS: Array<[RegExp, string]> = [
  [/\bscuderia\s+ferrari\b/gi, "red factory racing team"],
  [/\baston\s+martin\b/gi, "green factory racing team"],
  [/\bred\s+bull\s+racing\b/gi, "dark blue racing team"],
  [/\bred\s+bull\b/gi, "factory racing team"],
  [/\bracing\s+bulls\b/gi, "junior racing team"],
  [/\bmercedes[-\s]?amg\b/gi, "silver factory racing team"],
  [
    /\b(ferrari|scuderia|maranello|mercedes|amg|petronas|mclaren|alpine|williams|haas|audi|cadillac|sauber|kick|stake|renault|honda|ford)\b/gi,
    "open-wheel racing team",
  ],
  [
    /\b(pirelli|aramco|oracle|bwt|rolex|heineken|dhl|lenovo|hp|shell|castrol|vodafone|santander|monster|martini|gulf)\b/gi,
    "",
  ],
  [/\bfia\b/gi, "race stewards"],
  [
    /\b(verstappen|hamilton|leclerc|norris|piastri|russell|alonso|sainz|antonelli|bearman|lawson|tsunoda|gasly|ocon|albon|stroll|hulkenberg|bortoleto|colapinto|hadjar|doohan)\b/gi,
    "race driver",
  ],
  [
    /\b(wolff|horner|vasseur|stella|newey|binotto|vowles|komatsu|briatore)\b/gi,
    "race engineer",
  ],
  [/\bts1\b/gi, ""],
];

export function stripBrandsForBing(text: string): string {
  let out = text;
  for (const [pattern, replacement] of BRAND_REPLACEMENTS) {
    out = out.replace(pattern, replacement);
  }
  return out
    .replace(/\b(open-wheel racing team)(?:\s+\1)+\b/gi, "$1")
    .replace(/\b(race driver)(?:\s+\1)+\b/gi, "$1")
    .replace(/\b(race engineer)(?:\s+\1)+\b/gi, "$1")
    .replace(/\s*,\s*,+/g, ", ")
    .replace(/\s{2,}/g, " ")
    .replace(/^[\s,.:-]+|[\s,]+$/g, "")
    .trim();
}

export function getFixedStylePrompt(aspectRatio: OutputAspectRatio): string {
  switch (aspectRatio) {
    case "9:16":
      return "Editorial Formula 1 broadcast noir photography, vertical 9:16, dark dramatic lighting, subtle gold accents, film grain, zero text.";
    case "4:5":
      return "Editorial Formula 1 broadcast noir photography, portrait 4:5, dark dramatic lighting, subtle gold accents, film grain, zero text.";
    case "1:1":
      return "Editorial Formula 1 broadcast noir photography, square 1:1, dark dramatic lighting, subtle gold accents, film grain, zero text.";
    case "16:9":
    default:
      return "Editorial Formula 1 broadcast noir photography, horizontal 16:9, dark dramatic lighting, subtle gold accents, film grain, zero text.";
  }
}

export interface PromptCustomizerState {
  subjectMode: PromptSubjectMode;
  language: PromptLanguage;
  brandFree: boolean;
  includeFixedStyle: boolean;
  fixedStyle: string;
  primaryColor: string;
  secondaryColor: string;
  boxNumber: string;
  atmosphereId: string;
  customSubject: string;
  scenarioId: string;
  cameraId: string;
  lightingId: string;
}

export function createInitialPromptState(
  aspectRatio: OutputAspectRatio,
  defaultMode: PromptSubjectMode = "item_context"
): PromptCustomizerState {
  return {
    subjectMode: defaultMode,
    language: "en",
    brandFree: true,
    includeFixedStyle: true,
    fixedStyle: getFixedStylePrompt(aspectRatio),
    primaryColor: "matte black",
    secondaryColor: "warm gold",
    boxNumber: "14",
    atmosphereId: "pitlane-engineer",
    customSubject: "",
    scenarioId: "empty-garage",
    cameraId: "low-angle",
    lightingId: "gold-signage",
  };
}

export function extractSubjectFromBasePrompt(basePrompt: string): string {
  const cleaned = basePrompt.trim();
  if (!cleaned) return "";
  const stripped = cleaned
    .replace(
      /^Editorial Formula 1[\s\S]*?(?:zero text|no text)\s*[:.]?\s*/i,
      ""
    )
    .trim();
  return stripped || cleaned;
}

function findOptionText(
  list: PromptOption[],
  id: string,
  language: PromptLanguage
): string {
  const found = list.find((item) => item.id === id);
  if (!found) return "";
  return language === "pt" ? found.pt : found.en;
}

function pickDifferentId(list: Array<{ id: string }>, currentId: string): string {
  if (list.length <= 1) return list[0]?.id ?? currentId;
  const pool = list.filter((item) => item.id !== currentId);
  return pool[Math.floor(Math.random() * pool.length)]?.id ?? currentId;
}

export function randomizePromptState(
  current: PromptCustomizerState
): PromptCustomizerState {
  const nextScenario = pickDifferentId(PROMPT_SCENARIOS, current.scenarioId);
  const nextCamera = pickDifferentId(PROMPT_CAMERAS, current.cameraId);
  const nextLighting = pickDifferentId(PROMPT_LIGHTINGS, current.lightingId);
  const nextAtmosphere = pickDifferentId(
    NOIR_ATMOSPHERE_PRESETS,
    current.atmosphereId
  );

  if (current.subjectMode !== "f1_car_box") {
    return {
      ...current,
      atmosphereId: nextAtmosphere,
      scenarioId: nextScenario,
      cameraId: nextCamera,
      lightingId: nextLighting,
    };
  }

  const nextPrimary =
    PRIMARY_COLOR_PRESETS[
      Math.floor(Math.random() * PRIMARY_COLOR_PRESETS.length)
    ];
  const nextSecondary =
    SECONDARY_COLOR_PRESETS[
      Math.floor(Math.random() * SECONDARY_COLOR_PRESETS.length)
    ];
  const boxPool = ["01", "04", "07", "11", "14", "16", "22", "44", "55", "88"];
  const nextBox = boxPool[Math.floor(Math.random() * boxPool.length)] ?? "14";

  return {
    ...current,
    primaryColor: current.language === "pt" ? nextPrimary.pt : nextPrimary.en,
    secondaryColor:
      current.language === "pt" ? nextSecondary.pt : nextSecondary.en,
    boxNumber: nextBox,
    scenarioId: nextScenario,
    cameraId: nextCamera,
    lightingId: nextLighting,
  };
}

export function composeCustomPrompt(
  state: PromptCustomizerState,
  basePrompt = ""
): string {
  const segments: string[] = [];

  if (state.includeFixedStyle && state.fixedStyle.trim()) {
    const style = state.fixedStyle.trim();
    segments.push(/[.!?]$/.test(style) ? style : `${style}.`);
  }

  const box = state.boxNumber.trim().replace(/^#/, "");

  if (state.subjectMode === "noir_recolor") {
    const recolorPrompt =
      state.language === "pt"
        ? `Ambiente estritamente monocromático em preto, branco e grafite escuro sem cor ambiente, um carro de corrida monoposto sem marcas pintado em vermelho carmesim puro vibrante${box ? ` estacionado no box ${box}` : ""}, lâmpadas de teto do box emitindo verde-ciano puro vibrante, sem logotipos, sem patrocinadores`
        : `Strictly monochrome black, white and dark charcoal environment with zero ambient color tint, one unbranded open-wheel formula race car painted pure vivid crimson red${box ? ` parked inside pit garage box ${box}` : ""}, overhead garage lamps and light strips glowing pure vivid cyan-green, no logos, no sponsors, no decals`;
    segments.push(`${recolorPrompt}.`);

    const scenario = findOptionText(PROMPT_SCENARIOS, state.scenarioId, state.language);
    const camera = findOptionText(PROMPT_CAMERAS, state.cameraId, state.language);
    const descriptors = [scenario, camera].filter(Boolean);
    if (descriptors.length > 0) {
      segments.push(`${descriptors.join(", ")}.`);
    }

    return segments.join(" ").replace(/\s+/g, " ").trim();
  }

  if (state.subjectMode === "noir_atmosphere") {
    const atmosphereText = findOptionText(
      NOIR_ATMOSPHERE_PRESETS,
      state.atmosphereId,
      state.language
    );
    if (atmosphereText) {
      segments.push(/[.!?]$/.test(atmosphereText) ? atmosphereText : `${atmosphereText}.`);
    }
    const camera = findOptionText(PROMPT_CAMERAS, state.cameraId, state.language);
    const lighting = findOptionText(PROMPT_LIGHTINGS, state.lightingId, state.language);
    const extras = [camera, lighting].filter(Boolean);
    if (extras.length > 0) {
      segments.push(`${extras.join(", ")}.`);
    }
    if (state.brandFree) {
      segments.push(
        state.language === "pt"
          ? "Sem marcas, sem logotipos, sem patrocinadores."
          : "Unbranded, no logos, no sponsors."
      );
    }
    return segments.join(" ").replace(/\s+/g, " ").trim();
  }

  let subject = "";
  if (state.subjectMode === "item_context") {
    subject = extractSubjectFromBasePrompt(basePrompt);
  } else if (state.subjectMode === "f1_car_box") {
    const pColor =
      state.primaryColor.trim() ||
      (state.language === "pt" ? "preto fosco" : "matte black");
    const sColor =
      state.secondaryColor.trim() ||
      (state.language === "pt" ? "dourado" : "warm gold");
    if (state.language === "pt") {
      subject = box
        ? `Um carro de corrida monoposto ${pColor} com detalhes em ${sColor}, estacionado no box ${box}`
        : `Um carro de corrida monoposto ${pColor} com detalhes em ${sColor}`;
    } else {
      subject = box
        ? `An unbranded ${pColor} open-wheel formula race car with ${sColor} accents parked inside pit garage box ${box}`
        : `An unbranded ${pColor} open-wheel formula race car with ${sColor} accents`;
    }
  } else {
    subject = state.customSubject.trim();
  }

  if (state.brandFree && subject) {
    subject = stripBrandsForBing(subject);
  }

  if (subject) {
    segments.push(/[.!?]$/.test(subject) ? subject : `${subject}.`);
  }

  const scenario = findOptionText(PROMPT_SCENARIOS, state.scenarioId, state.language);
  const camera = findOptionText(PROMPT_CAMERAS, state.cameraId, state.language);
  const lighting = findOptionText(PROMPT_LIGHTINGS, state.lightingId, state.language);

  const sceneDescriptors = [scenario, camera, lighting].filter(Boolean);
  if (sceneDescriptors.length > 0) {
    segments.push(`${sceneDescriptors.join(", ")}.`);
  }

  if (state.brandFree) {
    segments.push(
      state.language === "pt"
        ? "Sem marcas, sem logotipos, sem patrocinadores."
        : "Unbranded, no logos, no sponsors."
    );
  }

  return segments.join(" ").replace(/\s+/g, " ").trim();
}

export function buildBingImageCreateUrl(
  prompt: string,
  aspectRatio: OutputAspectRatio
): string {
  const clean = prompt.trim();
  if (!clean) return "https://www.bing.com/images/create";
  const hasRatio = /\b(16:9|9:16|4:5|1:1|aspect ratio)\b/i.test(clean);
  const finalQuery = hasRatio ? clean : `${clean}, aspect ratio ${aspectRatio}`;
  return `https://www.bing.com/images/create?q=${encodeURIComponent(finalQuery)}`;
}

export function pickDeterministicNoirVariation(seed: string): {
  scenario: PromptOption;
  camera: PromptOption;
  lighting: PromptOption;
} {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const abs = Math.abs(hash);
  return {
    scenario: PROMPT_SCENARIOS[abs % PROMPT_SCENARIOS.length],
    camera: PROMPT_CAMERAS[(abs >> 3) % PROMPT_CAMERAS.length],
    lighting: PROMPT_LIGHTINGS[(abs >> 6) % PROMPT_LIGHTINGS.length],
  };
}
