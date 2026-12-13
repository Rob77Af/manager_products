import { desc, eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { socialConnections, socialPosts } from "@/db/schema";
import { getActiveProjectContext } from "@/lib/active-project";
import { isModuleEnabled } from "@/lib/project-modules";
import { ModuleDisabledNotice } from "@/components/module-disabled-notice";
import { SocialManager } from "@/components/social-manager";
import { SocialConnectionsPanel } from "@/components/social-connections-panel";

export const dynamic = "force-dynamic";

export default async function SocialPage() {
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
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">
          Social Hub · {activeProject.name}
        </h1>
        <p className="text-sm text-zinc-400">
          Roteiros, Video Kits, legendas e agendamentos exclusivos do projeto ativo.
        </p>
      </header>

      <SocialConnectionsPanel
        projectId={activeProject.id}
        connections={projectConnections}
      />

      <SocialManager projects={[activeProject]} initialPosts={projectSocialPosts} />
    </div>
  );
}
