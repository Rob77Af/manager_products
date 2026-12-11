import { asc, desc } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { blogPosts, projects } from "@/db/schema";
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
  const [allProjects, allPosts] = await Promise.all([
    db.select().from(projects).orderBy(asc(projects.name)),
    db.select().from(blogPosts).orderBy(desc(blogPosts.createdAt)),
  ]);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Blog &amp; CMS</h1>
        <p className="text-sm text-zinc-400">
          Crie, revise e publique matérias consumidas pelos seus projetos via API v1.
        </p>
      </header>

      <BlogManager projects={allProjects} initialPosts={allPosts} />
    </div>
  );
}
