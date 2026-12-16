"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, isDatabaseConfigured } from "@/db";
import { auditLogs, blogPosts, projects, socialPosts } from "@/db/schema";
import {
  getProjectGalleryImages,
  type GalleryAspectRatio,
  type StoredGalleryImage,
} from "@/lib/project-gallery";

const MAX_IMAGE_CHARS = 950_000;
const MAX_GALLERY_ITEMS = 60;

function isValidImageValue(val: string): boolean {
  if (!val) return false;
  if (/^https?:\/\/\S+$/i.test(val)) return true;
  if (/^\/[^\s]+$/.test(val)) return true;
  if (/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(val)) return true;
  return false;
}

const addGalleryImageSchema = z.object({
  projectId: z.string().uuid(),
  label: z.string().trim().min(2, "Informe um título para a imagem").max(160),
  imageUrl: z.string().trim().min(1, "Informe a URL ou arquivo da imagem"),
  aspectRatio: z.enum(["16:9", "9:16", "4:5", "1:1"]).optional(),
  tags: z.string().optional().default(""),
});

export async function addProjectGalleryImageAction(
  input: z.infer<typeof addGalleryImageSchema>
) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }
  const parsed = addGalleryImageSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "Dados inválidos.",
    };
  }

  const cleanUrl = parsed.data.imageUrl.trim();
  if (!isValidImageValue(cleanUrl)) {
    return {
      ok: false as const,
      error: "Informe uma URL válida (https://... ou /...) ou imagem JPG/PNG/WEBP.",
    };
  }
  if (cleanUrl.length > MAX_IMAGE_CHARS) {
    return {
      ok: false as const,
      error: "Imagem muito grande (máximo ~950KB). Comprima antes de salvar.",
    };
  }

  const db = getDb();
  const [project] = await db
    .select()
    .from(projects)
    .where(eq(projects.id, parsed.data.projectId))
    .limit(1);

  if (!project) {
    return { ok: false as const, error: "Projeto não encontrado." };
  }

  const existing = getProjectGalleryImages(project.metadata);
  const tags = parsed.data.tags
    .split(/[,;]/)
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 10);

  const newEntry: StoredGalleryImage = {
    id: crypto.randomUUID(),
    label: parsed.data.label,
    imageUrl: cleanUrl,
    aspectRatio: parsed.data.aspectRatio as GalleryAspectRatio | undefined,
    tags,
    createdAt: new Date().toISOString(),
  };

  const nextGallery = [newEntry, ...existing].slice(0, MAX_GALLERY_ITEMS);

  await db
    .update(projects)
    .set({
      metadata: {
        ...(project.metadata ?? {}),
        galleryImages: nextGallery,
      },
      updatedAt: new Date(),
    })
    .where(eq(projects.id, project.id));

  await db.insert(auditLogs).values({
    projectId: project.id,
    source: "admin",
    action: "gallery_image_added",
    status: "ok",
    payload: { imageId: newEntry.id, label: newEntry.label },
  });

  revalidatePath("/gallery");
  revalidatePath("/graphic-studio");
  return { ok: true as const, image: newEntry };
}

export async function removeProjectGalleryImageAction(
  projectId: string,
  imageId: string
) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }

  const db = getDb();
  const [project] = await db
    .select()
    .from(projects)
    .where(eq(projects.id, projectId))
    .limit(1);

  if (!project) {
    return { ok: false as const, error: "Projeto não encontrado." };
  }

  const existing = getProjectGalleryImages(project.metadata);
  const nextGallery = existing.filter((img) => img.id !== imageId);

  await db
    .update(projects)
    .set({
      metadata: {
        ...(project.metadata ?? {}),
        galleryImages: nextGallery,
      },
      updatedAt: new Date(),
    })
    .where(eq(projects.id, project.id));

  revalidatePath("/gallery");
  revalidatePath("/graphic-studio");
  return { ok: true as const };
}

export async function setProjectHomeBackgroundAction(
  projectId: string,
  imageUrl: string
) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }

  const cleanUrl = imageUrl.trim();
  if (cleanUrl && !isValidImageValue(cleanUrl)) {
    return {
      ok: false as const,
      error: "Informe uma URL válida (https://... ou /...) ou imagem JPG/PNG/WEBP.",
    };
  }
  if (cleanUrl.length > MAX_IMAGE_CHARS) {
    return {
      ok: false as const,
      error: "Imagem muito grande para salvar como background (máximo ~950KB).",
    };
  }

  const db = getDb();
  const [project] = await db
    .select()
    .from(projects)
    .where(eq(projects.id, projectId))
    .limit(1);

  if (!project) {
    return { ok: false as const, error: "Projeto não encontrado." };
  }

  const nextMeta: Record<string, unknown> = { ...(project.metadata ?? {}) };
  if (cleanUrl) {
    nextMeta.homeBackgroundImageUrl = cleanUrl;
  } else {
    delete nextMeta.homeBackgroundImageUrl;
  }

  await db
    .update(projects)
    .set({
      metadata: nextMeta,
      updatedAt: new Date(),
    })
    .where(eq(projects.id, project.id));

  await db.insert(auditLogs).values({
    projectId: project.id,
    source: "admin",
    action: "project_home_background_updated",
    status: "ok",
    payload: { hasBackground: Boolean(cleanUrl) },
  });

  revalidatePath("/gallery");
  revalidatePath("/projects");
  revalidatePath("/");
  return { ok: true as const, homeBackgroundImageUrl: cleanUrl || null };
}

export async function reuseGalleryImageInBlogAction(input: {
  projectId: string;
  blogPostId: string;
  imageUrl: string;
}) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }
  const cleanUrl = input.imageUrl.trim();
  if (!isValidImageValue(cleanUrl) || cleanUrl.length > MAX_IMAGE_CHARS) {
    return { ok: false as const, error: "Imagem inválida ou grande demais." };
  }

  const db = getDb();
  const [post] = await db
    .select()
    .from(blogPosts)
    .where(eq(blogPosts.id, input.blogPostId))
    .limit(1);

  if (!post || post.projectId !== input.projectId) {
    return { ok: false as const, error: "Matéria não encontrada neste projeto." };
  }

  await db
    .update(blogPosts)
    .set({ coverImageUrl: cleanUrl, updatedAt: new Date() })
    .where(eq(blogPosts.id, post.id));

  revalidatePath("/blog");
  revalidatePath("/gallery");
  revalidatePath("/graphic-studio");
  return { ok: true as const };
}

export async function reuseGalleryImageInSocialSceneAction(input: {
  projectId: string;
  postId: string;
  sceneIndex: number;
  imageDataUrl: string;
}) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }
  const cleanUrl = input.imageDataUrl.trim();
  if (!isValidImageValue(cleanUrl) || cleanUrl.length > MAX_IMAGE_CHARS) {
    return { ok: false as const, error: "Imagem inválida ou grande demais." };
  }

  const db = getDb();
  const [post] = await db
    .select()
    .from(socialPosts)
    .where(eq(socialPosts.id, input.postId))
    .limit(1);

  if (!post || post.projectId !== input.projectId) {
    return { ok: false as const, error: "Post social não encontrado neste projeto." };
  }

  const scenes = Array.isArray(post.scenesJson) ? [...post.scenesJson] : [];
  if (input.sceneIndex < 0 || input.sceneIndex >= scenes.length) {
    return { ok: false as const, error: "Cena inválida." };
  }

  scenes[input.sceneIndex] = {
    ...scenes[input.sceneIndex],
    imageDataUrl: cleanUrl,
  };

  await db
    .update(socialPosts)
    .set({ scenesJson: scenes, updatedAt: new Date() })
    .where(eq(socialPosts.id, post.id));

  revalidatePath("/social");
  revalidatePath("/gallery");
  revalidatePath("/graphic-studio");
  return { ok: true as const };
}
