import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  auditLogs,
  blogPosts,
  blogReports,
  projects,
  tasks,
  workAgendaEntries,
} from "@/db/schema";
import { runAndPersistHealthCheck } from "@/services/connectors/base-connector";
import { getConnectorForProject } from "@/services/connectors/registry";

interface GitHubCommitSummary {
  hash: string;
  message: string;
}

async function fetchRecentGithubCommits(repoFullName: string): Promise<GitHubCommitSummary[]> {
  const token = process.env.GITHUB_READ_TOKEN?.trim();
  if (!repoFullName || !token) return [];

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  try {
    const res = await fetch(
      `https://api.github.com/repos/${repoFullName}/commits?since=${encodeURIComponent(since)}&per_page=15`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/vnd.github+json",
          "User-Agent": "ManagerProductsMorningBriefing/1.0",
        },
        cache: "no-store",
      }
    );
    if (!res.ok) return [];
    const data = (await res.json()) as Array<{
      sha?: string;
      commit?: { message?: string };
    }>;
    return data.map((c) => ({
      hash: (c.sha ?? "").slice(0, 7) || "commit",
      message: (c.commit?.message ?? "").split("\n")[0].slice(0, 180),
    }));
  } catch {
    return [];
  }
}

export interface ProjectBriefingResult {
  slug: string;
  name: string;
  status: string;
  latencyMs: number | null;
  commits24h: number;
  tasksToday: number;
  openBlogReports: number;
  publishedPosts: number;
}

export async function runMorningBriefing(): Promise<{
  workDate: string;
  projectsProcessed: number;
  results: ProjectBriefingResult[];
}> {
  const db = getDb();
  const workDate = new Date().toISOString().slice(0, 10);
  const activeProjects = await db
    .select()
    .from(projects)
    .where(eq(projects.isActive, true));

  const results: ProjectBriefingResult[] = [];

  for (const project of activeProjects) {
    const connector = getConnectorForProject(project);
    const health = await runAndPersistHealthCheck(project, connector);

    const githubRepo =
      typeof project.metadata?.githubRepo === "string" ? project.metadata.githubRepo.trim() : "";
    const recentCommits = await fetchRecentGithubCommits(githubRepo);

    const [todayTasks, openReports, publishedPosts] = await Promise.all([
      db
        .select()
        .from(tasks)
        .where(and(eq(tasks.projectId, project.id), eq(tasks.scheduledDate, workDate))),
      db
        .select()
        .from(blogReports)
        .where(and(eq(blogReports.projectId, project.id), eq(blogReports.resolved, false))),
      db
        .select()
        .from(blogPosts)
        .where(and(eq(blogPosts.projectId, project.id), eq(blogPosts.status, "published"))),
    ]);

    const summaryLines = [
      `Status: ${health.status.toUpperCase()}${health.latencyMs !== null ? ` (${health.latencyMs}ms)` : ""}`,
      `Commits nas últimas 24h: ${recentCommits.length}`,
      `Tarefas agendadas para hoje (${workDate}): ${todayTasks.length}`,
      `Matérias publicadas: ${publishedPosts.length} · Reportes abertos: ${openReports.length}`,
    ];

    const notesLines: string[] = [];
    if (todayTasks.length > 0) {
      notesLines.push("Agenda de hoje:");
      for (const t of todayTasks) {
        notesLines.push(`- [${t.priority.toUpperCase()}] ${t.title} (${t.status})`);
      }
    } else {
      notesLines.push("Nenhuma tarefa agendada especificamente para hoje no Roadmap.");
    }
    if (openReports.length > 0) {
      notesLines.push(`Atenção: há ${openReports.length} reporte(s) aberto(s) em /blog.`);
    }

    const [existing] = await db
      .select()
      .from(workAgendaEntries)
      .where(
        and(eq(workAgendaEntries.projectId, project.id), eq(workAgendaEntries.workDate, workDate))
      )
      .limit(1);

    const entryValues = {
      projectId: project.id,
      workDate,
      title: `Briefing Matinal — ${project.name} (${workDate})`,
      summary: summaryLines.join("\n"),
      commits: recentCommits,
      commitsCount: recentCommits.length,
      gitStatus: health.status,
      notes: notesLines.join("\n"),
      source: "automation",
      updatedAt: new Date(),
    };

    if (existing) {
      await db
        .update(workAgendaEntries)
        .set(entryValues)
        .where(eq(workAgendaEntries.id, existing.id));
    } else {
      await db.insert(workAgendaEntries).values(entryValues);
    }

    results.push({
      slug: project.slug,
      name: project.name,
      status: health.status,
      latencyMs: health.latencyMs,
      commits24h: recentCommits.length,
      tasksToday: todayTasks.length,
      openBlogReports: openReports.length,
      publishedPosts: publishedPosts.length,
    });
  }

  await db.insert(auditLogs).values({
    projectId: activeProjects[0]?.id ?? null,
    source: "api",
    action: "morning_briefing_generated",
    status: "ok",
    payload: {
      workDate,
      projectsProcessed: results.length,
      results,
    },
  });

  return {
    workDate,
    projectsProcessed: results.length,
    results,
  };
}
