import { desc, eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { blogPosts } from "@/db/schema";
import { getActiveProjectContext } from "@/lib/active-project";
import { getDailyLayoutConfig } from "@/lib/daily-layout";
import { isModuleEnabled } from "@/lib/project-modules";
import { ModuleDisabledNotice } from "@/components/layout/module-disabled-notice";
import { DailyLayoutWorkbench } from "@/components/daily/daily-layout-workbench";

export const dynamic = "force-dynamic";

export default async function DailyLayoutPage() {
  if (!isDatabaseConfigured()) {
    return (
      <div className="text-sm text-amber-300">
        Configure DATABASE_URL para acessar a Diagramação Daily.
      </div>
    );
  }

  const { activeProject } = await getActiveProjectContext();
  if (!activeProject) {
    return (
      <div className="text-sm text-zinc-400">
        Cadastre e selecione um projeto em <strong>Projetos</strong> para acessar a Diagramação Daily.
      </div>
    );
  }

  if (!isModuleEnabled(activeProject.metadata, "daily-layout")) {
    return (
      <ModuleDisabledNotice
        projectName={activeProject.name}
        moduleLabel="Diagramação Daily"
      />
    );
  }

  const db = getDb();
  const projectPosts = await db
    .select()
    .from(blogPosts)
    .where(eq(blogPosts.projectId, activeProject.id))
    .orderBy(desc(blogPosts.publishedAt), desc(blogPosts.createdAt));

  return (
    <DailyLayoutWorkbench
      project={activeProject}
      initialPosts={projectPosts}
      initialLayout={getDailyLayoutConfig(activeProject.metadata)}
      studioEnabled={isModuleEnabled(activeProject.metadata, "graphic-studio")}
      blogEnabled={isModuleEnabled(activeProject.metadata, "blog")}
    />
  );
}
