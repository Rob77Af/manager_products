"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Activity, ArrowRight, Check, CheckCircle2, Plus, Trash2 } from "lucide-react";
import type { Project } from "@/db/schema";
import {
  createProjectAction,
  deleteProjectAction,
  pingProjectAction,
  updateProjectModulesAction,
} from "@/app/actions/admin";
import { setActiveProjectAction } from "@/app/actions/project-context";
import {
  ALL_MODULE_IDS,
  PROJECT_MODULES,
  getEnabledModules,
  type ProjectModuleId,
} from "@/lib/project-modules";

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

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [baseUrl, setBaseUrl] = useState("");
  const [healthEndpoint, setHealthEndpoint] = useState("/api/health");
  const [description, setDescription] = useState("");
  const [selectedModules, setSelectedModules] = useState<ProjectModuleId[]>(ALL_MODULE_IDS);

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
      setBaseUrl("");
      setHealthEndpoint("/api/health");
      setDescription("");
      setSelectedModules(ALL_MODULE_IDS);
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
    <div className="space-y-8">
      <form
        onSubmit={handleCreate}
        className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6 space-y-4"
      >
        <h2 className="text-base font-semibold flex items-center gap-2">
          <Plus className="h-4 w-4 text-indigo-400" />
          Novo Projeto
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Nome do Projeto</label>
            <input
              required
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="Ex: Projeto Alpha"
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Slug (identificador único)</label>
            <input
              required
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="projeto-alpha"
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">URL Base</label>
            <input
              required
              type="url"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder="https://projeto-alpha.vercel.app"
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Endpoint de Health Check</label>
            <input
              required
              value={healthEndpoint}
              onChange={(e) => setHealthEndpoint(e.target.value)}
              placeholder="/api/health"
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm font-mono"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs text-zinc-400 mb-1">Descrição (opcional)</label>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Breve resumo do projeto"
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm"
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
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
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

        {error && (
          <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50 cursor-pointer"
        >
          {isPending ? "Salvando..." : "Cadastrar Projeto"}
        </button>
      </form>

      <div className="space-y-3">
        <h2 className="text-base font-semibold">Projetos Cadastrados ({initialProjects.length})</h2>
        {initialProjects.length === 0 ? (
          <p className="text-sm text-zinc-400">Nenhum projeto cadastrado ainda.</p>
        ) : (
          <div className="space-y-3">
            {initialProjects.map((project) => {
              const projectModules = getEnabledModules(project.metadata);
              return (
              <div
                key={project.id}
                className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 flex flex-col gap-3"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-zinc-100">{project.name}</span>
                      <span className="text-xs font-mono text-zinc-400 bg-zinc-800 px-2 py-0.5 rounded">
                        {project.slug}
                      </span>
                      <span className="text-xs capitalize text-zinc-300">• {project.status}</span>
                    </div>
                    <p className="text-xs text-zinc-400">
                      {project.baseUrl}
                      <span className="text-zinc-500">{project.healthEndpoint}</span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {project.id === activeProjectId ? (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 px-3 py-1.5 text-xs font-medium text-emerald-300">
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
                        className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500 cursor-pointer"
                      >
                        Entrar no Projeto
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      onClick={() => handlePing(project.id)}
                      disabled={isPending}
                      className="flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-700 cursor-pointer"
                    >
                      <Activity className="h-3.5 w-3.5 text-indigo-400" />
                      {pingingId === project.id ? "Testando..." : "Testar Conexão"}
                    </button>
                    <button
                      onClick={() => handleDelete(project.id)}
                      disabled={isPending}
                      className="rounded-lg border border-red-500/30 bg-red-500/10 p-1.5 text-red-300 hover:bg-red-500/20 cursor-pointer"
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
                        className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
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
              </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
