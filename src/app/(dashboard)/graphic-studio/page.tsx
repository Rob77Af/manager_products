import { desc, eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { blogPosts, socialPosts } from "@/db/schema";
import { getActiveProjectContext } from "@/lib/active-project";
import GraphicStyleWorkbench from "@/components/graphic-style-workbench";
import { StudioImageQueue, type PendingImageNeed } from "@/components/studio-image-queue";

export const dynamic = "force-dynamic";

export default async function GraphicStudioPage() {
  const pendingItems: PendingImageNeed[] = [];

  if (isDatabaseConfigured()) {
    const { activeProject } = await getActiveProjectContext();
    if (activeProject) {
      const db = getDb();
      const [posts, socials] = await Promise.all([
        db
          .select()
          .from(blogPosts)
          .where(eq(blogPosts.projectId, activeProject.id))
          .orderBy(desc(blogPosts.createdAt))
          .limit(12),
        db
          .select()
          .from(socialPosts)
          .where(eq(socialPosts.projectId, activeProject.id))
          .orderBy(desc(socialPosts.createdAt))
          .limit(10),
      ]);

      for (const post of posts) {
        if (!post.coverImageUrl) {
          pendingItems.push({
            id: `blog-${post.id}`,
            source: "blog",
            label: post.title,
            prompt: `Editorial Formula 1 broadcast noir photography, dark dramatic lighting, subtle gold accents, zero text: ${post.title}. ${post.deck}`.trim(),
            searchQuery: `${post.title} F1 Formula 1 high resolution photo`,
          });
        }
      }

      for (const social of socials) {
        if (Array.isArray(social.scenesJson)) {
          social.scenesJson.forEach((scene, idx) => {
            if (!scene.imageDataUrl) {
              pendingItems.push({
                id: `social-${social.id}-${idx}`,
                source: "social",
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

  return (
    <div className="space-y-4">
      <StudioImageQueue items={pendingItems.slice(0, 18)} />
      <GraphicStyleWorkbench className="!min-h-[78vh] lg:!h-[calc(100vh-140px)] rounded-xl border border-zinc-800 overflow-hidden" />
    </div>
  );
}
