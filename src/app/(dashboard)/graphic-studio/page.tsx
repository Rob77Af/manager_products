import { desc, eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { blogPosts, curatedItems, socialPosts } from "@/db/schema";
import { getActiveProjectContext } from "@/lib/active-project";
import { isModuleEnabled } from "@/lib/project-modules";
import {
  buildEnglishVisualPrompt,
  extractEditorialImageContext,
} from "@/lib/media/image-utils";
import {
  collectProjectGalleryItems,
  type ProjectGalleryItem,
} from "@/lib/project-gallery";
import { ModuleDisabledNotice } from "@/components/layout/module-disabled-notice";
import type { OutputAspectRatio } from "@/components/studio/graphic-style-workbench";
import type { PendingImageNeed } from "@/components/studio/studio-image-queue";
import { GraphicStudioWorkspace } from "@/components/studio/graphic-studio-workspace";

export const dynamic = "force-dynamic";

function resolveSocialAspect(platform: string, format: string): {
  aspectRatio: OutputAspectRatio;
  platformLabel: string;
} {
  if (format === "short" || format === "reel" || platform === "tiktok") {
    return {
      aspectRatio: "9:16",
      platformLabel: platform === "tiktok" ? "TikTok" : "Reels/Shorts",
    };
  }
  if (platform === "youtube" && format === "video") {
    return { aspectRatio: "16:9", platformLabel: "YouTube" };
  }
  if (platform === "instagram" && format === "carousel") {
    return { aspectRatio: "4:5", platformLabel: "Instagram" };
  }
  return { aspectRatio: "1:1", platformLabel: platform.toUpperCase() };
}

export default async function GraphicStudioPage({
  searchParams,
}: {
  searchParams: Promise<{ focus?: string; galleryId?: string }>;
}) {
  const { focus, galleryId } = await searchParams;
  const pendingItems: PendingImageNeed[] = [];
  let activeProjectId: string | undefined;
  let activeProjectName: string | undefined;
  let galleryItems: ProjectGalleryItem[] = [];
  let initialStageImage: string | undefined;

  if (isDatabaseConfigured()) {
    const { activeProject } = await getActiveProjectContext();
    if (activeProject) {
      activeProjectId = activeProject.id;
      activeProjectName = activeProject.name;
      if (!isModuleEnabled(activeProject.metadata, "graphic-studio")) {
        return (
          <ModuleDisabledNotice
            projectName={activeProject.name}
            moduleLabel="Estúdio Gráfico"
          />
        );
      }
      const blogEnabled = isModuleEnabled(activeProject.metadata, "blog");
      const socialEnabled = isModuleEnabled(activeProject.metadata, "social");
      const scriptsEnabled = isModuleEnabled(activeProject.metadata, "scripts");
      const db = getDb();
      const [posts, socials, curations] = await Promise.all([
        blogEnabled
          ? db
              .select()
              .from(blogPosts)
              .where(eq(blogPosts.projectId, activeProject.id))
              .orderBy(desc(blogPosts.createdAt))
              .limit(20)
          : Promise.resolve([]),
        socialEnabled || scriptsEnabled
          ? db
              .select()
              .from(socialPosts)
              .where(eq(socialPosts.projectId, activeProject.id))
              .orderBy(desc(socialPosts.createdAt))
              .limit(20)
          : Promise.resolve([]),
        db
          .select()
          .from(curatedItems)
          .where(eq(curatedItems.projectId, activeProject.id))
          .orderBy(desc(curatedItems.updatedAt))
          .limit(20),
      ]);

      galleryItems = collectProjectGalleryItems({
        project: activeProject,
        blogs: posts,
        socials,
        curations,
      });

      if (galleryId) {
        const found = galleryItems.find((item) => item.id === galleryId);
        if (found) {
          initialStageImage = found.imageUrl;
        }
      }

      for (const post of posts.slice(0, 12)) {
        if (!post.coverImageUrl || focus === `blog-${post.id}`) {
          const ctx = extractEditorialImageContext({
            primaryKeyword: post.primaryKeyword ?? undefined,
            secondaryKeywords: post.secondaryKeywords ?? undefined,
            title: post.title,
            deck: post.deck,
            contentMd: post.contentMd,
            category: post.category,
            isLandscape: true,
          });
          pendingItems.push({
            id: `blog-${post.id}`,
            source: "blog",
            targetType: "blog",
            targetPostId: post.id,
            platformLabel: "Blog",
            aspectRatio: "16:9",
            label: post.title,
            prompt: buildEnglishVisualPrompt({
              primaryKeyword: post.primaryKeyword ?? undefined,
              secondaryKeywords: post.secondaryKeywords ?? undefined,
              title: post.title,
              deck: post.deck,
              contentMd: post.contentMd,
              category: post.category,
              aspectRatio: "16:9",
            }),
            searchQuery: ctx.searchQuery,
            searchSuggestions: ctx.searchSuggestions,
            contextSummary: ctx.contextSummary,
          });
        }
      }

      for (const social of socials.slice(0, 10)) {
        if (Array.isArray(social.scenesJson)) {
          const { aspectRatio, platformLabel } = resolveSocialAspect(
            social.platform,
            social.format
          );
          social.scenesJson.forEach((scene, idx) => {
            const itemId = `social-${social.id}-${idx}`;
            if (!scene.imageDataUrl || focus === itemId) {
              const ctx = extractEditorialImageContext({
                imageSearchQuery: scene.imageSearchQuery,
                visualPrompt: scene.visualPrompt,
                title: `${social.title} ${scene.onScreenText || ""}`,
                deck: scene.narration,
              });
              pendingItems.push({
                id: itemId,
                source: "social",
                targetType: "social_scene",
                targetPostId: social.id,
                sceneIndex: idx,
                platformLabel,
                aspectRatio,
                label: `${social.title.slice(0, 42)} · Cena ${idx + 1}`,
                prompt: buildEnglishVisualPrompt({
                  visualPrompt: scene.visualPrompt,
                  title: `${social.title} ${scene.onScreenText || ""}`,
                  deck: scene.narration,
                  aspectRatio,
                }),
                searchQuery: ctx.searchQuery,
                searchSuggestions: ctx.searchSuggestions,
                contextSummary: ctx.contextSummary,
              });
            }
          });
        }
      }
    }
  }

  return (
    <GraphicStudioWorkspace
      projectId={activeProjectId}
      projectName={activeProjectName}
      initialItems={pendingItems.slice(0, 18)}
      initialFocusId={focus}
      galleryItems={galleryItems.slice(0, 36)}
      initialStageImage={initialStageImage}
    />
  );
}
