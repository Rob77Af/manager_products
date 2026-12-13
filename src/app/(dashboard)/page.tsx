import Link from "next/link";
import { and, desc, eq, isNull } from "drizzle-orm";
import {
  Activity,
  FileText,
  FolderKanban,
  KeyRound,
  ListTodo,
  ScrollText,
  Share2,
} from "lucide-react";
import { getDb, isDatabaseConfigured } from "@/db";
import { apiKeys, auditLogs, blogPosts, socialPosts, tasks } from "@/db/schema";
import { getActiveProjectContext } from "@/lib/active-project";
import { getEnabledModules } from "@/lib/project-modules";

export const dynamic = "force-dynamic";

export default async function OverviewPage() {
  if (!isDatabaseConfigured()) {
    return (
      <div className="text-sm text-amber-300">
        Configure DATABASE_URL para acessar a Visão Geral.
      </div>
    );
  }

  const { activeProject } = await getActiveProjectContext();

  if (!activeProject) {
    return (
      <div className="space-y-6">
        <header>
          <h1 className="text-2xl font-bold tracking-tight">Bem-vindo ao manager_products</h1>
          <p className="text-sm text-zinc-400">
            Cadastre seu primeiro projeto para começar a gerenciar Roadmap, Blog, Social e API.
          </p>
        </header>
        <Link
          href="/projects"
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
        >
          <FolderKanban className="h-4 w-4" />
          Cadastrar Primeiro Projeto
        </Link>
      </div>
    );
  }

  const db = getDb();
  const [activeKeys, projectTasks, projectBlogs, projectSocials, recentLogs] =
    await Promise.all([
      db
        .select()
        .from(apiKeys)
        .where(and(eq(apiKeys.projectId, activeProject.id), isNull(apiKeys.revokedAt))),
      db.select().from(tasks).where(eq(tasks.projectId, activeProject.id)),
      db.select().from(blogPosts).where(eq(blogPosts.projectId, activeProject.id)),
      db.select().from(socialPosts).where(eq(socialPosts.projectId, activeProject.id)),
      db
        .select()
        .from(auditLogs)
        .where(eq(auditLogs.projectId, activeProject.id))
        .orderBy(desc(auditLogs.createdAt))
        .limit(8),
    ]);

  const openTasks = projectTasks.filter((t) => t.status !== "done").length;
  const publishedBlogs = projectBlogs.filter((b) => b.status === "published").length;
  const enabledModules = getEnabledModules(activeProject.metadata);

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight">{activeProject.name}</h1>
            <span className="rounded bg-zinc-800 px-2 py-0.5 text-xs font-mono text-zinc-300">
              {activeProject.slug}
            </span>
            <StatusBadge status={activeProject.status} />
          </div>
          <p className="text-sm text-zinc-400 mt-1">
            {activeProject.baseUrl} · Latência:{" "}
            {activeProject.lastLatencyMs !== null ? `${activeProject.lastLatencyMs}ms` : "—"}
          </p>
        </div>
        <Link
          href="/projects"
          className="rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-800 transition-colors"
        >
          Trocar / Gerenciar Projetos
        </Link>
      </header>

      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {enabledModules.includes("roadmap") && (
          <Link
            href="/roadmap"
            className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5 hover:border-indigo-500/40 transition-colors"
          >
            <div className="flex items-center justify-between text-zinc-400 text-sm mb-2">
              <span>Tarefas Abertas</span>
              <ListTodo className="h-4 w-4 text-indigo-400" />
            </div>
            <p className="text-3xl font-bold">{openTasks}</p>
            <p className="text-xs text-zinc-400 mt-1">{projectTasks.length} no total</p>
          </Link>
        )}

        {enabledModules.includes("blog") && (
          <Link
            href="/blog"
            className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5 hover:border-indigo-500/40 transition-colors"
          >
            <div className="flex items-center justify-between text-zinc-400 text-sm mb-2">
              <span>Blog &amp; CMS</span>
              <FileText className="h-4 w-4 text-emerald-400" />
            </div>
            <p className="text-3xl font-bold">{publishedBlogs}</p>
            <p className="text-xs text-zinc-400 mt-1">publicadas ({projectBlogs.length} total)</p>
          </Link>
        )}

        {enabledModules.includes("social") && (
          <Link
            href="/social"
            className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5 hover:border-indigo-500/40 transition-colors"
          >
            <div className="flex items-center justify-between text-zinc-400 text-sm mb-2">
              <span>Social Hub</span>
              <Share2 className="h-4 w-4 text-amber-400" />
            </div>
            <p className="text-3xl font-bold">{projectSocials.length}</p>
            <p className="text-xs text-zinc-400 mt-1">roteiros, posts e Video Kits</p>
          </Link>
        )}

        <Link
          href="/api-keys"
          className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5 hover:border-indigo-500/40 transition-colors"
        >
          <div className="flex items-center justify-between text-zinc-400 text-sm mb-2">
            <span>API Keys Ativas</span>
            <KeyRound className="h-4 w-4 text-teal-400" />
          </div>
          <p className="text-3xl font-bold">{activeKeys.length}</p>
          <p className="text-xs text-zinc-400 mt-1">Autenticação via x-api-key</p>
        </Link>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold flex items-center gap-2">
            <Activity className="h-4 w-4 text-indigo-400" />
            Atividade Recente de {activeProject.name}
          </h2>
          <Link href="/logs" className="text-xs text-indigo-400 hover:underline flex items-center gap-1">
            <ScrollText className="h-3.5 w-3.5" />
            Ver todos os logs
          </Link>
        </div>

        {recentLogs.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-800 p-6 text-center text-sm text-zinc-400">
            Nenhum evento registrado ainda para este projeto.
          </div>
        ) : (
          <div className="divide-y divide-zinc-800 rounded-xl border border-zinc-800 bg-zinc-900/40">
            {recentLogs.map((log) => (
              <div key={log.id} className="px-4 py-3 flex items-center justify-between gap-4 text-xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="rounded bg-zinc-800 px-2 py-0.5 uppercase text-[10px] text-zinc-300">
                    {log.source}
                  </span>
                  <span className="font-mono text-zinc-200 truncate">{log.action}</span>
                </div>
                <span className="text-zinc-500 shrink-0">
                  {new Date(log.createdAt).toLocaleString("pt-BR")}
                </span>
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
