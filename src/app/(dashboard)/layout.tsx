import { AlertTriangle } from "lucide-react";
import { Sidebar } from "@/components/layout/sidebar";
import { AiConsumptionBanner } from "@/components/layout/ai-consumption-banner";
import { getActiveProjectContext } from "@/lib/active-project";
import { getWeeklyAiSummary } from "@/lib/ai-metrics";
import { getProjectQuickLinks } from "@/lib/project-links";
import { getEnabledModules } from "@/lib/project-modules";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let dbErrorMessage: string | null = null;
  let projects: Awaited<ReturnType<typeof getActiveProjectContext>>["projects"] = [];
  let activeProject: Awaited<ReturnType<typeof getActiveProjectContext>>["activeProject"] = null;
  let aiSummary: Awaited<ReturnType<typeof getWeeklyAiSummary>> | null = null;

  try {
    const ctx = await getActiveProjectContext();
    projects = ctx.projects;
    activeProject = ctx.activeProject;
    aiSummary = await getWeeklyAiSummary(activeProject?.id ?? null);
  } catch (err) {
    const raw = err instanceof Error ? err.message : "Erro ao conectar no banco de dados.";
    const causeMsg =
      err && typeof err === "object" && "cause" in err && err.cause instanceof Error
        ? err.cause.message
        : "";
    const combined = `${raw} ${causeMsg}`.toLowerCase();
    if (combined.includes("exceeded the quota") || combined.includes("53000")) {
      dbErrorMessage =
        "A cota do banco de dados PostgreSQL foi excedida (erro 53000). Verifique seu plano/cota no painel do provedor do banco (ex.: Neon) ou troque a DATABASE_URL na Vercel.";
    } else {
      dbErrorMessage =
        "Não foi possível conectar ao banco de dados PostgreSQL no momento. Verifique o status em /api/v1/health.";
    }
  }

  if (dbErrorMessage) {
    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center p-6">
        <div className="max-w-lg w-full border border-amber-500/40 bg-zinc-900/70 p-6 space-y-4">
          <div className="flex items-center gap-3 text-amber-400">
            <AlertTriangle className="h-6 w-6 shrink-0" />
            <h1 className="text-base font-semibold text-zinc-100">
              Banco de Dados Indisponível
            </h1>
          </div>
          <p className="text-xs text-zinc-200 leading-relaxed">{dbErrorMessage}</p>
          <div className="flex items-center justify-between pt-2 border-t border-zinc-800 text-[11px] text-zinc-400">
            <a
              href="/api/v1/health"
              target="_blank"
              rel="noopener noreferrer"
              className="text-amber-300 hover:underline"
            >
              Ver diagnóstico (/api/v1/health)
            </a>
            <a
              href="/"
              className="bg-amber-400 px-3 py-1.5 font-semibold text-zinc-950 hover:bg-amber-300"
            >
              Recarregar
            </a>
          </div>
        </div>
      </div>
    );
  }

  const sidebarProjects = projects.map((p) => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    status: p.status,
    baseUrl: p.baseUrl,
    quickLinks: getProjectQuickLinks(p),
    enabledModules: getEnabledModules(p.metadata),
  }));

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-zinc-950 text-zinc-100">
      <Sidebar projects={sidebarProjects} activeProjectId={activeProject?.id ?? null} />
      <main className="flex-1 min-w-0 w-full p-4 sm:p-6 lg:p-8 overflow-y-auto">
        <div className="max-w-[1440px] mx-auto w-full">
          {aiSummary && (
            <AiConsumptionBanner summary={aiSummary} projectName={activeProject?.name} />
          )}
          {children}
        </div>
      </main>
    </div>
  );
}
