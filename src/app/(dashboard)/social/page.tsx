import { desc, eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { socialPosts } from "@/db/schema";
import { getActiveProjectContext } from "@/lib/active-project";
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

  const { activeProject } = await getActiveProjectContext();
  if (!activeProject) {
    return (
      <div className="text-sm text-zinc-400">
        Cadastre e selecione um projeto em <strong>Projetos</strong> para acessar o Social Hub.
      </div>
    );
  }

  const db = getDb();
  const projectSocialPosts = await db
    .select()
    .from(socialPosts)
    .where(eq(socialPosts.projectId, activeProject.id))
    .orderBy(desc(socialPosts.createdAt));

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">
          Social Hub · {activeProject.name}
        </h1>
        <p className="text-sm text-zinc-400">
          Roteiros, Video Kits, legendas e agendamentos exclusivos do projeto ativo.
        </p>
      </header>

      <SocialManager projects={[activeProject]} initialPosts={projectSocialPosts} />
    </div>
  );
}
