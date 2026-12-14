import { and, desc, eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { blogPosts, blogReports } from "@/db/schema";
import { getActiveProjectContext } from "@/lib/active-project";
import { isModuleEnabled } from "@/lib/project-modules";
import { ModuleDisabledNotice } from "@/components/layout/module-disabled-notice";
import { BlogManager } from "@/components/blog/blog-manager";

export const dynamic = "force-dynamic";

export default async function BlogPage() {
  if (!isDatabaseConfigured()) {
    return (
      <div className="text-sm text-amber-300">
        Configure DATABASE_URL para acessar o Blog &amp; CMS.
      </div>
    );
  }

  const { activeProject } = await getActiveProjectContext();
  if (!activeProject) {
    return (
      <div className="text-sm text-zinc-400">
        Cadastre e selecione um projeto em <strong>Projetos</strong> para acessar o Blog &amp; CMS.
      </div>
    );
  }
  if (!isModuleEnabled(activeProject.metadata, "blog")) {
    return (
      <ModuleDisabledNotice
        projectName={activeProject.name}
        moduleLabel="Blog & CMS"
      />
    );
  }

  const db = getDb();
  const [projectPosts, openReports] = await Promise.all([
    db
      .select()
      .from(blogPosts)
      .where(eq(blogPosts.projectId, activeProject.id))
      .orderBy(desc(blogPosts.createdAt)),
    db
      .select()
      .from(blogReports)
      .where(and(eq(blogReports.projectId, activeProject.id), eq(blogReports.resolved, false))),
  ]);

  const reportCountByPostId: Record<string, number> = {};
  for (const rep of openReports) {
    reportCountByPostId[rep.blogPostId] = (reportCountByPostId[rep.blogPostId] ?? 0) + 1;
  }

  return (
    <BlogManager
      project={activeProject}
      initialPosts={projectPosts}
      reportCountByPostId={reportCountByPostId}
      studioEnabled={isModuleEnabled(activeProject.metadata, "graphic-studio")}
      socialEnabled={isModuleEnabled(activeProject.metadata, "social")}
      dailyLayoutEnabled={isModuleEnabled(activeProject.metadata, "daily-layout")}
    />
  );
}
