import { desc, eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { socialConnections, socialPosts } from "@/db/schema";
import { getActiveProjectContext } from "@/lib/active-project";
import { isModuleEnabled } from "@/lib/project-modules";
import { ModuleDisabledNotice } from "@/components/layout/module-disabled-notice";
import { SocialManager } from "@/components/social/social-manager";

export const dynamic = "force-dynamic";

export default async function SocialPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;

  if (!isDatabaseConfigured()) {
    return (
      <div className="text-sm text-amber-300">
        Configure DATABASE_URL para acessar o Social Hub.
      </div>
    );
  }

  const { activeProject } = await getActiveProjectContext();
  if (!activeProject) {
    return (
      <div className="text-sm text-zinc-400">
        Cadastre e selecione um projeto em <strong>Projetos</strong> para acessar o Social Hub.
      </div>
    );
  }
  if (!isModuleEnabled(activeProject.metadata, "social")) {
    return (
      <ModuleDisabledNotice
        projectName={activeProject.name}
        moduleLabel="Social Hub"
      />
    );
  }

  const db = getDb();
  const [projectSocialPosts, projectConnections] = await Promise.all([
    db
      .select()
      .from(socialPosts)
      .where(eq(socialPosts.projectId, activeProject.id))
      .orderBy(desc(socialPosts.createdAt)),
    db
      .select()
      .from(socialConnections)
      .where(eq(socialConnections.projectId, activeProject.id)),
  ]);

  return (
    <SocialManager
      project={activeProject}
      initialPosts={projectSocialPosts}
      initialConnections={projectConnections}
      studioEnabled={isModuleEnabled(activeProject.metadata, "graphic-studio")}
      initialTab={
        tab === "connections"
          ? "connections"
          : tab === "brand-kit"
            ? "brand-kit"
            : "queue"
      }
    />
  );
}
