import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { FolderKanban } from "lucide-react";
import { getDb, isDatabaseConfigured } from "@/db";
import { blogPosts, curatedItems, socialPosts } from "@/db/schema";
import { getActiveProjectContext } from "@/lib/active-project";
import { getProjectMarketingState } from "@/lib/marketing";
import { collectProjectGalleryItems } from "@/lib/project-gallery";
import { getProjectSitePages } from "@/lib/site-pages";
import { MarketingManager } from "@/components/marketing/marketing-manager";
import { EmptyState } from "@/components/ui/empty-state";

export const dynamic = "force-dynamic";

export default async function MarketingPage() {
  if (!isDatabaseConfigured()) {
    return (
      <div className="text-sm text-amber-300">
        Configure DATABASE_URL para acessar Marketing &amp; Ads.
      </div>
    );
  }

  const { activeProject } = await getActiveProjectContext();
  if (!activeProject) {
    return (
      <EmptyState
        icon={<FolderKanban className="h-5 w-5" />}
        title="Nenhum projeto cadastrado"
        description="Cadastre um projeto primeiro para gerenciar campanhas, UTMs e pixels."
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
      .limit(20),
    db
      .select()
      .from(socialPosts)
      .where(eq(socialPosts.projectId, activeProject.id))
      .orderBy(desc(socialPosts.updatedAt))
      .limit(20),
    db
      .select()
      .from(curatedItems)
      .where(eq(curatedItems.projectId, activeProject.id))
      .orderBy(desc(curatedItems.updatedAt))
      .limit(20),
  ]);

  const galleryItems = collectProjectGalleryItems({
    project: activeProject,
    blogs,
    socials,
    curations,
  });

  return (
    <MarketingManager
      projectId={activeProject.id}
      projectName={activeProject.name}
      projectSlug={activeProject.slug}
      projectBaseUrl={activeProject.baseUrl}
      initialState={getProjectMarketingState(activeProject.metadata)}
      sitePages={getProjectSitePages(activeProject.metadata)}
      galleryItems={galleryItems}
    />
  );
}
