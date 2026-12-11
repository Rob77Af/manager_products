import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { auditLogs } from "@/db/schema";
import { authenticateApiRequest } from "@/lib/api-auth";

const eventSchema = z.object({
  action: z.string().min(1).max(120),
  status: z.string().min(1).max(40).default("ok"),
  payload: z.record(z.string(), z.unknown()).optional().default({}),
});

export async function POST(request: NextRequest) {
  const auth = await authenticateApiRequest(request, "write");
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = eventSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid event payload.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const db = getDb();
  const [inserted] = await db
    .insert(auditLogs)
    .values({
      projectId: auth.context.project.id,
      source: "api",
      action: parsed.data.action,
      status: parsed.data.status,
      payload: parsed.data.payload,
    })
    .returning();

  return NextResponse.json(
    {
      ok: true,
      event: inserted,
    },
    { status: 201 }
  );
}
