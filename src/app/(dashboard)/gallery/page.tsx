import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { FolderKanban } from "lucide-react";
import { getDb, isDatabaseConfigured } from "@/db";
import { blogPosts, curatedItems, socialPosts } from "@/db/schema";
import { getActiveProjectContext } from "@/lib/active-project";
import {
  collectProjectGalleryItems,
  getProjectHomeBackgroundUrl,
} from "@/lib/project-gallery";
import { isModuleEnabled } from "@/lib/project-modules";
import { ProjectGalleryManager } from "@/components/gallery/project-gallery-manager";
import { EmptyState } from "@/components/ui/empty-state";

export const dynamic = "force-dynamic";

export default async function GalleryPage() {
  if (!isDatabaseConfigured()) {
    return (
      <div className="text-sm text-amber-300">
        Configure DATABASE_URL para acessar a Galeria de Imagens.
      </div>
    );
  }

  const { activeProject } = await getActiveProjectContext();
  if (!activeProject) {
    return (
      <EmptyState
        icon={<FolderKanban className="h-5 w-5" />}
        title="Nenhum projeto cadastrado"
        description="Cadastre um projeto primeiro para gerenciar sua galeria de imagens."
        action={
          <Link
            href="/projects"
            className="bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
          >
            Ir para Projetos
          </Link>
        }
      />
    );
  }

  const db = getDb();
  const [blogs, socials, curations] = await Promise.all([
    db
      .select()
      .from(blogPosts)
      .where(eq(blogPosts.projectId, activeProject.id))
      .orderBy(desc(blogPosts.updatedAt))
      .limit(50),
    db
      .select()
      .from(socialPosts)
      .where(eq(socialPosts.projectId, activeProject.id))
      .orderBy(desc(socialPosts.updatedAt))
      .limit(50),
    db
      .select()
      .from(curatedItems)
      .where(eq(curatedItems.projectId, activeProject.id))
      .orderBy(desc(curatedItems.updatedAt))
      .limit(50),
  ]);

  const galleryItems = collectProjectGalleryItems({
    project: activeProject,
    blogs,
    socials,
    curations,
  });

  const blogTargets = blogs.map((b) => ({
    id: b.id,
    title: b.title,
    status: b.status,
  }));

  const socialTargets = socials
    .filter((s) => Array.isArray(s.scenesJson) && s.scenesJson.length > 0)
    .map((s) => ({
      id: s.id,
      title: s.title,
      platform: s.platform,
      scenesCount: s.scenesJson.length,
    }));

  return (
    <ProjectGalleryManager
      project={activeProject}
      initialItems={galleryItems}
      initialHomeBackgroundUrl={getProjectHomeBackgroundUrl(activeProject.metadata)}
      blogTargets={blogTargets}
      socialTargets={socialTargets}
      studioEnabled={isModuleEnabled(activeProject.metadata, "graphic-studio")}
    />
  );
}
