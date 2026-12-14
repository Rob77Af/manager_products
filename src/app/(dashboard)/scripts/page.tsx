import { desc, eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { socialPosts } from "@/db/schema";
import { getActiveProjectContext } from "@/lib/active-project";
import { isModuleEnabled } from "@/lib/project-modules";
import { ModuleDisabledNotice } from "@/components/layout/module-disabled-notice";
import { ScriptsWorkbench } from "@/components/scripts/scripts-workbench";

export const dynamic = "force-dynamic";

export default async function ScriptsPage() {
  if (!isDatabaseConfigured()) {
    return (
      <div className="text-sm text-amber-300">
        Configure DATABASE_URL para acessar Roteiros &amp; Cenas.
      </div>
    );
  }

  const { activeProject } = await getActiveProjectContext();
  if (!activeProject) {
    return (
      <div className="text-sm text-zinc-400">
        Cadastre e selecione um projeto em <strong>Projetos</strong> para acessar Roteiros &amp; Cenas.
      </div>
    );
  }

  if (!isModuleEnabled(activeProject.metadata, "scripts")) {
    return (
      <ModuleDisabledNotice
        projectName={activeProject.name}
        moduleLabel="Roteiros & Cenas"
      />
    );
  }

  const db = getDb();
  const projectScripts = await db
    .select()
    .from(socialPosts)
    .where(eq(socialPosts.projectId, activeProject.id))
    .orderBy(desc(socialPosts.updatedAt));

  return (
    <ScriptsWorkbench
      project={activeProject}
      initialScripts={projectScripts}
      studioEnabled={isModuleEnabled(activeProject.metadata, "graphic-studio")}
      socialEnabled={isModuleEnabled(activeProject.metadata, "social")}
    />
  );
}
