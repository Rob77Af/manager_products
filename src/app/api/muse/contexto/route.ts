import { NextRequest } from "next/server";
import { isDatabaseConfigured } from "@/db";
import { museErrorJson } from "@/lib/muse/auth";
import { handleMuseContexto } from "@/lib/muse/handlers";
import { fetchMuseEditorialContext } from "@/lib/muse/repository";

export async function GET(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return museErrorJson(500, "DATABASE_URL não configurada no servidor.");
  }
  return handleMuseContexto(request, fetchMuseEditorialContext);
}
