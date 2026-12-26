"use client";

import { useState, useTransition } from "react";
import {
  ArrowUpRight,
  CheckCircle2,
  Circle,
  Clock,
  FolderKanban,
  Inbox,
  ListTodo,
  Loader2,
  Plus,
  Sparkles,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import type { Project, RoadmapTriageItem, Task } from "@/db/schema";
import {
  createTaskAction,
  createTriageItemAction,
  deleteTaskAction,
  dismissTriageItemAction,
  previewClassifyRoadmapAction,
  promoteTriageItemAction,
  reclassifyRoadmapItemAction,
  updateTaskStatusAction,
} from "@/app/actions/roadmap";
import { CATALOG, type ProviderId } from "@/lib/ai/catalogs";
import {
  ROADMAP_TAG_LIST,
  parseTaggedTitle,
  type RoadmapTagId,
} from "@/lib/roadmap-tags";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { EmptyState } from "@/components/ui/empty-state";

interface RoadmapManagerProps {
  projects: Project[];
  activeProjectId: string | null;
  initialTasks: Task[];
  initialTriage: RoadmapTriageItem[];
}

type TagSelection = "auto" | "none" | RoadmapTagId;
type ProjectFilterValue = "all" | "general" | string;

function formatClassificationNotice(classification: {
  tag: { label: string };
  source: "ai" | "fallback";
  providerLabel?: string;
  model?: string;
  reason?: string;
}): string {
  if (classification.source === "ai") {
    return `Etiqueta "${classification.tag.label}" atribuída via ${classification.providerLabel ?? "IA"} (${classification.model ?? "modelo gratuito"}).`;
  }
  return `Etiqueta "${classification.tag.label}" atribuída via fallback local (${classification.reason ?? "sem chave de IA configurada"}).`;
}

export function RoadmapManager({
  projects,
  activeProjectId,
  initialTasks,
  initialTriage,
}: RoadmapManagerProps) {
  const [activeTab, setActiveTab] = useState<"roadmap" | "triage">("roadmap");
  const [statusFilter, setStatusFilter] = useState<"all" | "todo" | "in_progress" | "done">("all");
  const [tagFilter, setTagFilter] = useState<"all" | RoadmapTagId>("all");
  const [projectFilter, setProjectFilter] = useState<ProjectFilterValue>("all");
  const [openPanel, setOpenPanel] = useState<"none" | "task" | "triage">("none");

  const projectById = new Map(projects.map((p) => [p.id, p]));

  // Seleção do modelo gratuito do Adapter para classificação
  const [providerId, setProviderId] = useState<ProviderId>("nvidia");
  const [modelId, setModelId] = useState<string>(CATALOG.nvidia.models[0].id);

  // Formulário Nova Tarefa
  const [taskProjectId, setTaskProjectId] = useState<string>("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [scheduledDate, setScheduledDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [priority, setPriority] = useState<"low" | "medium" | "high">("medium");
  const [taskTag, setTaskTag] = useState<TagSelection>("auto");

  // Formulário Nova Ideia (Triagem)
  const [triageProjectId, setTriageProjectId] = useState<string>("");
  const [triageTitle, setTriageTitle] = useState("");
  const [triageNotes, setTriageNotes] = useState("");
  const [triagePriority, setTriagePriority] = useState<"low" | "medium" | "high">("medium");
  const [triageTag, setTriageTag] = useState<TagSelection>("auto");

  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [classifyingKey, setClassifyingKey] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function matchesProjectFilter(itemProjectId: string | null) {
    if (projectFilter === "all") return true;
    if (projectFilter === "general") return itemProjectId === null;
    return itemProjectId === projectFilter;
  }

  const inboxTriage = initialTriage.filter((t) => t.status === "inbox");
  const scopedTriage = inboxTriage.filter((t) => matchesProjectFilter(t.projectId));
  const scopedTasks = initialTasks.filter((t) => matchesProjectFilter(t.projectId));

  const filteredTriage = scopedTriage.filter((item) => {
    if (tagFilter === "all") return true;
    return parseTaggedTitle(item.title).tag?.id === tagFilter;
  });

  const filteredTasks = scopedTasks.filter((t) => {
    if (statusFilter !== "all" && t.status !== statusFilter) return false;
    if (tagFilter !== "all" && parseTaggedTitle(t.title).tag?.id !== tagFilter) return false;
    return true;
  });

  // Etiquetas presentes nos itens atuais (para exibir filtros úteis)
  const presentTagIds = new Set<RoadmapTagId>();
  for (const t of activeTab === "triage" ? scopedTriage : scopedTasks) {
    const parsed = parseTaggedTitle(t.title).tag;
    if (parsed) presentTagIds.add(parsed.id);
  }
  const availableFilterTags = ROADMAP_TAG_LIST.filter((t) => presentTagIds.has(t.id));

  function handleProviderChange(nextProvider: ProviderId) {
    setProviderId(nextProvider);
    setModelId(CATALOG[nextProvider].models[0]?.id ?? "");
  }

  function handlePreviewClassify(target: "task" | "triage") {
    const currentTitle = target === "task" ? title : triageTitle;
    const currentDetails = target === "task" ? description : triageNotes;
    if (!currentTitle.trim()) {
      setError("Digite um título antes de analisar com a IA.");
      return;
    }

    setError(null);
    setNotice(null);
    setClassifyingKey(`preview-${target}`);
    startTransition(async () => {
      try {
        const res = await previewClassifyRoadmapAction({
          title: currentTitle,
          details: currentDetails,
          providerId,
          model: modelId,
        });
        if (!res.ok) {
          setError(res.error);
          return;
        }
        if (target === "task") {
          setTaskTag(res.classification.tag.id);
        } else {
          setTriageTag(res.classification.tag.id);
        }
        setNotice(formatClassificationNotice(res.classification));
      } finally {
        setClassifyingKey(null);
      }
    });
  }

  function handleReclassify(kind: "task" | "triage", id: string) {
    setError(null);
    setNotice(null);
    setClassifyingKey(`${kind}-${id}`);
    startTransition(async () => {
      try {
        const res = await reclassifyRoadmapItemAction({
          kind,
          id,
          providerId,
          model: modelId,
        });
        if (!res.ok) {
          setError(res.error);
          return;
        }
        setNotice(formatClassificationNotice(res.classification));
      } finally {
        setClassifyingKey(null);
      }
    });
  }

  function handleCreateTask(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    startTransition(async () => {
      const res = await createTaskAction({
        projectId: taskProjectId || null,
        title,
        description,
        scheduledDate,
        priority,
        status: "todo",
        tag: taskTag,
        providerId,
        model: modelId,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      if (res.classification) {
        setNotice(formatClassificationNotice(res.classification));
      }
      setTitle("");
      setDescription("");
      setTaskTag("auto");
      setOpenPanel("none");
    });
  }

  function handleCreateTriage(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    startTransition(async () => {
      const res = await createTriageItemAction({
        projectId: triageProjectId || null,
        title: triageTitle,
        notes: triageNotes,
        priority: triagePriority,
        tag: triageTag,
        providerId,
        model: modelId,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      if (res.classification) {
        setNotice(formatClassificationNotice(res.classification));
      }
      setTriageTitle("");
      setTriageNotes("");
      setTriageTag("auto");
      setOpenPanel("none");
      setActiveTab("triage");
    });
  }

  function openFormPanel(target: "task" | "triage") {
    const defaultProj =
      projectFilter !== "all" && projectFilter !== "general" ? projectFilter : "";
    if (target === "task") {
      setTaskProjectId(defaultProj);
    } else {
      setTriageProjectId(defaultProj);
    }
    setOpenPanel((p) => (p === target ? "none" : target));
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Roadmap & Triagem"
        description="Contexto global do App: gerencie entregas de todos os projetos e capture ideias na triagem com vínculo opcional a um projeto."
        actions={
          <>
            <button
              type="button"
              onClick={() => openFormPanel("triage")}
              className={`inline-flex items-center gap-2 border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                openPanel === "triage"
                  ? "border-amber-500/60 bg-amber-500/20 text-amber-200"
                  : "border-amber-500/30 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20"
              }`}
            >
              <Inbox className="h-3.5 w-3.5" />
              Nova Ideia (Triagem)
            </button>
            <button
              type="button"
              onClick={() => openFormPanel("task")}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                openPanel === "task"
                  ? "border border-zinc-700 bg-zinc-900 text-zinc-200 hover:bg-zinc-800"
                  : "bg-indigo-600 text-white hover:bg-indigo-500"
              }`}
            >
              {openPanel === "task" ? (
                <>
                  <X className="h-3.5 w-3.5" />
                  Fechar
                </>
              ) : (
                <>
                  <Plus className="h-3.5 w-3.5" />
                  Nova Tarefa
                </>
              )}
            </button>
          </>
        }
      />

      {/* Barra de Seleção do Modelo Gratuito para Etiquetagem */}
      <div className="border border-indigo-500/25 bg-indigo-500/5 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-indigo-200">
          <Sparkles className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
          <span className="font-semibold">Classificador de Etiquetas (IA Free):</span>
          <span className="text-zinc-400 hidden sm:inline">
            analisa a requisição e adiciona a categoria para orientar a IA
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={providerId}
            onChange={(e) => handleProviderChange(e.target.value as ProviderId)}
            aria-label="Provedor de IA para etiquetas"
            className="border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-xs text-zinc-100 outline-none focus:border-indigo-500 cursor-pointer"
          >
            {Object.values(CATALOG).map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
          <select
            value={modelId}
            onChange={(e) => setModelId(e.target.value)}
            aria-label="Modelo de IA para etiquetas"
            className="border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-xs text-zinc-100 outline-none focus:border-indigo-500 cursor-pointer"
          >
            {CATALOG[providerId].models.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <p className="text-sm text-red-300 bg-red-500/10 border border-red-500/30 px-4 py-2.5">
          {error}
        </p>
      )}

      {notice && (
        <div className="flex items-center justify-between gap-3 border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-emerald-200/70 hover:text-emerald-200 cursor-pointer"
            aria-label="Fechar aviso"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {openPanel === "task" && (
        <form
          onSubmit={handleCreateTask}
          className="border border-indigo-500/30 bg-zinc-900/60 p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold flex items-center gap-2">
              <Plus className="h-4 w-4 text-indigo-400" />
              Nova Tarefa no Roadmap
            </h2>
            <button
              type="button"
              onClick={() => setOpenPanel("none")}
              className="text-xs text-zinc-400 hover:text-zinc-200 cursor-pointer"
            >
              Fechar
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              type="text"
              required
              placeholder="Título da tarefa"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
            />
            <select
              value={taskProjectId}
              onChange={(e) => setTaskProjectId(e.target.value)}
              aria-label="Projeto da tarefa"
              className="border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
            >
              <option value="">Geral (App / Sem projeto)</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  Projeto: {p.name}
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <input
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="flex-1 border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              />
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as "low" | "medium" | "high")}
                className="border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              >
                <option value="low">Baixa</option>
                <option value="medium">Média</option>
                <option value="high">Alta</option>
              </select>
            </div>
          </div>
          <textarea
            rows={2}
            placeholder="Descrição ou critérios de conclusão (opcional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 text-xs text-zinc-400">
                <Tag className="h-3.5 w-3.5 text-indigo-400" />
                Etiqueta:
              </label>
              <select
                value={taskTag}
                onChange={(e) => setTaskTag(e.target.value as TagSelection)}
                className="border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100"
              >
                <option value="auto">Automático (IA classifica ao salvar)</option>
                <option value="none">Sem etiqueta</option>
                {ROADMAP_TAG_LIST.map((tag) => (
                  <option key={tag.id} value={tag.id}>
                    {tag.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={isPending || !title.trim()}
                onClick={() => handlePreviewClassify("task")}
                className="inline-flex items-center gap-1.5 border border-indigo-500/40 bg-indigo-500/15 px-3 py-1.5 text-xs font-medium text-indigo-200 hover:bg-indigo-500/25 disabled:opacity-50 cursor-pointer"
              >
                {classifyingKey === "preview-task" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                Analisar com IA
              </button>
            </div>
            <button
              type="submit"
              disabled={isPending}
              className="bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50 cursor-pointer"
            >
              {isPending && !classifyingKey ? "Classificando & Salvando..." : "Adicionar Tarefa"}
            </button>
          </div>
        </form>
      )}

      {openPanel === "triage" && (
        <form
          onSubmit={handleCreateTriage}
          className="border border-amber-500/30 bg-amber-500/5 p-5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold flex items-center gap-2 text-amber-200">
              <Inbox className="h-4 w-4 text-amber-400" />
              Enviar para Inbox de Triagem
            </h2>
            <button
              type="button"
              onClick={() => setOpenPanel("none")}
              className="text-xs text-zinc-400 hover:text-zinc-200 cursor-pointer"
            >
              Fechar
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              type="text"
              required
              placeholder="Nova ideia / bug / melhoria"
              value={triageTitle}
              onChange={(e) => setTriageTitle(e.target.value)}
              className="md:col-span-2 border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
            />
            <select
              value={triageProjectId}
              onChange={(e) => setTriageProjectId(e.target.value)}
              aria-label="Projeto da ideia"
              className="border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
            >
              <option value="">Geral (App / Sem projeto)</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  Projeto: {p.name}
                </option>
              ))}
            </select>
          </div>
          <textarea
            rows={2}
            placeholder="Notas rápidas"
            value={triageNotes}
            onChange={(e) => setTriageNotes(e.target.value)}
            className="w-full border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={triagePriority}
                onChange={(e) => setTriagePriority(e.target.value as "low" | "medium" | "high")}
                className="border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-100"
              >
                <option value="low">Prioridade: Baixa</option>
                <option value="medium">Prioridade: Média</option>
                <option value="high">Prioridade: Alta</option>
              </select>
              <select
                value={triageTag}
                onChange={(e) => setTriageTag(e.target.value as TagSelection)}
                className="border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100"
              >
                <option value="auto">Etiqueta: Automático (IA)</option>
                <option value="none">Sem etiqueta</option>
                {ROADMAP_TAG_LIST.map((tag) => (
                  <option key={tag.id} value={tag.id}>
                    {tag.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={isPending || !triageTitle.trim()}
                onClick={() => handlePreviewClassify("triage")}
                className="inline-flex items-center gap-1.5 border border-indigo-500/40 bg-indigo-500/15 px-3 py-1.5 text-xs font-medium text-indigo-200 hover:bg-indigo-500/25 disabled:opacity-50 cursor-pointer"
              >
                {classifyingKey === "preview-triage" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                Analisar com IA
              </button>
            </div>
            <button
              type="submit"
              disabled={isPending}
              className="bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-500 disabled:opacity-50 cursor-pointer"
            >
              {isPending && !classifyingKey ? "Classificando & Enviando..." : "Enviar p/ Triagem"}
            </button>
          </div>
        </form>
      )}

      {/* Abas Principais */}
      <div className="space-y-3 border-b border-zinc-800 pb-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setActiveTab("roadmap");
                setTagFilter("all");
              }}
              className={`inline-flex items-center gap-2 border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === "roadmap"
                  ? "border-indigo-500/60 bg-indigo-600/20 text-indigo-200"
                  : "border-zinc-800 bg-zinc-900/50 text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <ListTodo className="h-3.5 w-3.5" />
              Roadmap ({scopedTasks.length})
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab("triage");
                setTagFilter("all");
              }}
              className={`inline-flex items-center gap-2 border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === "triage"
                  ? "border-amber-500/60 bg-amber-500/20 text-amber-200"
                  : "border-zinc-800 bg-zinc-900/50 text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <Inbox className="h-3.5 w-3.5" />
              Inbox de Triagem
              {scopedTriage.length > 0 && (
                <span className="bg-amber-500/20 border border-amber-500/40 px-1.5 py-0.5 text-[10px] text-amber-300">
                  {scopedTriage.length}
                </span>
              )}
            </button>
          </div>

          {activeTab === "roadmap" && (
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: "all" as const, label: "Todas" },
                { id: "todo" as const, label: "A fazer" },
                { id: "in_progress" as const, label: "Em andamento" },
                { id: "done" as const, label: "Concluídas" },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setStatusFilter(item.id)}
                  className={`border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                    statusFilter === item.id
                      ? "border-indigo-500/50 bg-indigo-500/15 text-indigo-200"
                      : "border-zinc-800 bg-zinc-900/50 text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Filtro por Projeto */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-zinc-500 inline-flex items-center gap-1 mr-1">
            <FolderKanban className="h-3 w-3" />
            Contexto:
          </span>
          <button
            type="button"
            onClick={() => setProjectFilter("all")}
            className={`border px-2.5 py-0.5 text-[11px] font-medium cursor-pointer ${
              projectFilter === "all"
                ? "border-indigo-500/50 bg-indigo-500/15 text-indigo-200"
                : "border-zinc-800 bg-zinc-900/50 text-zinc-400 hover:text-zinc-200"
            }`}
          >
            Todos
          </button>
          <button
            type="button"
            onClick={() => setProjectFilter("general")}
            className={`border px-2.5 py-0.5 text-[11px] font-medium cursor-pointer ${
              projectFilter === "general"
                ? "border-indigo-500/50 bg-indigo-500/15 text-indigo-200"
                : "border-zinc-800 bg-zinc-900/50 text-zinc-400 hover:text-zinc-200"
            }`}
          >
            Geral (App)
          </button>
          {projects.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setProjectFilter((curr) => (curr === p.id ? "all" : p.id))}
              className={`border px-2.5 py-0.5 text-[11px] font-medium cursor-pointer ${
                projectFilter === p.id
                  ? "border-indigo-500/50 bg-indigo-500/15 text-indigo-200"
                  : "border-zinc-800 bg-zinc-900/50 text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {p.name}
              {activeProjectId === p.id ? " · ativo" : ""}
            </button>
          ))}
        </div>

        {/* Filtro por Etiqueta */}
        {availableFilterTags.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-zinc-500 inline-flex items-center gap-1 mr-1">
              <Tag className="h-3 w-3" />
              Etiquetas:
            </span>
            <button
              type="button"
              onClick={() => setTagFilter("all")}
              className={`border px-2 py-0.5 text-[11px] font-medium cursor-pointer ${
                tagFilter === "all"
                  ? "border-indigo-500/50 bg-indigo-500/15 text-indigo-200"
                  : "border-zinc-800 bg-zinc-900/50 text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Todas
            </button>
            {availableFilterTags.map((tag) => (
              <button
                key={tag.id}
                type="button"
                onClick={() => setTagFilter((curr) => (curr === tag.id ? "all" : tag.id))}
                className={`border px-2 py-0.5 text-[11px] font-medium cursor-pointer transition-opacity ${
                  tag.badgeClass
                } ${tagFilter === tag.id ? "ring-1 ring-white/40" : "opacity-80 hover:opacity-100"}`}
              >
                {tag.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {activeTab === "triage" ? (
        filteredTriage.length === 0 ? (
          <EmptyState
            icon={<Inbox className="h-5 w-5" />}
            title="Triagem vazia"
            description={
              inboxTriage.length === 0
                ? "Nenhuma ideia ou melhoria pendente na caixa de entrada."
                : "Nenhum item corresponde à etiqueta selecionada."
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredTriage.map((item) => {
              const { tag, cleanTitle } = parseTaggedTitle(item.title);
              const isClassifying = classifyingKey === `triage-${item.id}`;
              const linkedProject = item.projectId ? projectById.get(item.projectId) : null;
              return (
                <div
                  key={item.id}
                  className="border border-amber-500/20 bg-amber-500/5 p-4 flex items-start justify-between gap-3"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                          linkedProject
                            ? "border-zinc-700 bg-zinc-900 text-zinc-300"
                            : "border-indigo-500/30 bg-indigo-500/10 text-indigo-300"
                        }`}
                      >
                        <FolderKanban className="h-2.5 w-2.5" />
                        {linkedProject ? linkedProject.name : "Geral"}
                      </span>
                      {tag && (
                        <span
                          className={`inline-flex items-center gap-1 border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${tag.badgeClass}`}
                        >
                          <Tag className="h-2.5 w-2.5" />
                          {tag.label}
                        </span>
                      )}
                      <p className="text-sm font-medium text-zinc-100">{cleanTitle}</p>
                    </div>
                    {item.notes && <p className="text-xs text-zinc-400">{item.notes}</p>}
                    <span className="inline-block text-[11px] uppercase text-amber-300">
                      Prioridade: {item.priority}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleReclassify("triage", item.id)}
                      title={
                        tag
                          ? "Reclassificar etiqueta com IA gratuita"
                          : "Classificar etiqueta com IA gratuita"
                      }
                      className="border border-indigo-500/30 bg-indigo-500/10 px-2 py-1.5 text-xs font-medium text-indigo-300 hover:bg-indigo-500/20 flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      {isClassifying ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5" />
                      )}
                      <span className="hidden sm:inline">{tag ? "Re-IA" : "Etiquetar IA"}</span>
                    </button>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() =>
                        startTransition(() => {
                          void promoteTriageItemAction(item.id);
                        })
                      }
                      title="Promover para Roadmap"
                      className="bg-emerald-600/20 border border-emerald-500/30 px-2.5 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-600/30 flex items-center gap-1 cursor-pointer"
                    >
                      <ArrowUpRight className="h-3.5 w-3.5" />
                      Promover
                    </button>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() =>
                        startTransition(() => {
                          void dismissTriageItemAction(item.id);
                        })
                      }
                      title="Descartar"
                      className="p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-red-300 cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : filteredTasks.length === 0 ? (
        <EmptyState
          icon={<ListTodo className="h-5 w-5" />}
          title="Nenhuma tarefa encontrada"
          description={
            initialTasks.length === 0
              ? "Adicione uma tarefa ao roadmap clicando em + Nova Tarefa."
              : "Nenhuma tarefa corresponde aos filtros aplicados."
          }
        />
      ) : (
        <div className="space-y-2">
          {filteredTasks.map((task) => {
            const { tag, cleanTitle } = parseTaggedTitle(task.title);
            const isClassifying = classifyingKey === `task-${task.id}`;
            const linkedProject = task.projectId ? projectById.get(task.projectId) : null;
            return (
              <div
                key={task.id}
                className="border border-zinc-800 bg-zinc-900/50 p-4 flex items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() =>
                      startTransition(() => {
                        const next =
                          task.status === "todo"
                            ? "in_progress"
                            : task.status === "in_progress"
                              ? "done"
                              : "todo";
                        void updateTaskStatusAction(task.id, next);
                      })
                    }
                    className="mt-0.5 text-zinc-400 hover:text-indigo-400 cursor-pointer shrink-0"
                    title="Alternar status"
                  >
                    {task.status === "done" ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                    ) : task.status === "in_progress" ? (
                      <Clock className="h-5 w-5 text-amber-400" />
                    ) : (
                      <Circle className="h-5 w-5" />
                    )}
                  </button>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                          linkedProject
                            ? "border-zinc-700 bg-zinc-900 text-zinc-300"
                            : "border-indigo-500/30 bg-indigo-500/10 text-indigo-300"
                        }`}
                      >
                        <FolderKanban className="h-2.5 w-2.5" />
                        {linkedProject ? linkedProject.name : "Geral"}
                      </span>
                      {tag && (
                        <span
                          className={`inline-flex items-center gap-1 border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${tag.badgeClass}`}
                        >
                          <Tag className="h-2.5 w-2.5" />
                          {tag.label}
                        </span>
                      )}
                      <p
                        className={`text-sm font-medium ${
                          task.status === "done"
                            ? "line-through text-zinc-500"
                            : "text-zinc-100"
                        }`}
                      >
                        {cleanTitle}
                      </p>
                      <StatusBadge status={task.status} />
                    </div>
                    {task.description && (
                      <p className="text-xs text-zinc-400">{task.description}</p>
                    )}
                    <div className="flex items-center gap-3 text-[11px] text-zinc-500">
                      <span>Data: {task.scheduledDate}</span>
                      <span className="uppercase">Prioridade: {task.priority}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleReclassify("task", task.id)}
                    title={
                      tag
                        ? "Reclassificar etiqueta com IA gratuita"
                        : "Classificar etiqueta com IA gratuita"
                    }
                    className="border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1.5 text-xs font-medium text-indigo-300 hover:bg-indigo-500/20 inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    {isClassifying ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5" />
                    )}
                    <span className="hidden sm:inline">{tag ? "Re-IA" : "Etiquetar IA"}</span>
                  </button>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() =>
                      startTransition(() => {
                        void deleteTaskAction(task.id);
                      })
                    }
                    className="p-2 text-zinc-500 hover:bg-zinc-800 hover:text-red-400 cursor-pointer shrink-0"
                    title="Excluir tarefa"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
