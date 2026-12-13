import { getActiveProjectContext } from "@/lib/active-project";
import { ProjectsManager } from "@/components/projects/projects-manager";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const { projects, activeProject } = await getActiveProjectContext();

  return (
    <ProjectsManager
      initialProjects={projects}
      activeProjectId={activeProject?.id ?? null}
    />
  );
}
