import { desc } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { projects } from "@/db/schema";
import { ProjectsManager } from "@/components/projects-manager";

export default async function ProjectsPage() {
  const list = isDatabaseConfigured()
    ? await getDb().select().from(projects).orderBy(desc(projects.createdAt))
    : [];

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Projetos</h1>
        <p className="text-sm text-zinc-400">
          Cadastre e monitore a conectividade dos seus 4 projetos.
        </p>
      </header>
      <ProjectsManager initialProjects={list} />
    </div>
  );
}
