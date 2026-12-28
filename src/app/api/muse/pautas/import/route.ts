import { NextRequest } from "next/server";
import { isDatabaseConfigured } from "@/db";
import { museErrorJson } from "@/lib/muse/auth";
import { handleMuseImport } from "@/lib/muse/handlers";
import { createDrizzleMuseRepository } from "@/lib/muse/repository";

export async function POST(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return museErrorJson(500, "DATABASE_URL não configurada no servidor.");
  }
  return handleMuseImport(request, createDrizzleMuseRepository());
}
