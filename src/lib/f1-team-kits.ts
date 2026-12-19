export type F1TeamKitCode =
  | "MCL"
  | "MER"
  | "WIL"
  | "AST"
  | "ALP"
  | "FER"
  | "HAA"
  | "AUD"
  | "CAD"
  | "RBR"
  | "RBA";

export interface F1TeamKit {
  code: F1TeamKitCode;
  name: string;
  shortName: string;
  primaryColor: string;
  secondaryColor: string;
  /** High-contrast text color rendered over primaryColor plates */
  onPrimaryText: "#000000" | "#FFFFFF";
  /** Default badge / edition label */
  defaultBadge: string;
}

/**
 * 11 kits oficiais das escuderias F1 2026 alinhados com o universo TS1 / Pitwall Nocturne.
 */
export const F1_TEAM_KITS_2026: F1TeamKit[] = [
  {
    code: "MCL",
    name: "McLaren",
    shortName: "MCL",
    primaryColor: "#FF8000",
    secondaryColor: "#FFB347",
    onPrimaryText: "#000000",
    defaultBadge: "PITWALL NOCTURNE · MCL",
  },
  {
    code: "MER",
    name: "Mercedes",
    shortName: "MER",
    primaryColor: "#00D2BE",
    secondaryColor: "#99F6E4",
    onPrimaryText: "#000000",
    defaultBadge: "PITWALL NOCTURNE · MER",
  },
  {
    code: "FER",
    name: "Ferrari",
    shortName: "FER",
    primaryColor: "#E8002D",
    secondaryColor: "#F5C518",
    onPrimaryText: "#FFFFFF",
    defaultBadge: "PITWALL NOCTURNE · FER",
  },
  {
    code: "RBR",
    name: "Red Bull Racing",
    shortName: "RBR",
    primaryColor: "#3671C6",
    secondaryColor: "#E10600",
    onPrimaryText: "#FFFFFF",
    defaultBadge: "PITWALL NOCTURNE · RBR",
  },
  {
    code: "AST",
    name: "Aston Martin",
    shortName: "AST",
    primaryColor: "#229971",
    secondaryColor: "#CEDC00",
    onPrimaryText: "#FFFFFF",
    defaultBadge: "PITWALL NOCTURNE · AST",
  },
  {
    code: "WIL",
    name: "Williams",
    shortName: "WIL",
    primaryColor: "#005AFF",
    secondaryColor: "#60A5FA",
    onPrimaryText: "#FFFFFF",
    defaultBadge: "PITWALL NOCTURNE · WIL",
  },
  {
    code: "ALP",
    name: "Alpine",
    shortName: "ALP",
    primaryColor: "#FD4BC7",
    secondaryColor: "#38BDF8",
    onPrimaryText: "#FFFFFF",
    defaultBadge: "PITWALL NOCTURNE · ALP",
  },
  {
    code: "HAA",
    name: "Haas",
    shortName: "HAA",
    primaryColor: "#E6002B",
    secondaryColor: "#E4E4E7",
    onPrimaryText: "#FFFFFF",
    defaultBadge: "PITWALL NOCTURNE · HAA",
  },
  {
    code: "AUD",
    name: "Audi",
    shortName: "AUD",
    primaryColor: "#F50537",
    secondaryColor: "#D4D4D8",
    onPrimaryText: "#FFFFFF",
    defaultBadge: "PITWALL NOCTURNE · AUD",
  },
  {
    code: "CAD",
    name: "Cadillac",
    shortName: "CAD",
    primaryColor: "#FFC80C",
    secondaryColor: "#E4E4E7",
    onPrimaryText: "#000000",
    defaultBadge: "PITWALL NOCTURNE · CAD",
  },
  {
    code: "RBA",
    name: "Racing Bulls",
    shortName: "RBA",
    primaryColor: "#6692FF",
    secondaryColor: "#F4F4F5",
    onPrimaryText: "#FFFFFF",
    defaultBadge: "PITWALL NOCTURNE · RBA",
  },
];

export const F1_POSITION_OPTIONS = Array.from({ length: 22 }, (_, idx) => {
  const pos = idx + 1;
  return {
    value: `P${pos}`,
    position: pos,
    points: getDefaultPointsForPosition(pos),
  };
});

export function getDefaultPointsForPosition(pos: number): number {
  const table: Record<number, number> = {
    1: 25,
    2: 18,
    3: 15,
    4: 12,
    5: 10,
    6: 8,
    7: 6,
    8: 4,
    9: 2,
    10: 1,
  };
  return table[pos] ?? 0;
}

export interface GpCountryColorPreset {
  id: string;
  label: string;
  gpLabel: string;
  primary: string;
  secondary: string;
}

export const GP_COUNTRY_COLOR_PRESETS: GpCountryColorPreset[] = [
  { id: "br", label: "Brasil", gpLabel: "GP BRASIL", primary: "#009C3B", secondary: "#FFDF00" },
  { id: "ae", label: "Abu Dhabi", gpLabel: "GP ABU DHABI", primary: "#00732F", secondary: "#EF3340" },
  { id: "qa", label: "Qatar", gpLabel: "GP QATAR", primary: "#8A1538", secondary: "#FFFFFF" },
  { id: "us", label: "EUA / Vegas", gpLabel: "GP LAS VEGAS", primary: "#B22234", secondary: "#3C3B6E" },
  { id: "it", label: "Itália", gpLabel: "GP ITÁLIA", primary: "#009246", secondary: "#CE2B37" },
  { id: "mc", label: "Mônaco", gpLabel: "GP MÔNACO", primary: "#CE1126", secondary: "#FFFFFF" },
  { id: "gb", label: "Reino Unido", gpLabel: "GP INGLATERRA", primary: "#012169", secondary: "#C8102E" },
  { id: "jp", label: "Japão", gpLabel: "GP JAPÃO", primary: "#FFFFFF", secondary: "#BC002D" },
  { id: "au", label: "Austrália", gpLabel: "GP AUSTRÁLIA", primary: "#00843D", secondary: "#FFCD00" },
  { id: "es", label: "Espanha", gpLabel: "GP ESPANHA", primary: "#AA151B", secondary: "#F1BF00" },
];

export interface F1DriverGridEntry {
  code: string;
  name: string;
  teamCode: F1TeamKitCode;
}

/**
 * Grid oficial de 22 pilotos F1 2026 alinhado ao TS1 (real-f1-drivers.ts).
 */
export const F1_DRIVERS_2026_GRID: F1DriverGridEntry[] = [
  { code: "VER", name: "M.VERSTAPPEN", teamCode: "RBR" },
  { code: "NOR", name: "L.NORRIS", teamCode: "MCL" },
  { code: "PIA", name: "O.PIASTRI", teamCode: "MCL" },
  { code: "LEC", name: "C.LECLERC", teamCode: "FER" },
  { code: "HAM", name: "L.HAMILTON", teamCode: "FER" },
  { code: "RUS", name: "G.RUSSELL", teamCode: "MER" },
  { code: "ANT", name: "K.ANTONELLI", teamCode: "MER" },
  { code: "ALO", name: "F.ALONSO", teamCode: "AST" },
  { code: "SAI", name: "C.SAINZ", teamCode: "WIL" },
  { code: "ALB", name: "A.ALBON", teamCode: "WIL" },
  { code: "HAD", name: "I.HADJAR", teamCode: "RBR" },
  { code: "GAS", name: "P.GASLY", teamCode: "ALP" },
  { code: "STR", name: "L.STROLL", teamCode: "AST" },
  { code: "HUL", name: "N.HULKENBERG", teamCode: "AUD" },
  { code: "BOR", name: "G.BORTOLETO", teamCode: "AUD" },
  { code: "BEA", name: "O.BEARMAN", teamCode: "HAA" },
  { code: "OCO", name: "E.OCON", teamCode: "HAA" },
  { code: "COL", name: "F.COLAPINTO", teamCode: "ALP" },
  { code: "LAW", name: "L.LAWSON", teamCode: "RBA" },
  { code: "LIN", name: "A.LINDBLAD", teamCode: "RBA" },
  { code: "PER", name: "S.PEREZ", teamCode: "CAD" },
  { code: "BOT", name: "V.BOTTAS", teamCode: "CAD" },
];

export function getF1TeamKitByCode(code: F1TeamKitCode): F1TeamKit {
  return F1_TEAM_KITS_2026.find((k) => k.code === code) ?? F1_TEAM_KITS_2026[0];
}
