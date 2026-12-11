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

  const body = await request.json().catch(() => null);
  const title = typeof body?.title === "string" ? body.title.trim().slice(0, 200) : "";
  if (!title) {
    return NextResponse.json({ error: "title is required." }, { status: 400 });
  }

  const scheduledDate =
    typeof body?.scheduledDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.scheduledDate)
      ? body.scheduledDate
      : new Date().toISOString().slice(0, 10);
  const priority =
    body?.priority === "low" || body?.priority === "high" ? body.priority : "medium";
  const status =
    body?.status === "in_progress" || body?.status === "done" ? body.status : "todo";

  const [created] = await db
    .insert(tasks)
    .values({
      projectId: project.id,
      title,
      description: typeof body?.description === "string" ? body.description.trim() : null,
      scheduledDate,
      priority,
      status,
    })
    .returning();

  return NextResponse.json({ task: created }, { status: 201 });
}

export async function PATCH(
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

  const body = await request.json().catch(() => null);
  const id = typeof body?.id === "string" ? body.id : "";
  if (!id) {
    return NextResponse.json({ error: "id is required." }, { status: 400 });
  }

  const updates: Partial<typeof tasks.$inferInsert> = { updatedAt: new Date() };
  if (typeof body?.title === "string" && body.title.trim()) updates.title = body.title.trim();
  if (typeof body?.description === "string") updates.description = body.description.trim();
  if (body?.status === "todo" || body?.status === "in_progress" || body?.status === "done") {
    updates.status = body.status;
  }
  if (body?.priority === "low" || body?.priority === "medium" || body?.priority === "high") {
    updates.priority = body.priority;
  }

  const [updated] = await db
    .update(tasks)
    .set(updates)
    .where(and(eq(tasks.id, id), eq(tasks.projectId, project.id)))
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "Task not found." }, { status: 404 });
  }

  return NextResponse.json({ task: updated });
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const auth = await authenticateApiRequest(request, "write");
  if (!auth.ok) return auth.response;

  const { slug } = await context.params;
  const id = request.nextUrl.searchParams.get("id")?.trim();
  if (!id) {
    return NextResponse.json({ error: "id query param is required." }, { status: 400 });
  }

  const db = getDb();
  const [project] = await db
    .select()
    .from(projects)
    .where(eq(projects.slug, slug))
    .limit(1);

  if (!project) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  await db.delete(tasks).where(and(eq(tasks.id, id), eq(tasks.projectId, project.id)));
  return NextResponse.json({ deleted: true, id });
}
