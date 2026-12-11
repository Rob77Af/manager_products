import { asc, desc } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { projects, workAgendaEntries } from "@/db/schema";
import { AgendaManager } from "@/components/agenda-manager";

export const dynamic = "force-dynamic";

export default async function AgendaPage() {
  if (!isDatabaseConfigured()) {
    return (
      <div className="text-sm text-amber-300">
        Configure DATABASE_URL para acessar a Agenda de Trabalho.
      </div>
    );
  }

  const db = getDb();
  const [allProjects, allEntries] = await Promise.all([
    db.select().from(projects).orderBy(asc(projects.name)),
    db.select().from(workAgendaEntries).orderBy(desc(workAgendaEntries.workDate)),
  ]);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Agenda de Trabalho</h1>
        <p className="text-sm text-zinc-400">
          Diário unificado de entregas, commits e notas operacionais de todos os seus projetos.
        </p>
      </header>

      <AgendaManager projects={allProjects} initialEntries={allEntries} />
    </div>
  );
}
