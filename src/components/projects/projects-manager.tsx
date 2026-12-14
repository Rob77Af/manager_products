"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowRight,
  Check,
  CheckCircle2,
  Clapperboard,
  FolderKanban,
  Plus,
  Server,
  Trash2,
  X,
} from "lucide-react";
import type { Project } from "@/db/schema";
import {
  createProjectAction,
  deleteProjectAction,
  pingProjectAction,
  updateProjectModulesAction,
  updateProjectTypeAction,
} from "@/app/actions/admin";
import { setActiveProjectAction } from "@/app/actions/project-context";
import {
  ALL_MODULE_IDS,
  DEFAULT_CONTENT_MODULES,
  PROJECT_MODULES,
  getEnabledModules,
  getProjectType,
  normalizeHealthUrl,
  type ProjectModuleId,
  type ProjectType,
} from "@/lib/project-modules";
import { getProjectQuickLinks } from "@/lib/project-links";
import { ProjectQuickLinks } from "@/components/projects/project-quick-links";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { EmptyState } from "@/components/ui/empty-state";

export function ProjectsManager({
  initialProjects,
  activeProjectId,
}: {
  initialProjects: Project[];
  activeProjectId: string | null;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [pingingId, setPingingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(initialProjects.length === 0);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [projectType, setProjectType] = useState<ProjectType>("app");
  const [baseUrl, setBaseUrl] = useState("");
  const [healthEndpoint, setHealthEndpoint] = useState("/api/health");
  const [description, setDescription] = useState("");
  const [selectedModules, setSelectedModules] = useState<ProjectModuleId[]>(ALL_MODULE_IDS);

  function handleSelectNewProjectType(nextType: ProjectType) {
    setProjectType(nextType);
    if (nextType === "content") {
      setSelectedModules(DEFAULT_CONTENT_MODULES);
      if (healthEndpoint === "/api/health") setHealthEndpoint("");
    } else {
      setSelectedModules(ALL_MODULE_IDS);
      if (!healthEndpoint) setHealthEndpoint("/api/health");
    }
  }

  function handleToggleProjectType(project: Project) {
    const current = getProjectType(project.metadata);
    const next: ProjectType = current === "content" ? "app" : "content";
    setError(null);
    startTransition(async () => {
      const res = await updateProjectTypeAction(project.id, next);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      router.refresh();
    });
  }

  function toggleNewProjectModule(moduleId: ProjectModuleId) {
    setSelectedModules((prev) =>
      prev.includes(moduleId) ? prev.filter((id) => id !== moduleId) : [...prev, moduleId]
    );
  }

  function handleToggleProjectModule(project: Project, moduleId: ProjectModuleId) {
    const current = getEnabledModules(project.metadata);
    const next = current.includes(moduleId)
      ? current.filter((id) => id !== moduleId)
      : [...current, moduleId];
    setError(null);
    startTransition(async () => {
      const res = await updateProjectModulesAction(project.id, next);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      router.refresh();
    });
  }

  function handleNameChange(value: string) {
    setName(value);
    if (!slug) {
      setSlug(
        value
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "")
      );
    }
  }

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await createProjectAction({
        name,
        slug,
        projectType,
        baseUrl,
        healthEndpoint,
        description,
        enabledModules: selectedModules,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setName("");
      setSlug("");
      setProjectType("app");
      setBaseUrl("");
      setHealthEndpoint("/api/health");
      setDescription("");
      setSelectedModules(ALL_MODULE_IDS);
      setShowCreateForm(false);
    });
  }

  function handlePing(projectId: string) {
    setPingingId(projectId);
    startTransition(async () => {
      await pingProjectAction(projectId);
      setPingingId(null);
    });
  }

  function handleDelete(projectId: string) {
    if (!confirm("Remover este projeto e suas API Keys associadas?")) return;
    startTransition(async () => {
      await deleteProjectAction(projectId);
    });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Projetos"
        description="Entre em um projeto para isolar todas as ferramentas e configure quais módulos ficam visíveis no menu."
        actions={
          <button
            type="button"
            onClick={() => setShowCreateForm((v) => !v)}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              showCreateForm
                ? "border border-zinc-700 bg-zinc-900 text-zinc-200 hover:bg-zinc-800"
                : "bg-indigo-600 text-white hover:bg-indigo-500"
            }`}
          >
            {showCreateForm ? (
              <>
                <X className="h-3.5 w-3.5" />
                Fechar Formulário
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" />
                Novo Projeto
              </>
            )}
          </button>
        }
      />

      {error && (
        <p className="text-sm text-red-300 bg-red-500/10 border border-red-500/30 px-4 py-2.5">
          {error}
        </p>
      )}

      {showCreateForm && (
        <form
          onSubmit={handleCreate}
          className="border border-indigo-500/30 bg-zinc-900/70 p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold flex items-center gap-2 text-zinc-100">
              <Plus className="h-4 w-4 text-indigo-400" />
              Cadastrar Novo Projeto
            </h2>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs text-zinc-400">Tipo de Projeto</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleSelectNewProjectType("app")}
                className={`flex items-center gap-2.5 border px-3 py-2 text-left transition-colors cursor-pointer ${
                  projectType === "app"
                    ? "border-indigo-500/60 bg-indigo-600/15 text-indigo-100"
                    : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Server className="h-4 w-4 shrink-0 text-indigo-400" />
                <div>
                  <p className="text-xs font-semibold">App / Produto Web</p>
                  <p className="text-[11px] text-zinc-400">
                    Possui URL, API Key e monitoramento de Health Check.
                  </p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => handleSelectNewProjectType("content")}
                className={`flex items-center gap-2.5 border px-3 py-2 text-left transition-colors cursor-pointer ${
                  projectType === "content"
                    ? "border-amber-500/60 bg-amber-500/15 text-amber-100"
                    : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Clapperboard className="h-4 w-4 shrink-0 text-amber-400" />
                <div>
                  <p className="text-xs font-semibold">Conteúdo / Websérie / Editorial</p>
                  <p className="text-[11px] text-zinc-400">
                    Focado em roteiros, cenas, artes e redes. URL opcional.
                  </p>
                </div>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Nome do Projeto</label>
              <input
                required
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder={projectType === "content" ? "Ex: TS1 Websérie" : "Ex: Projeto Alpha"}
                className="w-full border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                Slug (identificador único)
              </label>
              <input
                required
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder={projectType === "content" ? "ts1-webserie" : "projeto-alpha"}
                className="w-full border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm font-mono text-zinc-100"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                {projectType === "content" ? "URL de Referência (opcional)" : "URL Base"}
              </label>
              <input
                required={projectType === "app"}
                type="url"
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
                placeholder={
                  projectType === "content"
                    ? "Opcional (ex: https://thestrategist.one)"
                    : "https://projeto-alpha.vercel.app"
                }
                className="w-full border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                {projectType === "content"
                  ? "Endpoint de Health Check (opcional)"
                  : "Endpoint de Health Check"}
              </label>
              <input
                required={projectType === "app"}
                value={healthEndpoint}
                onChange={(e) => setHealthEndpoint(e.target.value)}
                placeholder={projectType === "content" ? "(não necessário)" : "/api/health"}
                className="w-full border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm font-mono text-zinc-100"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-zinc-400 mb-1">Descrição (opcional)</label>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Breve resumo do projeto"
              className="w-full border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs text-zinc-400">
              Módulos / Features Habilitados ({selectedModules.length}/{PROJECT_MODULES.length})
            </label>
            <div className="flex flex-wrap gap-2">
              {PROJECT_MODULES.map((mod) => {
                const active = selectedModules.includes(mod.id);
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => toggleNewProjectModule(mod.id)}
                    title={mod.description}
                    className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? "border-indigo-500/60 bg-indigo-600/20 text-indigo-200"
                        : "border-zinc-800 bg-zinc-950 text-zinc-500 hover:text-zinc-300"
                    }`}
                  >
                    <Check className={`h-3.5 w-3.5 ${active ? "opacity-100" : "opacity-25"}`} />
                    {mod.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="submit"
              disabled={isPending}
              className="bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50 cursor-pointer"
            >
              {isPending ? "Salvando..." : "Cadastrar Projeto"}
            </button>
            {initialProjects.length > 0 && (
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="border border-zinc-700 px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-800 cursor-pointer"
              >
                Cancelar
              </button>
            )}
          </div>
        </form>
      )}

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Projetos Cadastrados ({initialProjects.length})
          </h2>
        </div>

        {initialProjects.length === 0 ? (
          <EmptyState
            icon={<FolderKanban className="h-5 w-5" />}
            title="Nenhum projeto cadastrado"
            description="Preencha o formulário acima para registrar seu primeiro projeto no painel."
          />
        ) : (
          <div className="space-y-3">
            {initialProjects.map((project) => {
              const projectModules = getEnabledModules(project.metadata);
              const currentType = getProjectType(project.metadata);
              const healthUrl = normalizeHealthUrl(project.baseUrl, project.healthEndpoint);
              const isActive = project.id === activeProjectId;
              return (
                <div
                  key={project.id}
                  className={`border p-5 flex flex-col gap-4 transition-colors ${
                    isActive
                      ? "border-emerald-500/40 bg-emerald-950/10"
                      : "border-zinc-800 bg-zinc-900/50"
                  }`}
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-base font-semibold text-zinc-100">
                          {project.name}
                        </span>
                        <span className="text-xs font-mono text-zinc-400 bg-zinc-800 px-2 py-0.5">
                          {project.slug}
                        </span>
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleToggleProjectType(project)}
                          title="Clique para alternar entre App/Produto e Conteúdo/Série"
                          className={`inline-flex items-center gap-1 border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider cursor-pointer transition-colors ${
                            currentType === "content"
                              ? "border-amber-500/40 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25"
                              : "border-zinc-700 bg-zinc-800/80 text-zinc-300 hover:bg-zinc-700"
                          }`}
                        >
                          {currentType === "content" ? (
                            <>
                              <Clapperboard className="h-3 w-3" />
                              Conteúdo
                            </>
                          ) : (
                            <>
                              <Server className="h-3 w-3" />
                              App
                            </>
                          )}
                        </button>
                        {healthUrl && <StatusBadge status={project.status} />}
                        {healthUrl && project.lastLatencyMs !== null && (
                          <span className="text-[11px] text-zinc-500">
                            {project.lastLatencyMs}ms
                          </span>
                        )}
                      </div>
                      {healthUrl ? (
                        <p className="text-xs text-zinc-400 truncate">{healthUrl}</p>
                      ) : (
                        <p className="text-xs text-zinc-500">
                          Projeto criativo/editorial sem monitoramento de servidor
                        </p>
                      )}
                      {project.description && (
                        <p className="text-xs text-zinc-400">{project.description}</p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {isActive ? (
                        <span className="inline-flex items-center gap-1.5 bg-emerald-500/15 border border-emerald-500/30 px-3 py-1.5 text-xs font-semibold text-emerald-300">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Projeto Ativo
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() =>
                            startTransition(async () => {
                              await setActiveProjectAction(project.id);
                              router.push("/");
                              router.refresh();
                            })
                          }
                          className="flex items-center gap-1.5 bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500 cursor-pointer"
                        >
                          Entrar no Projeto
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      )}
                      {healthUrl && (
                        <button
                          type="button"
                          onClick={() => handlePing(project.id)}
                          disabled={isPending}
                          className="flex items-center gap-1.5 border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-700 cursor-pointer"
                        >
                          <Activity className="h-3.5 w-3.5 text-indigo-400" />
                          {pingingId === project.id ? "Testando..." : "Testar Conexão"}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDelete(project.id)}
                        disabled={isPending}
                        className="border border-red-500/30 bg-red-500/10 p-1.5 text-red-300 hover:bg-red-500/20 cursor-pointer"
                        title="Remover projeto"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="border-t border-zinc-800/80 pt-3 flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-medium text-zinc-400 mr-1">
                      Features ativas ({projectModules.length}/{PROJECT_MODULES.length}):
                    </span>
                    {PROJECT_MODULES.map((mod) => {
                      const active = projectModules.includes(mod.id);
                      return (
                        <button
                          key={mod.id}
                          type="button"
                          disabled={isPending}
                          onClick={() => handleToggleProjectModule(project, mod.id)}
                          title={`${active ? "Desativar" : "Ativar"} ${mod.label} em ${project.name}`}
                          className={`inline-flex items-center gap-1 border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                            active
                              ? "border-indigo-500/40 bg-indigo-500/15 text-indigo-200 hover:bg-indigo-500/25"
                              : "border-zinc-800 bg-zinc-950/70 text-zinc-500 hover:text-zinc-300"
                          }`}
                        >
                          <Check className={`h-3 w-3 ${active ? "opacity-100" : "opacity-20"}`} />
                          {mod.label}
                        </button>
                      );
                    })}
                  </div>

                  <ProjectQuickLinks
                    projectId={project.id}
                    projectName={project.name}
                    initialLinks={getProjectQuickLinks(project)}
                    compact
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
