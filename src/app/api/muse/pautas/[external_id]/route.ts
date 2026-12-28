import { NextRequest } from "next/server";
import { isDatabaseConfigured } from "@/db";
import { museErrorJson } from "@/lib/muse/auth";
import { handleMusePatchPauta } from "@/lib/muse/handlers";
import { createDrizzleMuseRepository } from "@/lib/muse/repository";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ external_id: string }> }
) {
  if (!isDatabaseConfigured()) {
    return museErrorJson(500, "DATABASE_URL não configurada no servidor.");
  }
  const { external_id } = await context.params;
  return handleMusePatchPauta(request, decodeURIComponent(external_id), createDrizzleMuseRepository());
}
