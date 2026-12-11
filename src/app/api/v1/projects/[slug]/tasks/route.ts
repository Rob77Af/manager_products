import { NextRequest, NextResponse } from "next/server";
import { and, asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { projects, tasks } from "@/db/schema";
import { authenticateApiRequest } from "@/lib/api-auth";

function resolveDateParam(dateParam: string | null): string | null {
  if (!dateParam) return null;
  const now = new Date();
  if (dateParam === "today") {
    return now.toISOString().slice(0, 10);
  }
  if (dateParam === "tomorrow") {
    now.setDate(now.getDate() + 1);
    return now.toISOString().slice(0, 10);
  }
  return /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : null;
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const auth = await authenticateApiRequest(request, "read");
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

  const dateParam = request.nextUrl.searchParams.get("date");
  const resolvedDate = resolveDateParam(dateParam);

  const conditions = [eq(tasks.projectId, project.id)];
  if (resolvedDate) {
    conditions.push(eq(tasks.scheduledDate, resolvedDate));
  }

  const items = await db
    .select({
      id: tasks.id,
      title: tasks.title,
      description: tasks.description,
      scheduledDate: tasks.scheduledDate,
      priority: tasks.priority,
      status: tasks.status,
      position: tasks.position,
    })
    .from(tasks)
    .where(and(...conditions))
    .orderBy(asc(tasks.scheduledDate), asc(tasks.position));

  return NextResponse.json({
    project: project.slug,
    date: resolvedDate ?? "all",
    total: items.length,
    tasks: items,
  });
}
