import { desc, eq } from "drizzle-orm";
import { ScrollText } from "lucide-react";
import { getDb, isDatabaseConfigured } from "@/db";
import { auditLogs, projects } from "@/db/schema";
import { getActiveProjectContext } from "@/lib/active-project";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { EmptyState } from "@/components/ui/empty-state";

export const dynamic = "force-dynamic";

export default async function LogsPage() {
  if (!isDatabaseConfigured()) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold tracking-tight">Logs &amp; Eventos</h1>
        <p className="text-sm text-zinc-400">
          Configure a variável DATABASE_URL no .env.local para visualizar os logs.
        </p>
      </div>
    );
  }

  const { activeProject } = await getActiveProjectContext();
  if (!activeProject) {
    return (
      <div className="text-sm text-zinc-400">
        Cadastre e selecione um projeto em <strong>Projetos</strong> para visualizar logs.
      </div>
    );
  }

  const db = getDb();
  const logs = await db
    .select({
      log: auditLogs,
      projectName: projects.name,
    })
    .from(auditLogs)
    .leftJoin(projects, eq(auditLogs.projectId, projects.id))
    .where(eq(auditLogs.projectId, activeProject.id))
    .orderBy(desc(auditLogs.createdAt))
    .limit(50);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Logs & Eventos"
        description={`Histórico das últimas 50 ações administrativas, health checks e eventos de ${activeProject.name}.`}
        projectBadge={{
          name: activeProject.name,
          slug: activeProject.slug,
          status: activeProject.status,
        }}
      />

      {logs.length === 0 ? (
        <EmptyState
          icon={<ScrollText className="h-5 w-5" />}
          title="Nenhum evento registrado"
          description="As chamadas da API e ações executadas neste projeto aparecerão aqui."
        />
      ) : (
        <div className="overflow-x-auto border border-zinc-800 bg-zinc-900/30">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-900/80 text-xs uppercase text-zinc-400 border-b border-zinc-800">
              <tr>
                <th className="px-4 py-3">Data</th>
                <th className="px-4 py-3">Origem</th>
                <th className="px-4 py-3">Ação</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {logs.map(({ log }) => (
                <tr key={log.id} className="hover:bg-zinc-900/40">
                  <td className="px-4 py-3 text-xs text-zinc-400 whitespace-nowrap">
                    {new Date(log.createdAt).toLocaleString("pt-BR")}
                  </td>
                  <td className="px-4 py-3">
                    <span className="bg-zinc-800 px-2 py-0.5 text-[10px] font-semibold uppercase text-zinc-300">
                      {log.source}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-zinc-200">{log.action}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={log.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
