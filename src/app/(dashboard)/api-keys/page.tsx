import { desc, eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { apiKeys, projects } from "@/db/schema";
import { ApiKeysManager } from "@/components/api-keys-manager";

export default async function ApiKeysPage() {
  if (!isDatabaseConfigured()) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold tracking-tight">API Keys</h1>
        <p className="text-sm text-zinc-400">
          Configure a variável DATABASE_URL no .env.local para gerenciar API Keys.
        </p>
      </div>
    );
  }

  const db = getDb();
  const [projectsList, keysRows] = await Promise.all([
    db.select().from(projects).orderBy(desc(projects.createdAt)),
    db
      .select({
        apiKey: apiKeys,
        projectName: projects.name,
      })
      .from(apiKeys)
      .innerJoin(projects, eq(apiKeys.projectId, projects.id))
      .orderBy(desc(apiKeys.createdAt)),
  ]);

  const initialKeys = keysRows.map((row) => ({
    ...row.apiKey,
    projectName: row.projectName,
  }));

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">API Keys</h1>
        <p className="text-sm text-zinc-400">
          Gere e revogue chaves de acesso para autenticação entre os 4 projetos e o ManagerProj.
        </p>
      </header>
      <ApiKeysManager projectsList={projectsList} initialKeys={initialKeys} />
    </div>
  );
}
