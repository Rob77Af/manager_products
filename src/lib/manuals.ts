import fs from "node:fs/promises";
import path from "node:path";
import {
  MANUAL_CATALOG,
  slugifyHeading,
  type LoadedManual,
  type ManualHeading,
} from "./manuals-catalog";

export * from "./manuals-catalog";

export function extractHeadings(markdown: string): ManualHeading[] {
  const headings: ManualHeading[] = [];
  const usedIds = new Map<string, number>();
  let inCodeBlock = false;

  for (const rawLine of markdown.replace(/\r\n/g, "\n").split("\n")) {
    const line = rawLine.trim();
    if (line.startsWith("```")) {
      inCodeBlock = !inCodeBlock;
      continue;
    }
    if (inCodeBlock) continue;

    let level: 2 | 3 | null = null;
    let rawText = "";
    if (line.startsWith("## ")) {
      level = 2;
      rawText = line.slice(3).trim();
    } else if (line.startsWith("### ")) {
      level = 3;
      rawText = line.slice(4).trim();
    }

    if (level && rawText) {
      const cleanText = rawText.replace(/`([^`]+)`/g, "$1").replace(/\*\*([^*]+)\*\*/g, "$1");
      const baseId = slugifyHeading(cleanText) || `sec-${headings.length + 1}`;
      const count = usedIds.get(baseId) ?? 0;
      usedIds.set(baseId, count + 1);
      const id = count === 0 ? baseId : `${baseId}-${count + 1}`;
      headings.push({ id, level, text: cleanText });
    }
  }

  return headings;
}

const MANUALS_DIR = path.join(process.cwd(), "docs", "manuais");

async function readManualFile(fileName: string): Promise<string> {
  const fullPath = path.join(MANUALS_DIR, fileName);
  try {
    return await fs.readFile(fullPath, "utf8");
  } catch {
    return `# Manual indisponível\n\nNão foi possível localizar o arquivo \`docs/manuais/${fileName}\`.`;
  }
}

export async function getAllManuals(): Promise<LoadedManual[]> {
  return Promise.all(
    MANUAL_CATALOG.map(async (def) => {
      const content = await readManualFile(def.fileName);
      return {
        ...def,
        content,
        headings: extractHeadings(content),
      };
    })
  );
}

export async function getManualBySlug(slug: string): Promise<LoadedManual | null> {
  const def = MANUAL_CATALOG.find((m) => m.slug === slug);
  if (!def) return null;
  const content = await readManualFile(def.fileName);
  return {
    ...def,
    content,
    headings: extractHeadings(content),
  };
}
