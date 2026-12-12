import { getActiveProjectContext } from "@/lib/active-project";
import { ProjectsManager } from "@/components/projects-manager";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const { projects, activeProject } = await getActiveProjectContext();

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Projetos</h1>
        <p className="text-sm text-zinc-400">
          Selecione em qual projeto você deseja entrar — todas as ferramentas do painel serão filtradas por ele.
        </p>
      </header>
      <ProjectsManager
        initialProjects={projects}
        activeProjectId={activeProject?.id ?? null}
      />
    </div>
  );
}
