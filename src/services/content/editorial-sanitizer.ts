const F1_NAME_MAP: Array<[RegExp, string]> = [
  [/\bAdrian\s+Newey\b/gi, "A.NEWEY"],
  [/\bMax\s+Verstappen\b/gi, "M.VERSTAPPEN"],
  [/\bLewis\s+Hamilton\b/gi, "L.HAMILTON"],
  [/\bCharles\s+Leclerc\b/gi, "C.LECLERC"],
  [/\bLando\s+Norris\b/gi, "L.NORRIS"],
  [/\bOscar\s+Piastri\b/gi, "O.PIASTRI"],
  [/\bGeorge\s+Russell\b/gi, "G.RUSSELL"],
  [/\bKimi\s+Antonelli\b/gi, "K.ANTONELLI"],
  [/\bAndrea\s+Kimi\s+Antonelli\b/gi, "K.ANTONELLI"],
  [/\bFernando\s+Alonso\b/gi, "F.ALONSO"],
  [/\bLance\s+Stroll\b/gi, "L.STROLL"],
  [/\bCarlos\s+Sainz(?:\s+Jr\.?)?\b/gi, "C.SAINZ"],
  [/\bAlex(?:ander)?\s+Albon\b/gi, "A.ALBON"],
  [/\bPierre\s+Gasly\b/gi, "P.GASLY"],
  [/\bFranco\s+Colapinto\b/gi, "F.COLAPINTO"],
  [/\bJack\s+Doohan\b/gi, "J.DOOHAN"],
  [/\bYuki\s+Tsunoda\b/gi, "Y.TSUNODA"],
  [/\bLiam\s+Lawson\b/gi, "L.LAWSON"],
  [/\bIsack\s+Hadjar\b/gi, "I.HADJAR"],
  [/\bNico\s+H[uü]lkenberg\b/gi, "N.HULKENBERG"],
  [/\bGabriel\s+Bortoleto\b/gi, "G.BORTOLETO"],
  [/\bEsteban\s+Ocon\b/gi, "E.OCON"],
  [/\bOliver\s+Bearman\b/gi, "O.BEARMAN"],
  [/\bOllie\s+Bearman\b/gi, "O.BEARMAN"],
  [/\bToto\s+Wolff\b/gi, "T.WOLFF"],
  [/\bChristian\s+Horner\b/gi, "C.HORNER"],
  [/\bFr[eé]d(?:[eé]ric)?\s+Vasseur\b/gi, "F.VASSEUR"],
  [/\bAndrea\s+Stella\b/gi, "A.STELLA"],
  [/\bZak\s+Brown\b/gi, "Z.BROWN"],
  [/\bJames\s+Vowles\b/gi, "J.VOWLES"],
  [/\bAyao\s+Komatsu\b/gi, "A.KOMATSU"],
  [/\bFlavio\s+Briatore\b/gi, "F.BRIATORE"],
  [/\bStefano\s+Domenicali\b/gi, "S.DOMENICALI"],
  [/\bMohammed\s+Ben\s+Sulayem\b/gi, "M.BENSULAYEM"],
  [/\bJonathan\s+Wheatley\b/gi, "J.WHEATLEY"],
  [/\bLawrence\s+Barretto\b/gi, "L.BARRETTO"],
  [/\bLaurent\s+Mekies\b/gi, "L.MEKIES"],
  [/\bAndy\s+Cowell\b/gi, "A.COWELL"],
  [/\bMattia\s+Binotto\b/gi, "M.BINOTTO"],
  [/\bMike\s+Krack\b/gi, "M.KRACK"],
  [/\bOliver\s+Oakes\b/gi, "O.OAKES"],
  [/\bPeter\s+Bayer\b/gi, "P.BAYER"],
  [/\bHelmut\s+Marko\b/gi, "H.MARKO"],
  [/\bLawrence\s+Stroll\b/gi, "L.STROLL"],
  [/\bWill\s+Buxton\b/gi, "W.BUXTON"],
  [/\bMartin\s+Brundle\b/gi, "M.BRUNDLE"],
  [/\bTed\s+Kravitz\b/gi, "T.KRAVITZ"],
  [/\bGuenther\s+Steiner\b/gi, "G.STEINER"],
  [/\bValtteri\s+Bottas\b/gi, "V.BOTTAS"],
  [/\bSergio\s+P[eé]rez\b/gi, "S.PEREZ"],
  [/\bDaniel\s+Ricciardo\b/gi, "D.RICCIARDO"],
  [/\bKevin\s+Magnussen\b/gi, "K.MAGNUSSEN"],
  [/\bZhou\s+Guanyu\b/gi, "G.ZHOU"],
  [/\bNikolas\s+Tombazis\b/gi, "N.TOMBAZIS"],
];

export function sanitizeEditorialText(input: string): string {
  if (!input) return "";

  let text = input
    // Remove emojis e pictogramas
    .replace(/[\p{Extended_Pictographic}\uFE0F]/gu, "")
    // Remove prefixos/símbolos de terminal proibidos no Design System TS1
    .replace(/(^|\n)\s*(?:>_+|\/\/+|»+)\s*/g, "$1")
    // Normaliza quebras excessivas
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  for (const [pattern, formatted] of F1_NAME_MAP) {
    text = text.replace(pattern, formatted);
  }

  return text;
}
