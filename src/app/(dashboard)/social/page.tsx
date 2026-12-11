import { asc, desc } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { projects, socialPosts } from "@/db/schema";
import { SocialManager } from "@/components/social-manager";

export const dynamic = "force-dynamic";

export default async function SocialPage() {
  if (!isDatabaseConfigured()) {
    return (
      <div className="text-sm text-amber-300">
        Configure DATABASE_URL para acessar o Social Hub.
      </div>
    );
  }

  const db = getDb();
  const [allProjects, allPosts] = await Promise.all([
    db.select().from(projects).orderBy(asc(projects.name)),
    db.select().from(socialPosts).orderBy(desc(socialPosts.createdAt)),
  ]);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Social Hub</h1>
        <p className="text-sm text-zinc-400">
          Administre roteiros, legendas e agendamentos para YouTube, TikTok, Instagram e X.
        </p>
      </header>

      <SocialManager projects={allProjects} initialPosts={allPosts} />
    </div>
  );
}
