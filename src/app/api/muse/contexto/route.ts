import { NextRequest, NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/db";
import { authenticateMuseRequest, museErrorJson } from "@/lib/muse/auth";
import { fetchMuseEditorialContext } from "@/lib/muse/repository";

export async function GET(request: NextRequest) {
  const auth = await authenticateMuseRequest(request, { requiredScope: "read" });
  if (!auth.ok) return auth.response;

  if (!isDatabaseConfigured()) {
    return museErrorJson(500, "DATABASE_URL não configurada no servidor.");
  }

  try {
    const projectSlug = request.nextUrl.searchParams.get("project") ?? auth.projectSlug;
    const context = await fetchMuseEditorialContext(projectSlug);
    return NextResponse.json(context, { status: 200 });
  } catch (err) {
    console.error("[muse/contexto] Erro ao consultar contexto editorial:", err);
    return museErrorJson(500, "Erro interno ao consultar contexto do blog.");
  }
}
