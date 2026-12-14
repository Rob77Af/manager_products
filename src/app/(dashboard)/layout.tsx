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
  const { projects, activeProject } = await getActiveProjectContext();
  const aiSummary = await getWeeklyAiSummary(activeProject?.id ?? null);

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
          <AiConsumptionBanner summary={aiSummary} projectName={activeProject?.name} />
          {children}
        </div>
      </main>
    </div>
  );
}
