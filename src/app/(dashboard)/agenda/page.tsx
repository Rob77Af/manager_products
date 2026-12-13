import { desc, eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { workAgendaEntries } from "@/db/schema";
import { getActiveProjectContext } from "@/lib/active-project";
import { isModuleEnabled } from "@/lib/project-modules";
import { ModuleDisabledNotice } from "@/components/module-disabled-notice";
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

  const { activeProject } = await getActiveProjectContext();
  if (!activeProject) {
    return (
      <div className="text-sm text-zinc-400">
        Cadastre e selecione um projeto em <strong>Projetos</strong> para acessar a Agenda.
      </div>
    );
  }
  if (!isModuleEnabled(activeProject.metadata, "agenda")) {
    return (
      <ModuleDisabledNotice
        projectName={activeProject.name}
        moduleLabel="Agenda de Trabalho"
      />
    );
  }

  const db = getDb();
  const entries = await db
    .select()
    .from(workAgendaEntries)
    .where(eq(workAgendaEntries.projectId, activeProject.id))
    .orderBy(desc(workAgendaEntries.workDate));

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">
          Agenda de Trabalho · {activeProject.name}
        </h1>
        <p className="text-sm text-zinc-400">
          Diário de entregas, commits e notas operacionais do projeto ativo.
        </p>
      </header>

      <AgendaManager projects={[activeProject]} initialEntries={entries} />
    </div>
  );
}
