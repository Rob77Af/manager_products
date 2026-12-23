import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";

export async function GET() {
  const timestamp = new Date().toISOString();

  if (!isDatabaseConfigured()) {
    return NextResponse.json({
      status: "degraded",
      service: "manager-proj",
      database: "not_configured",
      timestamp,
    });
  }

  try {
    const db = getDb();
    await db.execute(sql`SELECT 1`);
    return NextResponse.json({
      status: "ok",
      service: "manager-proj",
      database: "connected",
      timestamp,
    });
  } catch (err) {
    const cause =
      err && typeof err === "object" && "cause" in err
        ? (err.cause as { code?: string; message?: string } | undefined)
        : undefined;
    return NextResponse.json(
      {
        status: "error",
        service: "manager-proj",
        database: "unreachable",
        code: cause?.code ?? null,
        error: cause?.message || (err instanceof Error ? err.message : "Database error"),
        timestamp,
      },
      { status: 503 }
    );
  }
}
