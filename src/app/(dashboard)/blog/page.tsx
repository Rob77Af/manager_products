import { asc, desc, eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { blogPosts, blogReports, projects } from "@/db/schema";
import { BlogManager } from "@/components/blog-manager";

export const dynamic = "force-dynamic";

export default async function BlogPage() {
  if (!isDatabaseConfigured()) {
    return (
      <div className="text-sm text-amber-300">
        Configure DATABASE_URL para acessar o Blog &amp; CMS.
      </div>
    );
  }

  const db = getDb();
  const [allProjects, allPosts, openReports] = await Promise.all([
    db.select().from(projects).orderBy(asc(projects.name)),
    db.select().from(blogPosts).orderBy(desc(blogPosts.createdAt)),
    db.select().from(blogReports).where(eq(blogReports.resolved, false)),
  ]);

  const reportCountByPostId: Record<string, number> = {};
  for (const rep of openReports) {
    reportCountByPostId[rep.blogPostId] = (reportCountByPostId[rep.blogPostId] ?? 0) + 1;
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Blog &amp; CMS</h1>
        <p className="text-sm text-zinc-400">
          Crie, revise e publique matérias consumidas pelos seus projetos via API v1.
        </p>
      </header>

      <BlogManager
        projects={allProjects}
        initialPosts={allPosts}
        reportCountByPostId={reportCountByPostId}
      />
    </div>
  );
}
