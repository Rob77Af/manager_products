export type DailySlotKey =
  | "lead"
  | "feature"
  | "teaser1"
  | "teaser2"
  | "teaser3"
  | "bottom"
  | "side";

export interface DailySlotDefinition {
  key: DailySlotKey;
  label: string;
  shortLabel: string;
  section: string;
  ratioHint: string;
  description: string;
}

export const DEFAULT_DAILY_SUBTITLE =
  "Estratégia. Engenharia. Bastidores do Paddock.";

export const DAILY_SLOTS: DailySlotDefinition[] = [
  {
    key: "lead",
    label: "Manchete de Capa",
    shortLabel: "MANCHETE",
    section: "Primeira Página · Esquerda (5 col)",
    ratioHint: "Texto 2 colunas",
    description:
      "História principal do dia. Aparece com título grande no canto esquerdo da capa.",
  },
  {
    key: "feature",
    label: "Reportagem Ilustrada",
    shortLabel: "ILUSTRADA",
    section: "Primeira Página · Direita (7 col)",
    ratioHint: "Foto 16:9 + Texto 3 colunas",
    description:
      "Foto dominante 16:9 acima da reportagem em 3 colunas. Recomenda-se matéria com capa.",
  },
  {
    key: "teaser1",
    label: "Chamada Topo 1",
    shortLabel: "CHAMADA 1",
    section: "Faixa Superior · Esquerda",
    ratioHint: "Miniatura 1:1",
    description: "Primeiro teaser horizontal logo abaixo do cabeçalho.",
  },
  {
    key: "teaser2",
    label: "Chamada Topo 2",
    shortLabel: "CHAMADA 2",
    section: "Faixa Superior · Centro",
    ratioHint: "Miniatura 1:1",
    description: "Segundo teaser horizontal da faixa de chamadas.",
  },
  {
    key: "teaser3",
    label: "Chamada Topo 3",
    shortLabel: "CHAMADA 3",
    section: "Faixa Superior · Direita",
    ratioHint: "Miniatura 1:1",
    description: "Terceiro teaser horizontal da faixa de chamadas.",
  },
  {
    key: "bottom",
    label: "Matéria Inferior",
    shortLabel: "INFERIOR",
    section: "Rodapé da Capa · Centro (4 col)",
    ratioHint: "Texto 2 colunas",
    description:
      "Coluna editorial ao lado do índice 'Nesta Edição'. Se vazio, exibe Pulso das Alianças.",
  },
  {
    key: "side",
    label: "Destaque Lateral",
    shortLabel: "LATERAL",
    section: "Rodapé da Capa · Direita (5 col)",
    ratioHint: "Foto 3:4 + Coluna",
    description:
      "Bloco final da capa com foto vertical 3:4 e texto. Se vazio, exibe Pulso das Alianças.",
  },
];

export const DAILY_SLOT_KEYS: DailySlotKey[] = DAILY_SLOTS.map((s) => s.key);

export interface DailyLayoutConfig {
  editionSubtitle: string;
  editionDate: string;
  slots: Partial<Record<DailySlotKey, string>>;
  hiddenPostIds: string[];
  updatedAt?: string;
}

export function sanitizeDailyLayoutConfig(input: unknown): DailyLayoutConfig {
  const raw =
    input && typeof input === "object" ? (input as Record<string, unknown>) : {};

  const subtitleRaw =
    typeof raw.editionSubtitle === "string" ? raw.editionSubtitle.trim() : "";
  const editionSubtitle = (subtitleRaw || DEFAULT_DAILY_SUBTITLE).slice(0, 140);

  const dateRaw =
    typeof raw.editionDate === "string" ? raw.editionDate.trim() : "";
  const editionDate = /^\d{4}-\d{2}-\d{2}$/.test(dateRaw) ? dateRaw : "";

  const rawSlots =
    raw.slots && typeof raw.slots === "object"
      ? (raw.slots as Record<string, unknown>)
      : {};
  const slots: Partial<Record<DailySlotKey, string>> = {};
  const seenPostIds = new Set<string>();

  for (const key of DAILY_SLOT_KEYS) {
    const val = rawSlots[key];
    if (typeof val === "string") {
      const cleaned = val.trim();
      if (cleaned && !seenPostIds.has(cleaned)) {
        slots[key] = cleaned;
        seenPostIds.add(cleaned);
      }
    }
  }

  const rawHidden = Array.isArray(raw.hiddenPostIds) ? raw.hiddenPostIds : [];
  const hiddenSet = new Set<string>();
  for (const id of rawHidden) {
    if (typeof id === "string") {
      const cleaned = id.trim();
      if (cleaned && !seenPostIds.has(cleaned)) {
        hiddenSet.add(cleaned);
      }
    }
  }

  return {
    editionSubtitle,
    editionDate,
    slots,
    hiddenPostIds: Array.from(hiddenSet),
    updatedAt:
      typeof raw.updatedAt === "string" && raw.updatedAt.trim()
        ? raw.updatedAt
        : undefined,
  };
}

export function getDailyLayoutConfig(
  metadata?: Record<string, unknown> | null
): DailyLayoutConfig {
  return sanitizeDailyLayoutConfig(metadata?.dailyLayout);
}
