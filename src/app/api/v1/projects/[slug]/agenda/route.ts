import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { projects, workAgendaEntries } from "@/db/schema";
import { authenticateApiRequest } from "@/lib/api-auth";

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

  const entries = await db
    .select()
    .from(workAgendaEntries)
    .where(eq(workAgendaEntries.projectId, project.id))
    .orderBy(desc(workAgendaEntries.workDate))
    .limit(370);

  return NextResponse.json({ project: project.slug, total: entries.length, entries });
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
  const workDate =
    typeof body?.work_date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.work_date)
      ? body.work_date
      : new Date().toISOString().slice(0, 10);
  const title =
    typeof body?.title === "string" && body.title.trim()
      ? body.title.trim().slice(0, 200)
      : `Registro de ${workDate}`;
  const commits = Array.isArray(body?.commits) ? body.commits : [];

  const [existing] = await db
    .select()
    .from(workAgendaEntries)
    .where(and(eq(workAgendaEntries.projectId, project.id), eq(workAgendaEntries.workDate, workDate)))
    .limit(1);

  const values = {
    projectId: project.id,
    workDate,
    title,
    summary: typeof body?.summary === "string" ? body.summary.trim() : "",
    commits,
    commitsCount: typeof body?.commits_count === "number" ? body.commits_count : commits.length,
    gitStatus: typeof body?.git_status === "string" ? body.git_status.trim() : "clean",
    notes: typeof body?.notes === "string" ? body.notes.trim() : "",
    source: body?.source === "automation" ? "automation" : "manual",
    updatedAt: new Date(),
  };

  if (existing) {
    const [updated] = await db
      .update(workAgendaEntries)
      .set(values)
      .where(eq(workAgendaEntries.id, existing.id))
      .returning();
    return NextResponse.json({ entry: updated });
  }

  const [created] = await db.insert(workAgendaEntries).values(values).returning();
  return NextResponse.json({ entry: created }, { status: 201 });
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

  await db
    .delete(workAgendaEntries)
    .where(and(eq(workAgendaEntries.id, id), eq(workAgendaEntries.projectId, project.id)));

  return NextResponse.json({ deleted: true, id });
}
