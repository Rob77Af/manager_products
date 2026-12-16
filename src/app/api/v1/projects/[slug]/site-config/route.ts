import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { projects } from "@/db/schema";
import { authenticateApiRequest } from "@/lib/api-auth";
import { getDailyLayoutConfig } from "@/lib/daily-layout";
import { getProjectHomeBackgroundUrl } from "@/lib/project-gallery";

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

  return NextResponse.json({
    project: project.slug,
    home_background_image_url: getProjectHomeBackgroundUrl(project.metadata),
    daily_layout: getDailyLayoutConfig(project.metadata),
    updated_at: project.updatedAt.toISOString(),
  });
}

function isValidBackgroundUrl(value: string): boolean {
  if (value.length > 2048) return false;
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const auth = await authenticateApiRequest(request, "write");
  if (!auth.ok) return auth.response;

  const { slug } = await context.params;
  const body = (await request.json().catch(() => null)) as
    | { home_background_image_url?: unknown }
    | null;

  if (!body || typeof body !== "object" || !("home_background_image_url" in body)) {
    return NextResponse.json(
      { error: "Campo obrigatório ausente: home_background_image_url." },
      { status: 400 }
    );
  }

  const rawValue = body.home_background_image_url;
  let normalizedUrl: string | null = null;

  if (rawValue === null || rawValue === "") {
    normalizedUrl = null;
  } else if (typeof rawValue === "string") {
    const trimmed = rawValue.trim();
    if (!trimmed) {
      normalizedUrl = null;
    } else if (!isValidBackgroundUrl(trimmed)) {
      return NextResponse.json(
        { error: "URL de background inválida. Use https://, http:// ou caminho relativo /..." },
        { status: 400 }
      );
    } else {
      normalizedUrl = trimmed;
    }
  } else {
    return NextResponse.json(
      { error: "home_background_image_url deve ser string ou null." },
      { status: 400 }
    );
  }

  const db = getDb();
  const [project] = await db
    .select()
    .from(projects)
    .where(eq(projects.slug, slug))
    .limit(1);

  if (!project) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  const existingMetadata =
    project.metadata && typeof project.metadata === "object" ? project.metadata : {};
  const nextMetadata: Record<string, unknown> = {
    ...existingMetadata,
    homeBackgroundImageUrl: normalizedUrl,
  };
  const now = new Date();

  await db
    .update(projects)
    .set({
      metadata: nextMetadata,
      updatedAt: now,
    })
    .where(eq(projects.id, project.id));

  return NextResponse.json({
    project: project.slug,
    home_background_image_url: getProjectHomeBackgroundUrl(nextMetadata),
    daily_layout: getDailyLayoutConfig(nextMetadata),
    updated_at: now.toISOString(),
  });
}
