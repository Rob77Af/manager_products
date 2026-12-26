import { desc } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { workAgendaEntries } from "@/db/schema";
import { getActiveProjectContext } from "@/lib/active-project";
import { AgendaManager } from "@/components/agenda/agenda-manager";

export const dynamic = "force-dynamic";

export default async function AgendaPage() {
  if (!isDatabaseConfigured()) {
    return (
      <div className="text-sm text-amber-300">
        Configure DATABASE_URL para acessar a Agenda de Trabalho.
      </div>
    );
  }

  const { projects, activeProject } = await getActiveProjectContext();

  const db = getDb();
  const entries = await db
    .select()
    .from(workAgendaEntries)
    .orderBy(desc(workAgendaEntries.workDate), desc(workAgendaEntries.updatedAt));

  return (
    <AgendaManager
      projects={projects}
      activeProjectId={activeProject?.id ?? null}
      initialEntries={entries}
    />
  );
}
