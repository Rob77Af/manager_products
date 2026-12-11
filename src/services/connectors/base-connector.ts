import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { auditLogs, projects, type Project } from "@/db/schema";

export interface HealthCheckResult {
  status: "online" | "offline" | "degraded";
  httpStatus: number | null;
  latencyMs: number;
  error?: string;
}

export class BaseProjectConnector {
  protected readonly timeoutMs: number;

  constructor(
    protected readonly project: Project,
    options?: { timeoutMs?: number }
  ) {
    this.timeoutMs = options?.timeoutMs ?? 8000;
  }

  protected buildUrl(path: string): string {
    const base = this.project.baseUrl.replace(/\/+$/, "");
    const cleanPath = path.startsWith("/") ? path : `/${path}`;
    return `${base}${cleanPath}`;
  }

  async request<T = unknown>(
    path: string,
    init?: RequestInit
  ): Promise<{ ok: boolean; status: number; data: T | null; latencyMs: number }> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    const startedAt = Date.now();

    try {
      const response = await fetch(this.buildUrl(path), {
        ...init,
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          "X-ManagerProj-Source": "manager-proj",
          ...(init?.headers ?? {}),
        },
        cache: "no-store",
      });

      const latencyMs = Date.now() - startedAt;
      let data: T | null = null;
      const contentType = response.headers.get("content-type") ?? "";
      if (contentType.includes("application/json")) {
        data = (await response.json().catch(() => null)) as T | null;
      }

      return { ok: response.ok, status: response.status, data, latencyMs };
    } finally {
      clearTimeout(timer);
    }
  }

  async checkHealth(): Promise<HealthCheckResult> {
    const startedAt = Date.now();
    try {
      const res = await this.request(this.project.healthEndpoint || "/api/health", {
        method: "GET",
      });

      const status: HealthCheckResult["status"] = res.ok
        ? "online"
        : res.status >= 500
          ? "offline"
          : "degraded";

      return {
        status,
        httpStatus: res.status,
        latencyMs: res.latencyMs,
      };
    } catch (err) {
      return {
        status: "offline",
        httpStatus: null,
        latencyMs: Date.now() - startedAt,
        error: err instanceof Error ? err.message : "Unknown connection error",
      };
    }
  }
}

export async function runAndPersistHealthCheck(
  project: Project,
  connector: BaseProjectConnector
): Promise<HealthCheckResult> {
  const result = await connector.checkHealth();
  const db = getDb();
  const now = new Date();

  await db
    .update(projects)
    .set({
      status: result.status,
      lastLatencyMs: result.latencyMs,
      lastCheckedAt: now,
      updatedAt: now,
    })
    .where(eq(projects.id, project.id));

  await db.insert(auditLogs).values({
    projectId: project.id,
    source: "connector",
    action: "health_check",
    status: result.status,
    payload: {
      url: `${project.baseUrl.replace(/\/+$/, "")}${project.healthEndpoint}`,
      httpStatus: result.httpStatus,
      latencyMs: result.latencyMs,
      error: result.error ?? null,
    },
  });

  return result;
}
