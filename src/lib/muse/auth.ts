import { createHash, timingSafeEqual } from "crypto";
import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { getDb, isDatabaseConfigured } from "@/db";
import { apiKeys, projects } from "@/db/schema";
import { hashApiKey } from "@/lib/api-key";
import { checkMuseRateLimit } from "./rate-limit";

export const MUSE_MAX_BODY_BYTES = 1_048_576; // 1 MB

export type MuseRequiredScope = "read" | "write";

export interface MuseApiKeyRecord {
  id: string;
  keyHash: string;
  scopes: string[];
  revokedAt: Date | null;
  expiresAt: Date | null;
  projectId: string;
  projectSlug: string;
  projectIsActive: boolean;
}

export type MuseApiKeyLookup = (
  keyHash: string
) => Promise<MuseApiKeyRecord | null>;

export interface AuthenticateMuseOptions {
  requiredScope?: MuseRequiredScope;
  lookupApiKey?: MuseApiKeyLookup;
  touchLastUsed?: (apiKeyId: string) => void;
}

export function museErrorJson(
  status: number,
  error: string,
  details?: unknown[],
  headers?: Record<string, string>
): NextResponse {
  const body: { ok: false; error: string; details?: unknown[] } = {
    ok: false,
    error,
  };
  if (details && details.length > 0) {
    body.details = details;
  }
  return NextResponse.json(body, { status, headers });
}

/**
 * Constant-time token comparison using SHA-256 digests so that differing
 * string lengths never leak timing or throw RangeError in timingSafeEqual.
 */
export function verifyMuseBearerToken(provided: string, expected: string): boolean {
  if (!provided || !expected) return false;
  const providedDigest = createHash("sha256").update(provided, "utf8").digest();
  const expectedDigest = createHash("sha256").update(expected, "utf8").digest();
  return timingSafeEqual(providedDigest, expectedDigest);
}

function verifyHexHashConstantTime(a: string, b: string): boolean {
  if (!a || !b) return false;
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

function extractClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "unknown";
}

function isHttpsInProduction(request: NextRequest): boolean {
  if (process.env.NODE_ENV !== "production") return true;

  const host = request.headers.get("host") ?? request.nextUrl.host ?? "";
  if (host.startsWith("localhost") || host.startsWith("127.0.0.1")) {
    return true;
  }

  const forwardedProto = request.headers.get("x-forwarded-proto");
  if (forwardedProto) {
    const proto = forwardedProto.split(",")[0]?.trim().toLowerCase();
    return proto === "https";
  }

  return request.nextUrl.protocol === "https:";
}

async function lookupCmsApiKeyInDb(
  keyHash: string
): Promise<MuseApiKeyRecord | null> {
  if (!isDatabaseConfigured()) {
    return null;
  }

  const db = getDb();
  const rows = await db
    .select({
      id: apiKeys.id,
      keyHash: apiKeys.keyHash,
      scopes: apiKeys.scopes,
      revokedAt: apiKeys.revokedAt,
      expiresAt: apiKeys.expiresAt,
      projectId: projects.id,
      projectSlug: projects.slug,
      projectIsActive: projects.isActive,
    })
    .from(apiKeys)
    .innerJoin(projects, eq(apiKeys.projectId, projects.id))
    .where(eq(apiKeys.keyHash, keyHash))
    .limit(1);

  return rows[0] ?? null;
}

function touchCmsApiKeyLastUsedInDb(apiKeyId: string) {
  if (!isDatabaseConfigured()) return;
  const db = getDb();
  db.update(apiKeys)
    .set({ lastUsedAt: new Date() })
    .where(eq(apiKeys.id, apiKeyId))
    .catch((err) => console.error("[muse/auth] Failed to update api_keys.lastUsedAt:", err));
}

export type MuseAuthResult =
  | {
      ok: true;
      clientIp: string;
      authMethod: "env_token" | "api_key";
      apiKeyId?: string;
      projectId: string | null;
      projectSlug: string | null;
    }
  | { ok: false; response: NextResponse };

export async function authenticateMuseRequest(
  request: NextRequest,
  options: AuthenticateMuseOptions = {}
): Promise<MuseAuthResult> {
  if (!isHttpsInProduction(request)) {
    return {
      ok: false,
      response: museErrorJson(
        403,
        "HTTPS é obrigatório em produção para endpoints /api/muse/*."
      ),
    };
  }

  const clientIp = extractClientIp(request);
  const rate = checkMuseRateLimit(clientIp);
  if (!rate.allowed) {
    return {
      ok: false,
      response: museErrorJson(
        429,
        "Limite de requisições excedido (60 req/min por IP).",
        undefined,
        {
          "Retry-After": String(rate.retryAfterSeconds),
          "X-RateLimit-Limit": String(rate.limit),
          "X-RateLimit-Remaining": "0",
        }
      ),
    };
  }

  const authHeader = request.headers.get("authorization");
  if (!authHeader || !authHeader.toLowerCase().startsWith("bearer ")) {
    return {
      ok: false,
      response: museErrorJson(
        401,
        "Autenticação obrigatória. Envie Authorization: Bearer <token>."
      ),
    };
  }

  const providedToken = authHeader.slice(7).trim();
  if (!providedToken) {
    return {
      ok: false,
      response: museErrorJson(401, "Token Bearer vazio ou inválido."),
    };
  }

  // 1. Optional static env token (MUSE_API_TOKEN)
  const expectedEnvToken = process.env.MUSE_API_TOKEN?.trim();
  if (expectedEnvToken && verifyMuseBearerToken(providedToken, expectedEnvToken)) {
    return {
      ok: true,
      clientIp,
      authMethod: "env_token",
      projectId: null,
      projectSlug: null,
    };
  }

  // 2. Internal CMS API keys (api_keys table, hashed with SHA-256)
  const lookup = options.lookupApiKey ?? lookupCmsApiKeyInDb;
  const keyHash = hashApiKey(providedToken);

  let match: MuseApiKeyRecord | null = null;
  try {
    match = await lookup(keyHash);
  } catch (err) {
    console.error("[muse/auth] Erro ao validar API key:", err);
    return {
      ok: false,
      response: museErrorJson(500, "Erro interno ao validar credenciais."),
    };
  }

  if (!match || !verifyHexHashConstantTime(keyHash, match.keyHash)) {
    return {
      ok: false,
      response: museErrorJson(401, "Token inválido."),
    };
  }

  if (match.revokedAt) {
    return {
      ok: false,
      response: museErrorJson(401, "API key revogada."),
    };
  }

  if (match.expiresAt && match.expiresAt.getTime() < Date.now()) {
    return {
      ok: false,
      response: museErrorJson(401, "API key expirada."),
    };
  }

  if (!match.projectIsActive) {
    return {
      ok: false,
      response: museErrorJson(
        403,
        "Projeto associado a esta API key está inativo."
      ),
    };
  }

  const requiredScope = options.requiredScope;
  if (
    requiredScope &&
    !match.scopes.includes(requiredScope) &&
    !match.scopes.includes("*")
  ) {
    return {
      ok: false,
      response: museErrorJson(
        403,
        `API key não possui o escopo obrigatório: ${requiredScope}.`
      ),
    };
  }

  const touch = options.touchLastUsed ?? touchCmsApiKeyLastUsedInDb;
  touch(match.id);

  return {
    ok: true,
    clientIp,
    authMethod: "api_key",
    apiKeyId: match.id,
    projectId: match.projectId,
    projectSlug: match.projectSlug,
  };
}

export function resolveAdminBaseUrl(request: NextRequest): string {
  const configured = process.env.MUSE_ADMIN_BASE_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  if (forwardedHost) {
    const proto = forwardedProto || "https";
    return `${proto}://${forwardedHost}`.replace(/\/+$/, "");
  }
  return request.nextUrl.origin.replace(/\/+$/, "");
}
