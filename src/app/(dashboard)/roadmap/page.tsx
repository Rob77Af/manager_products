import { asc, desc } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { projects, roadmapTriage, tasks } from "@/db/schema";
import { RoadmapManager } from "@/components/roadmap-manager";

export const dynamic = "force-dynamic";

export default async function RoadmapPage() {
  if (!isDatabaseConfigured()) {
    return (
      <div className="text-sm text-amber-300">
        Configure DATABASE_URL para acessar o Roadmap.
      </div>
    );
  }

  const db = getDb();
  const [allProjects, allTasks, allTriage] = await Promise.all([
    db.select().from(projects).orderBy(asc(projects.name)),
    db.select().from(tasks).orderBy(asc(tasks.scheduledDate), asc(tasks.position)),
    db.select().from(roadmapTriage).orderBy(desc(roadmapTriage.createdAt)),
  ]);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Roadmap &amp; Triagem</h1>
        <p className="text-sm text-zinc-400">
          Gerencie o backlog, triagem de ideias e tarefas de todos os seus projetos em um só lugar.
        </p>
      </header>

      <RoadmapManager
        projects={allProjects}
        initialTasks={allTasks}
        initialTriage={allTriage}
      />
    </div>
  );
}
