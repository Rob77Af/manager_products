import { NextRequest, NextResponse } from "next/server";
import { authenticateApiRequest } from "@/lib/api-auth";
import { runScheduledSocialPublishing } from "@/services/social/publisher";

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

  const summary = await runScheduledSocialPublishing();
  return NextResponse.json(summary);
}
