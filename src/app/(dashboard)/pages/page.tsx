import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { FolderKanban } from "lucide-react";
import { getDb, isDatabaseConfigured } from "@/db";
import { blogPosts, curatedItems, socialPosts } from "@/db/schema";
import { getActiveProjectContext } from "@/lib/active-project";
import { collectProjectGalleryItems } from "@/lib/project-gallery";
import { getProjectSitePages } from "@/lib/site-pages";
import { SitePagesManager } from "@/components/pages/site-pages-manager";
import { EmptyState } from "@/components/ui/empty-state";

export const dynamic = "force-dynamic";

export default async function SitePagesPage() {
  if (!isDatabaseConfigured()) {
    return (
      <div className="text-sm text-amber-300">
        Configure DATABASE_URL para acessar o Editor de Páginas.
      </div>
    );
  }

  const { activeProject } = await getActiveProjectContext();
  if (!activeProject) {
    return (
      <EmptyState
        icon={<FolderKanban className="h-5 w-5" />}
        title="Nenhum projeto cadastrado"
        description="Cadastre um projeto primeiro para gerenciar o layout das páginas."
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
      .limit(30),
    db
      .select()
      .from(socialPosts)
      .where(eq(socialPosts.projectId, activeProject.id))
      .orderBy(desc(socialPosts.updatedAt))
      .limit(30),
    db
      .select()
      .from(curatedItems)
      .where(eq(curatedItems.projectId, activeProject.id))
      .orderBy(desc(curatedItems.updatedAt))
      .limit(30),
  ]);

  const galleryItems = collectProjectGalleryItems({
    project: activeProject,
    blogs,
    socials,
    curations,
  });

  const initialPages = getProjectSitePages(activeProject.metadata);

  return (
    <SitePagesManager
      projectId={activeProject.id}
      projectName={activeProject.name}
      projectSlug={activeProject.slug}
      projectBaseUrl={activeProject.baseUrl}
      initialPages={initialPages}
      galleryItems={galleryItems}
    />
  );
}
