import { cookies } from "next/headers";
import { asc } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { projects, type Project } from "@/db/schema";

export const ACTIVE_PROJECT_COOKIE = "mp_active_project";

export async function getActiveProjectContext(): Promise<{
  projects: Project[];
  activeProject: Project | null;
}> {
  if (!isDatabaseConfigured()) {
    return { projects: [], activeProject: null };
  }

  const db = getDb();
  const allProjects = await db.select().from(projects).orderBy(asc(projects.name));
  if (allProjects.length === 0) {
    return { projects: [], activeProject: null };
  }

  const cookieStore = await cookies();
  const savedId = cookieStore.get(ACTIVE_PROJECT_COOKIE)?.value;
  const activeProject = allProjects.find((p) => p.id === savedId) ?? allProjects[0];

  return { projects: allProjects, activeProject };
}
