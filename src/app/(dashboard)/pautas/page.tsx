import { asc, desc } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { museAuthors, musePautas } from "@/db/schema";
import { getActiveProjectContext } from "@/lib/active-project";
import { PautasManager } from "@/components/pautas/pautas-manager";

export const dynamic = "force-dynamic";

export default async function PautasPage() {
  if (!isDatabaseConfigured()) {
    return (
      <div className="text-sm text-amber-300">
        Configure DATABASE_URL para acessar as Pautas Muse.
      </div>
    );
  }

  const db = getDb();
  const [{ activeProject }, pautas, authors] = await Promise.all([
    getActiveProjectContext(),
    db
      .select()
      .from(musePautas)
      .orderBy(desc(musePautas.generatedAt), desc(musePautas.createdAt))
      .limit(200),
    db.select().from(museAuthors).orderBy(asc(museAuthors.slug)),
  ]);

  return (
    <PautasManager
      initialPautas={pautas}
      initialAuthors={authors}
      activeProject={activeProject}
    />
  );
}
