import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { projects, roadmapTriage, tasks } from "@/db/schema";
import { authenticateApiRequest } from "@/lib/api-auth";
import { classifyRequestWithFreeAI } from "@/lib/ai/triage-classifier.server";
import { applyTagToTitle, parseTaggedTitle } from "@/lib/roadmap-tags";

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

  const items = await db
    .select()
    .from(roadmapTriage)
    .where(eq(roadmapTriage.projectId, project.id))
    .orderBy(desc(roadmapTriage.createdAt));

  return NextResponse.json({ project: project.slug, total: items.length, items });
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

  const priority =
    body?.priority === "low" || body?.priority === "high" ? body.priority : "medium";
  const notes = typeof body?.notes === "string" ? body.notes.trim() : null;

  let taggedTitle = title;
  if (!parseTaggedTitle(title).tag) {
    const classification = await classifyRequestWithFreeAI({
      title,
      details: notes,
    });
    taggedTitle = applyTagToTitle(title, classification.tag.id);
  }

  const [created] = await db
    .insert(roadmapTriage)
    .values({
      projectId: project.id,
      title: taggedTitle,
      notes,
      priority,
    })
    .returning();

  return NextResponse.json({ item: created }, { status: 201 });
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
  const action = body?.action;
  if (!id) {
    return NextResponse.json({ error: "id is required." }, { status: 400 });
  }

  const [existing] = await db
    .select()
    .from(roadmapTriage)
    .where(and(eq(roadmapTriage.id, id), eq(roadmapTriage.projectId, project.id)))
    .limit(1);

  if (!existing) {
    return NextResponse.json({ error: "Triage item not found." }, { status: 404 });
  }

  if (action === "promote") {
    const scheduledDate =
      typeof body?.scheduledDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.scheduledDate)
        ? body.scheduledDate
        : new Date().toISOString().slice(0, 10);

    const [createdTask] = await db
      .insert(tasks)
      .values({
        projectId: project.id,
        title: existing.title,
        description: existing.notes,
        scheduledDate,
        priority: existing.priority,
        status: "todo",
      })
      .returning();

    const [updated] = await db
      .update(roadmapTriage)
      .set({ status: "promoted", promotedTaskId: createdTask.id, updatedAt: new Date() })
      .where(eq(roadmapTriage.id, existing.id))
      .returning();

    return NextResponse.json({ item: updated, task: createdTask });
  }

  const [updated] = await db
    .update(roadmapTriage)
    .set({ status: "dismissed", updatedAt: new Date() })
    .where(eq(roadmapTriage.id, existing.id))
    .returning();

  return NextResponse.json({ item: updated });
}
