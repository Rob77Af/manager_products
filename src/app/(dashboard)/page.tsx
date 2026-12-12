import Link from "next/link";
import { desc, isNull } from "drizzle-orm";
import {
  Activity,
  AlertTriangle,
  FolderKanban,
  KeyRound,
  ScrollText,
} from "lucide-react";
import { getDb, isDatabaseConfigured } from "@/db";
import { apiKeys, auditLogs, projects } from "@/db/schema";
import { DefaultProjectButton } from "@/components/default-project-button";

export const dynamic = "force-dynamic";

export default async function OverviewPage() {
  if (!isDatabaseConfigured()) {
    return (
      <div className="space-y-6">
        <header>
          <h1 className="text-2xl font-bold tracking-tight">Visão Geral</h1>
          <p className="text-sm text-zinc-400">
            Central de administração e API para os seus 4 projetos.
          </p>
        </header>

        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-6 space-y-3">
          <div className="flex items-center gap-2 text-amber-300 font-semibold">
            <AlertTriangle className="h-5 w-5" />
            Banco de dados (Supabase) ainda não configurado
          </div>
          <p className="text-sm text-zinc-300">
            Copie o arquivo <code className="rounded bg-zinc-900 px-1.5 py-0.5">.env.example</code>{" "}
            para <code className="rounded bg-zinc-900 px-1.5 py-0.5">.env.local</code>, preencha a{" "}
            <code className="rounded bg-zinc-900 px-1.5 py-0.5">DATABASE_URL</code> do seu projeto
            Supabase e execute <code className="rounded bg-zinc-900 px-1.5 py-0.5">npm run db:push</code>.
          </p>
        </div>
      </div>
    );
  }

  const db = getDb();
  const [allProjects, activeKeys, recentLogs] = await Promise.all([
    db.select().from(projects).orderBy(desc(projects.createdAt)),
    db.select().from(apiKeys).where(isNull(apiKeys.revokedAt)),
    db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(8),
  ]);

  const onlineCount = allProjects.filter((p) => p.status === "online").length;

  return (
    <div className="space-y-8">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Visão Geral</h1>
          <p className="text-sm text-zinc-400">
            Status consolidado dos seus projetos, chaves de API e eventos recentes.
          </p>
        </div>
        <Link
          href="/projects"
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 transition-colors"
        >
          Gerenciar Projetos
        </Link>
      </header>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5">
          <div className="flex items-center justify-between text-zinc-400 text-sm mb-2">
            <span>Projetos Cadastrados</span>
            <FolderKanban className="h-4 w-4 text-indigo-400" />
          </div>
          <p className="text-3xl font-bold">{allProjects.length}</p>
          <p className="text-xs text-zinc-400 mt-1">{onlineCount} online no momento</p>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5">
          <div className="flex items-center justify-between text-zinc-400 text-sm mb-2">
            <span>API Keys Ativas</span>
            <KeyRound className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="text-3xl font-bold">{activeKeys.length}</p>
          <p className="text-xs text-zinc-400 mt-1">Autenticação via header x-api-key</p>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5">
          <div className="flex items-center justify-between text-zinc-400 text-sm mb-2">
            <span>Eventos Recentes</span>
            <ScrollText className="h-4 w-4 text-amber-400" />
          </div>
          <p className="text-3xl font-bold">{recentLogs.length}</p>
          <p className="text-xs text-zinc-400 mt-1">Últimos registros de auditoria</p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <Activity className="h-4 w-4 text-indigo-400" />
          Projetos Monitorados
        </h2>

        {allProjects.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-800 p-8 text-center text-sm text-zinc-400">
            Nenhum projeto cadastrado ainda.{" "}
            <Link href="/projects" className="text-indigo-400 hover:underline">
              Cadastre seus 4 projetos aqui
            </Link>
            .
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {allProjects.map((project) => (
              <div
                key={project.id}
                className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-zinc-100">{project.name}</h3>
                    <p className="text-xs text-zinc-400 font-mono">{project.slug}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <DefaultProjectButton projectId={project.id} />
                    <StatusBadge status={project.status} />
                  </div>
                </div>
                <p className="text-xs text-zinc-400 truncate">{project.baseUrl}</p>
                <div className="flex items-center justify-between text-xs text-zinc-500 pt-2 border-t border-zinc-800/80">
                  <span>
                    Latência:{" "}
                    {project.lastLatencyMs !== null ? `${project.lastLatencyMs}ms` : "—"}
                  </span>
                  <span>
                    Último check:{" "}
                    {project.lastCheckedAt
                      ? new Date(project.lastCheckedAt).toLocaleString("pt-BR")
                      : "Nunca"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    online: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    offline: "bg-red-500/15 text-red-300 border-red-500/30",
    degraded: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    unknown: "bg-zinc-500/15 text-zinc-300 border-zinc-500/30",
  };
  return (
    <span
      className={`rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${
        styles[status] ?? styles.unknown
      }`}
    >
      {status}
    </span>
  );
}
