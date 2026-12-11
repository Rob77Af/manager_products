import { NextRequest, NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { projects } from "@/db/schema";
import { authenticateApiRequest } from "@/lib/api-auth";

export async function GET(request: NextRequest) {
  const auth = await authenticateApiRequest(request, "read");
  if (!auth.ok) return auth.response;

  const db = getDb();
  const list = await db
    .select({
      id: projects.id,
      slug: projects.slug,
      name: projects.name,
      description: projects.description,
      baseUrl: projects.baseUrl,
      status: projects.status,
      lastLatencyMs: projects.lastLatencyMs,
      lastCheckedAt: projects.lastCheckedAt,
      isActive: projects.isActive,
    })
    .from(projects)
    .where(eq(projects.isActive, true))
    .orderBy(asc(projects.name));

  return NextResponse.json({
    callerProject: {
      id: auth.context.project.id,
      slug: auth.context.project.slug,
      name: auth.context.project.name,
    },
    projects: list,
  });
}
