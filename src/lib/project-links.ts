export interface ProjectQuickLink {
  id: string;
  label: string;
  url: string;
}

function isValidHttpUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function getProjectQuickLinks(project: {
  baseUrl?: string | null;
  metadata?: Record<string, unknown> | null;
}): ProjectQuickLink[] {
  const raw = project.metadata?.quickLinks;
  if (Array.isArray(raw)) {
    const sanitized: ProjectQuickLink[] = [];
    for (let i = 0; i < raw.length; i++) {
      const entry = raw[i];
      if (!entry || typeof entry !== "object") continue;
      const record = entry as Record<string, unknown>;
      const label = typeof record.label === "string" ? record.label.trim() : "";
      const url = typeof record.url === "string" ? record.url.trim() : "";
      const id =
        typeof record.id === "string" && record.id.trim().length > 0
          ? record.id.trim()
          : `link-${i}`;
      if (label && isValidHttpUrl(url)) {
        sanitized.push({ id, label, url });
      }
    }
    return sanitized;
  }

  if (isValidHttpUrl(project.baseUrl)) {
    return [
      {
        id: "default-home",
        label: "Site Principal",
        url: project.baseUrl.trim(),
      },
    ];
  }

  return [];
}
