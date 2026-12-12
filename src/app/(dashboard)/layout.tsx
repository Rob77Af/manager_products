import { Sidebar } from "@/components/sidebar";
import { getActiveProjectContext } from "@/lib/active-project";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { projects, activeProject } = await getActiveProjectContext();

  const sidebarProjects = projects.map((p) => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    status: p.status,
  }));

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-zinc-950 text-zinc-100">
      <Sidebar projects={sidebarProjects} activeProjectId={activeProject?.id ?? null} />
      <main className="flex-1 w-full p-4 sm:p-6 md:p-8 overflow-y-auto max-w-6xl">
        {children}
      </main>
    </div>
  );
}
