import { desc, eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { auditLogs, projects } from "@/db/schema";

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

  const db = getDb();
  const logs = await db
    .select({
      log: auditLogs,
      projectName: projects.name,
    })
    .from(auditLogs)
    .leftJoin(projects, eq(auditLogs.projectId, projects.id))
    .orderBy(desc(auditLogs.createdAt))
    .limit(50);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Logs &amp; Eventos</h1>
        <p className="text-sm text-zinc-400">
          Histórico das últimas 50 ações administrativas, health checks e eventos recebidos via API.
        </p>
      </header>

      {logs.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-800 p-8 text-center text-sm text-zinc-400">
          Nenhum evento registrado ainda.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-zinc-800">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-900/80 text-xs uppercase text-zinc-400 border-b border-zinc-800">
              <tr>
                <th className="px-4 py-3">Data</th>
                <th className="px-4 py-3">Projeto</th>
                <th className="px-4 py-3">Origem</th>
                <th className="px-4 py-3">Ação</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Payload</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/80 bg-zinc-950">
              {logs.map(({ log, projectName }) => (
                <tr key={log.id} className="hover:bg-zinc-900/40">
                  <td className="px-4 py-3 text-xs text-zinc-400 whitespace-nowrap">
                    {new Date(log.createdAt).toLocaleString("pt-BR")}
                  </td>
                  <td className="px-4 py-3 text-xs font-medium text-zinc-200">
                    {projectName ?? "Sistema"}
                  </td>
                  <td className="px-4 py-3 text-xs font-mono text-indigo-300">{log.source}</td>
                  <td className="px-4 py-3 text-xs font-mono text-zinc-200">{log.action}</td>
                  <td className="px-4 py-3 text-xs capitalize text-zinc-300">{log.status}</td>
                  <td className="px-4 py-3 text-xs font-mono text-zinc-400 max-w-xs truncate">
                    {JSON.stringify(log.payload)}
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
