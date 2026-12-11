import { NextRequest, NextResponse } from "next/server";
import { authenticateApiRequest } from "@/lib/api-auth";
import { runMorningBriefing } from "@/services/automation/morning-briefing";

function hasValidCronSecret(request: NextRequest): boolean {
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (!cronSecret) return false;
  return request.headers.get("authorization") === `Bearer ${cronSecret}`;
}

export async function POST(request: NextRequest) {
  if (!hasValidCronSecret(request)) {
    const auth = await authenticateApiRequest(request, "write");
    if (!auth.ok) return auth.response;
  }

  const report = await runMorningBriefing();
  return NextResponse.json(report, { status: 201 });
}
