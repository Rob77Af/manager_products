import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { projects } from "@/db/schema";
import { authenticateApiRequest } from "@/lib/api-auth";
import { runAndPersistHealthCheck } from "@/services/connectors/base-connector";
import { getConnectorForProject } from "@/services/connectors/registry";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const auth = await authenticateApiRequest(request, "write");
  if (!auth.ok) return auth.response;

  const { slug } = await context.params;
  const db = getDb();
  const [project] = await db
    .select()
    .from(projects)
    .where(eq(projects.slug, slug))
    .limit(1);

  if (!project) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  const connector = getConnectorForProject(project);
  const result = await runAndPersistHealthCheck(project, connector);

  return NextResponse.json({
    project: {
      id: project.id,
      slug: project.slug,
      name: project.name,
    },
    health: result,
  });
}
