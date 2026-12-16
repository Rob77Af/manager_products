import type { BlogPost, CuratedItem, Project, SocialPost } from "@/db/schema";

export type GalleryAspectRatio = "16:9" | "9:16" | "4:5" | "1:1";

export interface StoredGalleryImage {
  id: string;
  label: string;
  imageUrl: string;
  aspectRatio?: GalleryAspectRatio;
  tags: string[];
  createdAt: string;
}

export interface ProjectGalleryItem {
  id: string;
  label: string;
  imageUrl: string;
  source: "gallery" | "blog" | "social" | "curation";
  sourceLabel: string;
  sourceId?: string;
  sceneIndex?: number;
  aspectRatio?: GalleryAspectRatio;
  tags: string[];
  createdAt: string;
}

const VALID_ASPECTS = new Set<GalleryAspectRatio>(["16:9", "9:16", "4:5", "1:1"]);

export function getProjectHomeBackgroundUrl(
  metadata?: Record<string, unknown> | null
): string | null {
  if (!metadata || typeof metadata !== "object") return null;
  const raw = metadata.homeBackgroundImageUrl;
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  return trimmed ? trimmed : null;
}

export function getProjectGalleryImages(
  metadata?: Record<string, unknown> | null
): StoredGalleryImage[] {
  if (!metadata || typeof metadata !== "object") return [];
  const raw = metadata.galleryImages;
  if (!Array.isArray(raw)) return [];

  const result: StoredGalleryImage[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const item = entry as Record<string, unknown>;
    const id = typeof item.id === "string" ? item.id.trim() : "";
    const label = typeof item.label === "string" ? item.label.trim() : "";
    const imageUrl = typeof item.imageUrl === "string" ? item.imageUrl.trim() : "";
    if (!id || !imageUrl) continue;

    const aspectRaw = typeof item.aspectRatio === "string" ? item.aspectRatio : undefined;
    const aspectRatio =
      aspectRaw && VALID_ASPECTS.has(aspectRaw as GalleryAspectRatio)
        ? (aspectRaw as GalleryAspectRatio)
        : undefined;

    const tags = Array.isArray(item.tags)
      ? item.tags.filter((t): t is string => typeof t === "string" && t.trim().length > 0)
      : [];

    result.push({
      id,
      label: label || "Imagem da Galeria",
      imageUrl,
      aspectRatio,
      tags,
      createdAt:
        typeof item.createdAt === "string" && item.createdAt
          ? item.createdAt
          : new Date().toISOString(),
    });
  }
  return result;
}

function resolveSocialAspect(platform: string, format: string): GalleryAspectRatio {
  if (format === "short" || format === "reel" || platform === "tiktok") return "9:16";
  if (platform === "youtube" && format === "video") return "16:9";
  if (platform === "instagram" && format === "carousel") return "4:5";
  return "1:1";
}

export function collectProjectGalleryItems(input: {
  project: Project;
  blogs: BlogPost[];
  socials: SocialPost[];
  curations: CuratedItem[];
}): ProjectGalleryItem[] {
  const items: ProjectGalleryItem[] = [];

  for (const saved of getProjectGalleryImages(input.project.metadata)) {
    items.push({
      id: `gallery-${saved.id}`,
      label: saved.label,
      imageUrl: saved.imageUrl,
      source: "gallery",
      sourceLabel: "Galeria",
      sourceId: saved.id,
      aspectRatio: saved.aspectRatio,
      tags: saved.tags,
      createdAt: saved.createdAt,
    });
  }

  for (const post of input.blogs) {
    const img = post.coverImageUrl?.trim();
    if (!img) continue;
    items.push({
      id: `blog-${post.id}`,
      label: post.title,
      imageUrl: img,
      source: "blog",
      sourceLabel: "Capa do Blog",
      sourceId: post.id,
      aspectRatio: "16:9",
      tags: [post.category, post.primaryKeyword].filter(Boolean),
      createdAt: (post.updatedAt ?? post.createdAt).toISOString(),
    });
  }

  for (const social of input.socials) {
    const aspectRatio = resolveSocialAspect(social.platform, social.format);
    if (Array.isArray(social.scenesJson)) {
      social.scenesJson.forEach((scene, idx) => {
        const img = scene.imageDataUrl?.trim();
        if (!img) return;
        items.push({
          id: `social-${social.id}-${idx}`,
          label: `${social.title} · Cena ${idx + 1}`,
          imageUrl: img,
          source: "social",
          sourceLabel: `${social.platform.toUpperCase()} · Cena ${idx + 1}`,
          sourceId: social.id,
          sceneIndex: idx,
          aspectRatio,
          tags: [social.platform, social.format],
          createdAt: (social.updatedAt ?? social.createdAt).toISOString(),
        });
      });
    }
  }

  for (const curated of input.curations) {
    const img = curated.thumbnailUrl?.trim();
    if (!img) continue;
    items.push({
      id: `curation-${curated.id}`,
      label: curated.title,
      imageUrl: img,
      source: "curation",
      sourceLabel: `Curadoria (${curated.channel})`,
      sourceId: curated.id,
      tags: Array.isArray(curated.tags) ? curated.tags : [],
      createdAt: (curated.updatedAt ?? curated.createdAt).toISOString(),
    });
  }

  return items.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}
