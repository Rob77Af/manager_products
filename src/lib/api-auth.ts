import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { apiKeys, projects, type ApiKey, type Project } from "@/db/schema";
import { hashApiKey } from "./api-key";

export interface AuthenticatedApiContext {
  apiKey: ApiKey;
  project: Project;
}

export type ApiAuthResult =
  | { ok: true; context: AuthenticatedApiContext }
  | { ok: false; response: NextResponse };

function extractRawKey(request: NextRequest): string | null {
  const headerKey = request.headers.get("x-api-key");
  if (headerKey && headerKey.trim().length > 0) {
    return headerKey.trim();
  }

  const authHeader = request.headers.get("authorization");
  if (authHeader?.toLowerCase().startsWith("bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token.length > 0) return token;
  }

  return null;
}

export async function authenticateApiRequest(
  request: NextRequest,
  requiredScope?: string
): Promise<ApiAuthResult> {
  if (!isDatabaseConfigured()) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Database is not configured on the server." },
        { status: 503 }
      ),
    };
  }

  const rawKey = extractRawKey(request);
  if (!rawKey) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Missing API key. Provide x-api-key or Authorization: Bearer <key>." },
        { status: 401 }
      ),
    };
  }

  const keyHash = hashApiKey(rawKey);
  const db = getDb();

  const rows = await db
    .select({
      apiKey: apiKeys,
      project: projects,
    })
    .from(apiKeys)
    .innerJoin(projects, eq(apiKeys.projectId, projects.id))
    .where(eq(apiKeys.keyHash, keyHash))
    .limit(1);

  const match = rows[0];
  if (!match) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Invalid API key." }, { status: 401 }),
    };
  }

  const { apiKey, project } = match;

  if (apiKey.revokedAt) {
    return {
      ok: false,
      response: NextResponse.json({ error: "API key has been revoked." }, { status: 401 }),
    };
  }

  if (apiKey.expiresAt && apiKey.expiresAt.getTime() < Date.now()) {
    return {
      ok: false,
      response: NextResponse.json({ error: "API key has expired." }, { status: 401 }),
    };
  }

  if (!project.isActive) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Project associated with this API key is inactive." },
        { status: 403 }
      ),
    };
  }

  if (requiredScope && !apiKey.scopes.includes(requiredScope) && !apiKey.scopes.includes("*")) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: `Missing required scope: ${requiredScope}` },
        { status: 403 }
      ),
    };
  }

  // Update lastUsedAt asynchronously without blocking the response
  db.update(apiKeys)
    .set({ lastUsedAt: new Date() })
    .where(eq(apiKeys.id, apiKey.id))
    .catch((err) => console.error("Failed to update api_keys.lastUsedAt:", err));

  return {
    ok: true,
    context: { apiKey, project },
  };
}
