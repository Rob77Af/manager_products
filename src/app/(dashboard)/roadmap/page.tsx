import { asc, desc, eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { roadmapTriage, tasks } from "@/db/schema";
import { getActiveProjectContext } from "@/lib/active-project";
import { isModuleEnabled } from "@/lib/project-modules";
import { ModuleDisabledNotice } from "@/components/layout/module-disabled-notice";
import { RoadmapManager } from "@/components/roadmap/roadmap-manager";

export const dynamic = "force-dynamic";

export default async function RoadmapPage() {
  if (!isDatabaseConfigured()) {
    return (
      <div className="text-sm text-amber-300">
        Configure DATABASE_URL para acessar o Roadmap.
      </div>
    );
  }

  const { activeProject } = await getActiveProjectContext();
  if (!activeProject) {
    return (
      <div className="text-sm text-zinc-400">
        Cadastre e selecione um projeto em <strong>Projetos</strong> para acessar o Roadmap.
      </div>
    );
  }
  if (!isModuleEnabled(activeProject.metadata, "roadmap")) {
    return (
      <ModuleDisabledNotice
        projectName={activeProject.name}
        moduleLabel="Roadmap & Triagem"
      />
    );
  }

  const db = getDb();
  const [projectTasks, projectTriage] = await Promise.all([
    db
      .select()
      .from(tasks)
      .where(eq(tasks.projectId, activeProject.id))
      .orderBy(asc(tasks.scheduledDate), asc(tasks.position)),
    db
      .select()
      .from(roadmapTriage)
      .where(eq(roadmapTriage.projectId, activeProject.id))
      .orderBy(desc(roadmapTriage.createdAt)),
  ]);

  return (
    <RoadmapManager
      project={activeProject}
      initialTasks={projectTasks}
      initialTriage={projectTriage}
    />
  );
}
