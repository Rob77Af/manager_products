import { asc, desc } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { roadmapTriage, tasks } from "@/db/schema";
import { getActiveProjectContext } from "@/lib/active-project";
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

  const { projects, activeProject } = await getActiveProjectContext();

  const db = getDb();
  const [allTasks, allTriage] = await Promise.all([
    db
      .select()
      .from(tasks)
      .orderBy(asc(tasks.scheduledDate), asc(tasks.position)),
    db
      .select()
      .from(roadmapTriage)
      .orderBy(desc(roadmapTriage.createdAt)),
  ]);

  return (
    <RoadmapManager
      projects={projects}
      activeProjectId={activeProject?.id ?? null}
      initialTasks={allTasks}
      initialTriage={allTriage}
    />
  );
}
