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
    return NextResponse.json(
      {
        status: "error",
        service: "manager-proj",
        database: "unreachable",
        error: err instanceof Error ? err.message : "Database error",
        timestamp,
      },
      { status: 503 }
    );
  }
}
