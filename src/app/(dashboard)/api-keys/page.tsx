import { desc, eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { apiKeys, projects } from "@/db/schema";
import { getActiveProjectContext } from "@/lib/active-project";
import { ApiKeysManager } from "@/components/api-keys-manager";

export const dynamic = "force-dynamic";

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

  const { activeProject } = await getActiveProjectContext();
  if (!activeProject) {
    return (
      <div className="text-sm text-zinc-400">
        Cadastre e selecione um projeto em <strong>Projetos</strong> para gerenciar API Keys.
      </div>
    );
  }

  const db = getDb();
  const keysRows = await db
    .select({
      apiKey: apiKeys,
      projectName: projects.name,
    })
    .from(apiKeys)
    .innerJoin(projects, eq(apiKeys.projectId, projects.id))
    .where(eq(apiKeys.projectId, activeProject.id))
    .orderBy(desc(apiKeys.createdAt));

  const initialKeys = keysRows.map((row) => ({
    ...row.apiKey,
    projectName: row.projectName,
  }));

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">
          API Keys · {activeProject.name}
        </h1>
        <p className="text-sm text-zinc-400">
          Chaves de acesso exclusivas para autenticação de {activeProject.name} com o Manager Products.
        </p>
      </header>
      <ApiKeysManager projectsList={[activeProject]} initialKeys={initialKeys} />
    </div>
  );
}
