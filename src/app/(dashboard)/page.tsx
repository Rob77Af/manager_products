import Link from "next/link";
import { and, desc, eq, isNull } from "drizzle-orm";
import {
  Activity,
  ArrowRight,
  CalendarDays,
  Clapperboard,
  Cpu,
  FileText,
  FolderKanban,
  Image as ImageIcon,
  KeyRound,
  ListTodo,
  Newspaper,
  ScrollText,
  Send,
  Share2,
} from "lucide-react";
import { getDb, isDatabaseConfigured } from "@/db";
import {
  apiKeys,
  auditLogs,
  blogPosts,
  socialConnections,
  socialPosts,
  tasks,
  workAgendaEntries,
} from "@/db/schema";
import { getActiveProjectContext } from "@/lib/active-project";
import { BRAND_CONFIG } from "@/lib/brand-config";
import { formatTokenCount, getWeeklyAiSummary } from "@/lib/ai-metrics";
import { getProjectQuickLinks } from "@/lib/project-links";
import { getDailyLayoutConfig } from "@/lib/daily-layout";
import { getEnabledModules, getProjectType } from "@/lib/project-modules";
import { ProjectQuickLinks } from "@/components/projects/project-quick-links";
import { AiProvidersTable } from "@/components/layout/ai-providers-table";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { EmptyState } from "@/components/ui/empty-state";

export const dynamic = "force-dynamic";

export default async function OverviewPage() {
  if (!isDatabaseConfigured()) {
    return (
      <div className="text-sm text-amber-300">
        Configure DATABASE_URL para acessar a Visão Geral.
      </div>
    );
  }

  const { activeProject } = await getActiveProjectContext();

  if (!activeProject) {
    return (
      <div className="space-y-6">
        <PageHeader
          title={`Bem-vindo ao ${BRAND_CONFIG.name}`}
          description="Cadastre seu primeiro projeto para centralizar Roadmap, Agenda, Blog, Estúdio Gráfico, Social Hub e API."
        />
        <EmptyState
          icon={<FolderKanban className="h-5 w-5" />}
          title="Nenhum projeto cadastrado"
          description="Crie um projeto e selecione quais módulos deseja utilizar para começar."
          action={
            <Link
              href="/projects"
              className="inline-flex items-center gap-2 bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 transition-colors"
            >
              <FolderKanban className="h-4 w-4" />
              Cadastrar Primeiro Projeto
            </Link>
          }
        />
      </div>
    );
  }

  const db = getDb();
  const [
    activeKeys,
    projectTasks,
    projectBlogs,
    projectSocials,
    projectConnections,
    projectAgenda,
    recentLogs,
    aiSummary,
  ] = await Promise.all([
    db
      .select()
      .from(apiKeys)
      .where(and(eq(apiKeys.projectId, activeProject.id), isNull(apiKeys.revokedAt))),
    db.select().from(tasks).where(eq(tasks.projectId, activeProject.id)),
    db.select().from(blogPosts).where(eq(blogPosts.projectId, activeProject.id)),
    db.select().from(socialPosts).where(eq(socialPosts.projectId, activeProject.id)),
    db
      .select()
      .from(socialConnections)
      .where(eq(socialConnections.projectId, activeProject.id)),
    db
      .select()
      .from(workAgendaEntries)
      .where(eq(workAgendaEntries.projectId, activeProject.id))
      .orderBy(desc(workAgendaEntries.workDate))
      .limit(5),
    db
      .select()
      .from(auditLogs)
      .where(eq(auditLogs.projectId, activeProject.id))
      .orderBy(desc(auditLogs.createdAt))
      .limit(8),
    getWeeklyAiSummary(activeProject.id),
  ]);

  const enabledModules = getEnabledModules(activeProject.metadata);
  const projectType = getProjectType(activeProject.metadata);
  const blogEnabled = enabledModules.includes("blog");
  const dailyLayoutEnabled = enabledModules.includes("daily-layout");
  const scriptsEnabled = enabledModules.includes("scripts");
  const studioEnabled = enabledModules.includes("graphic-studio");
  const socialEnabled = enabledModules.includes("social");
  const roadmapEnabled = enabledModules.includes("roadmap");
  const agendaEnabled = enabledModules.includes("agenda");

  const dailyConfig = getDailyLayoutConfig(activeProject.metadata);
  const assignedDailySlots = Object.values(dailyConfig.slots).filter(Boolean).length;
  const scriptCount = projectSocials.filter(
    (s) => Boolean(s.scriptMd?.trim()) || (Array.isArray(s.scenesJson) && s.scenesJson.length > 0)
  ).length;

  const openTasks = projectTasks.filter((t) => t.status !== "done").length;
  const pendingBlogs = projectBlogs.filter((b) => b.status === "pending_review").length;
  const publishedBlogs = projectBlogs.filter((b) => b.status === "published").length;

  const pendingCovers = blogEnabled
    ? projectBlogs.filter((b) => !b.coverImageUrl).length
    : 0;
  const pendingSceneImages =
    socialEnabled || scriptsEnabled
      ? projectSocials.reduce((acc, post) => {
          if (!Array.isArray(post.scenesJson)) return acc;
          return acc + post.scenesJson.filter((scene) => !scene.imageDataUrl).length;
        }, 0)
      : 0;
  const totalPendingImages = pendingCovers + pendingSceneImages;

  const draftOrScheduledSocials = projectSocials.filter(
    (s) => s.status !== "published" && s.status !== "archived"
  ).length;
  const renderedVideos = projectSocials.filter((s) => Boolean(s.mediaUrl)).length;
  const activeConnections = projectConnections.filter(
    (c) => c.isActive && Boolean(c.webhookUrl?.trim())
  ).length;

  const showContentPipeline =
    blogEnabled || dailyLayoutEnabled || scriptsEnabled || studioEnabled || socialEnabled;

  return (
    <div className="space-y-8">
      <PageHeader
        title={activeProject.name}
        description={
          activeProject.baseUrl?.trim()
            ? `${activeProject.baseUrl} · Latência: ${
                activeProject.lastLatencyMs !== null
                  ? `${activeProject.lastLatencyMs}ms`
                  : "—"
              }`
            : projectType === "content"
              ? "Projeto de Conteúdo / Editorial"
              : "Sem URL configurada"
        }
        projectBadge={{
          name: activeProject.name,
          slug: activeProject.slug,
          status: activeProject.status,
        }}
        actions={
          <Link
            href="/projects"
            className="border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-800 transition-colors"
          >
            Trocar / Gerenciar Projetos
          </Link>
        }
      />

      <ProjectQuickLinks
        projectId={activeProject.id}
        projectName={activeProject.name}
        initialLinks={getProjectQuickLinks(activeProject)}
      />

      {showContentPipeline && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-300">
                Fluxo de Produção de Conteúdo
              </h2>
              <p className="text-xs text-zinc-400">
                Siga a ordem editorial para transformar pautas em matérias, artes, vídeos 9:16 e postagens automáticas.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
            {blogEnabled && (
              <Link
                href="/blog"
                className="group border border-zinc-800 bg-zinc-900/50 p-4 hover:border-indigo-500/50 transition-colors flex flex-col justify-between gap-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-indigo-400">
                    Passo 1 · Pauta &amp; Texto
                  </span>
                  <FileText className="h-4 w-4 text-emerald-400" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-zinc-100 group-hover:text-indigo-300">
                    Blog &amp; CMS
                  </p>
                  <p className="text-xs text-zinc-400 mt-1">
                    {pendingBlogs} em revisão · {publishedBlogs} publicadas
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-300">
                  Abrir matérias
                  <ArrowRight className="h-3 w-3" />
                </span>
              </Link>
            )}

            {dailyLayoutEnabled && (
              <Link
                href="/daily-layout"
                className="group border border-zinc-800 bg-zinc-900/50 p-4 hover:border-amber-500/50 transition-colors flex flex-col justify-between gap-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-400">
                    Capa · Strategic Daily
                  </span>
                  <Newspaper className="h-4 w-4 text-amber-400" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-zinc-100 group-hover:text-amber-300">
                    Diagramação Daily
                  </p>
                  <p className="text-xs text-zinc-400 mt-1">
                    {assignedDailySlots}/7 posições definidas na capa
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-300">
                  Diagramar edição
                  <ArrowRight className="h-3 w-3" />
                </span>
              </Link>
            )}

            {scriptsEnabled && (
              <Link
                href="/scripts"
                className="group border border-zinc-800 bg-zinc-900/50 p-4 hover:border-sky-500/50 transition-colors flex flex-col justify-between gap-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-sky-400">
                    Criação · Storyboard
                  </span>
                  <Clapperboard className="h-4 w-4 text-sky-400" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-zinc-100 group-hover:text-sky-300">
                    Roteiros &amp; Cenas
                  </p>
                  <p className="text-xs text-zinc-400 mt-1">
                    {scriptCount} roteiros / escaletas no projeto
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-300">
                  Abrir estúdio de roteiro
                  <ArrowRight className="h-3 w-3" />
                </span>
              </Link>
            )}

            {studioEnabled && (
              <Link
                href="/graphic-studio"
                className="group border border-zinc-800 bg-zinc-900/50 p-4 hover:border-teal-500/50 transition-colors flex flex-col justify-between gap-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-teal-400">
                    Passo 2 · Arte &amp; Enquadramento
                  </span>
                  <ImageIcon className="h-4 w-4 text-teal-400" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-zinc-100 group-hover:text-teal-300">
                    Estúdio Gráfico
                  </p>
                  <p className="text-xs text-zinc-400 mt-1">
                    {totalPendingImages} imagens pendentes ({pendingCovers} capas ·{" "}
                    {pendingSceneImages} cenas)
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-teal-300">
                  Produzir artes
                  <ArrowRight className="h-3 w-3" />
                </span>
              </Link>
            )}

            {socialEnabled && (
              <Link
                href="/social"
                className="group border border-zinc-800 bg-zinc-900/50 p-4 hover:border-amber-500/50 transition-colors flex flex-col justify-between gap-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-400">
                    Passo 3 · Roteiro &amp; Vídeo 9:16
                  </span>
                  <Share2 className="h-4 w-4 text-amber-400" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-zinc-100 group-hover:text-amber-300">
                    Social Hub &amp; Vídeo
                  </p>
                  <p className="text-xs text-zinc-400 mt-1">
                    {draftOrScheduledSocials} na fila · {renderedVideos} MP4 prontos
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-300">
                  Gerenciar fila
                  <ArrowRight className="h-3 w-3" />
                </span>
              </Link>
            )}

            {socialEnabled && (
              <Link
                href="/social?tab=connections"
                className="group border border-zinc-800 bg-zinc-900/50 p-4 hover:border-emerald-500/50 transition-colors flex flex-col justify-between gap-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
                    Passo 4 · Distribuição
                  </span>
                  <Send className="h-4 w-4 text-emerald-400" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-zinc-100 group-hover:text-emerald-300">
                    Publicação Automática
                  </p>
                  <p className="text-xs text-zinc-400 mt-1">
                    {activeConnections}/4 redes conectadas (Make / n8n / Zapier)
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-300">
                  Configurar webhooks
                  <ArrowRight className="h-3 w-3" />
                </span>
              </Link>
            )}
          </div>
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-300">
          Operação &amp; Infraestrutura
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {roadmapEnabled && (
            <Link
              href="/roadmap"
              className="border border-zinc-800 bg-zinc-900/50 p-5 hover:border-indigo-500/40 transition-colors"
            >
              <div className="flex items-center justify-between text-zinc-400 text-sm mb-2">
                <span>Roadmap &amp; Triagem</span>
                <ListTodo className="h-4 w-4 text-indigo-400" />
              </div>
              <p className="text-3xl font-bold text-zinc-100">{openTasks}</p>
              <p className="text-xs text-zinc-400 mt-1">
                tarefas abertas ({projectTasks.length} no total)
              </p>
            </Link>
          )}

          {agendaEnabled && (
            <Link
              href="/agenda"
              className="border border-zinc-800 bg-zinc-900/50 p-5 hover:border-indigo-500/40 transition-colors"
            >
              <div className="flex items-center justify-between text-zinc-400 text-sm mb-2">
                <span>Agenda de Trabalho</span>
                <CalendarDays className="h-4 w-4 text-sky-400" />
              </div>
              <p className="text-3xl font-bold text-zinc-100">{projectAgenda.length}</p>
              <p className="text-xs text-zinc-400 mt-1">
                {projectAgenda[0]
                  ? `Último registro: ${projectAgenda[0].workDate}`
                  : "Nenhum dia registrado ainda"}
              </p>
            </Link>
          )}

          <Link
            href="/api-keys"
            className="border border-zinc-800 bg-zinc-900/50 p-5 hover:border-indigo-500/40 transition-colors"
          >
            <div className="flex items-center justify-between text-zinc-400 text-sm mb-2">
              <span>API Keys Ativas</span>
              <KeyRound className="h-4 w-4 text-teal-400" />
            </div>
            <p className="text-3xl font-bold text-zinc-100">{activeKeys.length}</p>
            <p className="text-xs text-zinc-400 mt-1">Autenticação via header x-api-key</p>
          </Link>

          <Link
            href="/logs#ai-metrics"
            className={`border bg-zinc-900/50 p-5 transition-colors ${
              aiSummary.alert.level === "critical"
                ? "border-red-500/50 hover:border-red-400"
                : aiSummary.alert.level === "warning"
                  ? "border-amber-500/50 hover:border-amber-400"
                  : "border-zinc-800 hover:border-indigo-500/40"
            }`}
          >
            <div className="flex items-center justify-between text-zinc-400 text-sm mb-2">
              <span>Consumo Semanal IA</span>
              <Cpu
                className={`h-4 w-4 ${
                  aiSummary.alert.level === "critical"
                    ? "text-red-400"
                    : aiSummary.alert.level === "warning"
                      ? "text-amber-400"
                      : "text-indigo-400"
                }`}
              />
            </div>
            <p className="text-3xl font-bold text-zinc-100">{aiSummary.usedPercent}%</p>
            <p className="text-xs text-zinc-400 mt-1">
              {formatTokenCount(aiSummary.weekTokens)} /{" "}
              {formatTokenCount(aiSummary.weeklyTokenBudget)} tok
              {aiSummary.spikeRatio !== null ? ` · ${aiSummary.spikeRatio}x vs. média` : ""}
            </p>
          </Link>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-300 flex items-center gap-2">
            <Cpu className="h-4 w-4 text-indigo-400" />
            Monitor de IAs &amp; Provedores
          </h2>
          <Link
            href="/logs#ai-metrics"
            className="text-xs text-indigo-400 hover:underline flex items-center gap-1"
          >
            Ver métricas detalhadas
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <AiProvidersTable providers={aiSummary.perProvider} compact />
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-300 flex items-center gap-2">
            <Activity className="h-4 w-4 text-indigo-400" />
            Atividade Recente de {activeProject.name}
          </h2>
          <Link
            href="/logs"
            className="text-xs text-indigo-400 hover:underline flex items-center gap-1"
          >
            <ScrollText className="h-3.5 w-3.5" />
            Ver todos os logs
          </Link>
        </div>

        {recentLogs.length === 0 ? (
          <EmptyState
            icon={<ScrollText className="h-5 w-5" />}
            title="Nenhum evento registrado"
            description="Ações administrativas, health checks e chamadas da API aparecerão aqui."
          />
        ) : (
          <div className="divide-y divide-zinc-800 border border-zinc-800 bg-zinc-900/40">
            {recentLogs.map((log) => (
              <div
                key={log.id}
                className="px-4 py-3 flex items-center justify-between gap-4 text-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="bg-zinc-800 px-2 py-0.5 uppercase text-[10px] font-semibold text-zinc-300 shrink-0">
                    {log.source}
                  </span>
                  <span className="font-mono text-zinc-200 truncate">{log.action}</span>
                  <StatusBadge status={log.status} />
                </div>
                <span className="text-zinc-500 shrink-0">
                  {new Date(log.createdAt).toLocaleString("pt-BR")}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
