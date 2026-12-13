import { desc, eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { blogPosts, socialPosts } from "@/db/schema";
import { getActiveProjectContext } from "@/lib/active-project";
import { isModuleEnabled } from "@/lib/project-modules";
import { ModuleDisabledNotice } from "@/components/module-disabled-notice";
import type { OutputAspectRatio } from "@/components/graphic-style-workbench";
import type { PendingImageNeed } from "@/components/studio-image-queue";
import { GraphicStudioWorkspace } from "@/components/graphic-studio-workspace";

export const dynamic = "force-dynamic";

function resolveSocialAspect(platform: string, format: string): {
  aspectRatio: OutputAspectRatio;
  platformLabel: string;
} {
  if (format === "short" || format === "reel" || platform === "tiktok") {
    return { aspectRatio: "9:16", platformLabel: platform === "tiktok" ? "TikTok" : "Reels/Shorts" };
  }
  if (platform === "youtube" && format === "video") {
    return { aspectRatio: "16:9", platformLabel: "YouTube" };
  }
  if (platform === "instagram" && format === "carousel") {
    return { aspectRatio: "4:5", platformLabel: "Instagram" };
  }
  return { aspectRatio: "1:1", platformLabel: platform.toUpperCase() };
}

export default async function GraphicStudioPage() {
  const pendingItems: PendingImageNeed[] = [];

  if (isDatabaseConfigured()) {
    const { activeProject } = await getActiveProjectContext();
    if (activeProject) {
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
      const db = getDb();
      const [posts, socials] = await Promise.all([
        blogEnabled
          ? db
              .select()
              .from(blogPosts)
              .where(eq(blogPosts.projectId, activeProject.id))
              .orderBy(desc(blogPosts.createdAt))
              .limit(12)
          : Promise.resolve([]),
        socialEnabled
          ? db
              .select()
              .from(socialPosts)
              .where(eq(socialPosts.projectId, activeProject.id))
              .orderBy(desc(socialPosts.createdAt))
              .limit(10)
          : Promise.resolve([]),
      ]);

      for (const post of posts) {
        if (!post.coverImageUrl) {
          pendingItems.push({
            id: `blog-${post.id}`,
            source: "blog",
            targetType: "blog",
            targetPostId: post.id,
            platformLabel: "Blog",
            aspectRatio: "16:9",
            label: post.title,
            prompt: `Editorial Formula 1 broadcast noir photography, horizontal 16:9, dark dramatic lighting, subtle gold accents, zero text: ${post.title}. ${post.deck}`.trim(),
            searchQuery: `${post.title} Formula 1 F1 landscape photo`,
          });
        }
      }

      for (const social of socials) {
        if (Array.isArray(social.scenesJson)) {
          const { aspectRatio, platformLabel } = resolveSocialAspect(
            social.platform,
            social.format
          );
          social.scenesJson.forEach((scene, idx) => {
            if (!scene.imageDataUrl) {
              pendingItems.push({
                id: `social-${social.id}-${idx}`,
                source: "social",
                targetType: "social_scene",
                targetPostId: social.id,
                sceneIndex: idx,
                platformLabel,
                aspectRatio,
                label: `${social.title.slice(0, 42)} · Cena ${idx + 1}`,
                prompt: scene.visualPrompt || scene.narration,
                searchQuery: `${scene.onScreenText || scene.narration.slice(0, 60)} Formula 1 F1`,
              });
            }
          });
        }
      }
    }
  }

  return <GraphicStudioWorkspace initialItems={pendingItems.slice(0, 18)} />;
}
