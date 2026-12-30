import { NextRequest, NextResponse } from "next/server";
import {
  authenticateMuseRequest,
  MUSE_MAX_BODY_BYTES,
  museErrorJson,
  resolveAdminBaseUrl,
  type AuthenticateMuseOptions,
} from "./auth";
import {
  formatZodIssues,
  MUSE_SCHEMA_VERSIONS,
  museImportBatchSchema,
  musePatchPautaSchema,
} from "./schemas";
import type { MuseEditorialContextBody, MuseRepository } from "./service";

type HandlerAuthOptions = Pick<AuthenticateMuseOptions, "lookupApiKey" | "touchLastUsed">;

async function readJsonBodyWithLimit(
  request: NextRequest
): Promise<
  | { ok: true; data: unknown }
  | { ok: false; response: NextResponse }
> {
  const contentType = request.headers.get("content-type")?.toLowerCase() ?? "";
  if (!contentType.includes("application/json")) {
    return {
      ok: false,
      response: museErrorJson(
        400,
        "Content-Type obrigatório: application/json."
      ),
    };
  }

  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader) {
    const declaredLength = Number(contentLengthHeader);
    if (Number.isFinite(declaredLength) && declaredLength > MUSE_MAX_BODY_BYTES) {
      return {
        ok: false,
        response: museErrorJson(
          413,
          "Payload excede o limite máximo de 1 MB."
        ),
      };
    }
  }

  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return {
      ok: false,
      response: museErrorJson(400, "Não foi possível ler o corpo da requisição."),
    };
  }

  if (Buffer.byteLength(rawText, "utf8") > MUSE_MAX_BODY_BYTES) {
    return {
      ok: false,
      response: museErrorJson(413, "Payload excede o limite máximo de 1 MB."),
    };
  }

  if (!rawText.trim()) {
    return {
      ok: false,
      response: museErrorJson(400, "Corpo JSON vazio."),
    };
  }

  try {
    const parsed = JSON.parse(rawText) as unknown;
    return { ok: true, data: parsed };
  } catch {
    return {
      ok: false,
      response: museErrorJson(400, "JSON malformado."),
    };
  }
}

export async function handleMuseHealth(
  request: NextRequest,
  authOptions: HandlerAuthOptions = {}
): Promise<NextResponse> {
  const auth = await authenticateMuseRequest(request, {
    ...authOptions,
    requiredScope: "read",
  });
  if (!auth.ok) return auth.response;

  return NextResponse.json(
    {
      ok: true,
      service: "cms",
      schema_versions: [...MUSE_SCHEMA_VERSIONS],
    },
    { status: 200 }
  );
}

export async function handleMuseImport(
  request: NextRequest,
  repo: MuseRepository,
  authOptions: HandlerAuthOptions = {}
): Promise<NextResponse> {
  const auth = await authenticateMuseRequest(request, {
    ...authOptions,
    requiredScope: "write",
  });
  if (!auth.ok) return auth.response;

  const idempotencyKey = request.headers.get("idempotency-key")?.trim() ?? "";
  if (!idempotencyKey) {
    return museErrorJson(
      400,
      "Header obrigatório ausente: Idempotency-Key."
    );
  }
  if (idempotencyKey.length > 200) {
    return museErrorJson(
      400,
      "Header Idempotency-Key excede o limite de 200 caracteres."
    );
  }

  const bodyResult = await readJsonBodyWithLimit(request);
  if (!bodyResult.ok) return bodyResult.response;

  if (!bodyResult.data || typeof bodyResult.data !== "object" || Array.isArray(bodyResult.data)) {
    return museErrorJson(422, "Payload deve ser um objeto JSON.");
  }

  const validated = museImportBatchSchema.safeParse(bodyResult.data);
  if (!validated.success) {
    return museErrorJson(
      422,
      "Payload inválido.",
      formatZodIssues(validated.error)
    );
  }

  try {
    const result = await repo.importBatch({
      idempotencyKey,
      batch: validated.data,
      rawPayload: bodyResult.data as Record<string, unknown>,
      adminBaseUrl: resolveAdminBaseUrl(request),
      projectId: auth.projectId,
    });

    return NextResponse.json(result.body, {
      status: result.httpStatus,
      headers: result.replayed ? { "X-Idempotent-Replay": "true" } : undefined,
    });
  } catch (err) {
    console.error("[muse/import] Erro interno ao importar pautas:", err);
    return museErrorJson(500, "Erro interno ao importar lote de pautas.");
  }
}

export async function handleMuseRecentes(
  request: NextRequest,
  repo: MuseRepository,
  authOptions: HandlerAuthOptions = {}
): Promise<NextResponse> {
  const auth = await authenticateMuseRequest(request, {
    ...authOptions,
    requiredScope: "read",
  });
  if (!auth.ok) return auth.response;

  const rawDays = request.nextUrl.searchParams.get("days");
  let days = 7;

  if (rawDays !== null && rawDays.trim() !== "") {
    const parsed = Number(rawDays);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 30) {
      return museErrorJson(
        400,
        "Parâmetro 'days' inválido. Informe um inteiro entre 1 e 30."
      );
    }
    days = parsed;
  }

  try {
    const pautas = await repo.listRecentPautas(days);
    return NextResponse.json({ ok: true, pautas }, { status: 200 });
  } catch (err) {
    console.error("[muse/recentes] Erro ao listar pautas recentes:", err);
    return museErrorJson(500, "Erro interno ao consultar pautas recentes.");
  }
}

export async function handleMusePatchPauta(
  request: NextRequest,
  externalId: string,
  repo: MuseRepository,
  authOptions: HandlerAuthOptions = {}
): Promise<NextResponse> {
  const auth = await authenticateMuseRequest(request, {
    ...authOptions,
    requiredScope: "write",
  });
  if (!auth.ok) return auth.response;

  const cleanExternalId = externalId?.trim();
  if (!cleanExternalId || cleanExternalId.length > 160) {
    return museErrorJson(400, "external_id inválido.");
  }

  const bodyResult = await readJsonBodyWithLimit(request);
  if (!bodyResult.ok) return bodyResult.response;

  if (!bodyResult.data || typeof bodyResult.data !== "object" || Array.isArray(bodyResult.data)) {
    return museErrorJson(422, "Payload deve ser um objeto JSON.");
  }

  const validated = musePatchPautaSchema.safeParse(bodyResult.data);
  if (!validated.success) {
    return museErrorJson(
      422,
      "Payload inválido.",
      formatZodIssues(validated.error)
    );
  }

  try {
    const outcome = await repo.patchPautaByExternalId(cleanExternalId, validated.data);
    if (!outcome.ok) {
      return museErrorJson(outcome.status, outcome.error);
    }
    return NextResponse.json(outcome, { status: 200 });
  } catch (err) {
    console.error("[muse/patch] Erro ao atualizar pauta:", err);
    return museErrorJson(500, "Erro interno ao atualizar pauta.");
  }
}

export async function handleMuseContexto(
  request: NextRequest,
  loadContext: (projectSlug?: string | null) => Promise<MuseEditorialContextBody>,
  authOptions: HandlerAuthOptions = {}
): Promise<NextResponse> {
  const auth = await authenticateMuseRequest(request, {
    ...authOptions,
    requiredScope: "read",
  });
  if (!auth.ok) return auth.response;

  try {
    const projectSlug = request.nextUrl.searchParams.get("project") ?? auth.projectSlug;
    const context = await loadContext(projectSlug);
    return NextResponse.json(context, { status: 200 });
  } catch (err) {
    console.error("[muse/contexto] Erro ao consultar contexto editorial:", err);
    return museErrorJson(500, "Erro interno ao consultar contexto do blog.");
  }
}
