"use client";

import { useState, useTransition } from "react";
import {
  ArrowUpRight,
  CheckCircle2,
  Circle,
  Clock,
  Inbox,
  ListTodo,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import type { Project, RoadmapTriageItem, Task } from "@/db/schema";
import {
  createTaskAction,
  createTriageItemAction,
  deleteTaskAction,
  dismissTriageItemAction,
  promoteTriageItemAction,
  updateTaskStatusAction,
} from "@/app/actions/roadmap";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { EmptyState } from "@/components/ui/empty-state";

interface RoadmapManagerProps {
  project: Project;
  initialTasks: Task[];
  initialTriage: RoadmapTriageItem[];
}

export function RoadmapManager({
  project,
  initialTasks,
  initialTriage,
}: RoadmapManagerProps) {
  const [activeTab, setActiveTab] = useState<"roadmap" | "triage">("roadmap");
  const [statusFilter, setStatusFilter] = useState<"all" | "todo" | "in_progress" | "done">("all");
  const [openPanel, setOpenPanel] = useState<"none" | "task" | "triage">("none");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [scheduledDate, setScheduledDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [priority, setPriority] = useState<"low" | "medium" | "high">("medium");

  const [triageTitle, setTriageTitle] = useState("");
  const [triageNotes, setTriageNotes] = useState("");
  const [triagePriority, setTriagePriority] = useState<"low" | "medium" | "high">("medium");

  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const inboxTriage = initialTriage.filter((t) => t.status === "inbox");
  const filteredTasks = initialTasks.filter((t) =>
    statusFilter === "all" ? true : t.status === statusFilter
  );

  function handleCreateTask(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await createTaskAction({
        projectId: project.id,
        title,
        description,
        scheduledDate,
        priority,
        status: "todo",
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setTitle("");
      setDescription("");
      setOpenPanel("none");
    });
  }

  function handleCreateTriage(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await createTriageItemAction({
        projectId: project.id,
        title: triageTitle,
        notes: triageNotes,
        priority: triagePriority,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setTriageTitle("");
      setTriageNotes("");
      setOpenPanel("none");
      setActiveTab("triage");
    });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Roadmap & Triagem"
        description="Gerencie o backlog de entregas e capture novas ideias ou bugs na triagem antes de promover para o roadmap."
        projectBadge={{ name: project.name, slug: project.slug, status: project.status }}
        actions={
          <>
            <button
              type="button"
              onClick={() => setOpenPanel((p) => (p === "triage" ? "none" : "triage"))}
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
              onClick={() => setOpenPanel((p) => (p === "task" ? "none" : "task"))}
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

      {error && (
        <p className="text-sm text-red-300 bg-red-500/10 border border-red-500/30 px-4 py-2.5">
          {error}
        </p>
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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder="Título da tarefa"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
            />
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
          <button
            type="submit"
            disabled={isPending}
            className="bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50 cursor-pointer"
          >
            Adicionar Tarefa
          </button>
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
          <input
            type="text"
            required
            placeholder="Nova ideia / bug / melhoria"
            value={triageTitle}
            onChange={(e) => setTriageTitle(e.target.value)}
            className="w-full border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
          />
          <textarea
            rows={2}
            placeholder="Notas rápidas"
            value={triageNotes}
            onChange={(e) => setTriageNotes(e.target.value)}
            className="w-full border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
          />
          <div className="flex items-center justify-between gap-2">
            <select
              value={triagePriority}
              onChange={(e) => setTriagePriority(e.target.value as "low" | "medium" | "high")}
              className="border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
            >
              <option value="low">Baixa</option>
              <option value="medium">Média</option>
              <option value="high">Alta</option>
            </select>
            <button
              type="submit"
              disabled={isPending}
              className="bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-500 disabled:opacity-50 cursor-pointer"
            >
              Enviar p/ Triagem
            </button>
          </div>
        </form>
      )}

      {/* Abas Principais */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("roadmap")}
            className={`inline-flex items-center gap-2 border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === "roadmap"
                ? "border-indigo-500/60 bg-indigo-600/20 text-indigo-200"
                : "border-zinc-800 bg-zinc-900/50 text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <ListTodo className="h-3.5 w-3.5" />
            Roadmap ({initialTasks.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("triage")}
            className={`inline-flex items-center gap-2 border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === "triage"
                ? "border-amber-500/60 bg-amber-500/20 text-amber-200"
                : "border-zinc-800 bg-zinc-900/50 text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <Inbox className="h-3.5 w-3.5" />
            Inbox de Triagem
            {inboxTriage.length > 0 && (
              <span className="bg-amber-500/20 border border-amber-500/40 px-1.5 py-0.5 text-[10px] text-amber-300">
                {inboxTriage.length}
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

      {activeTab === "triage" ? (
        inboxTriage.length === 0 ? (
          <EmptyState
            icon={<Inbox className="h-5 w-5" />}
            title="Triagem vazia"
            description="Nenhuma ideia ou melhoria pendente na caixa de entrada."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {inboxTriage.map((item) => (
              <div
                key={item.id}
                className="border border-amber-500/20 bg-amber-500/5 p-4 flex items-start justify-between gap-3"
              >
                <div className="space-y-1">
                  <p className="text-sm font-medium text-zinc-100">{item.title}</p>
                  {item.notes && <p className="text-xs text-zinc-400">{item.notes}</p>}
                  <span className="inline-block text-[11px] uppercase text-amber-300">
                    Prioridade: {item.priority}
                  </span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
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
            ))}
          </div>
        )
      ) : filteredTasks.length === 0 ? (
        <EmptyState
          icon={<ListTodo className="h-5 w-5" />}
          title="Nenhuma tarefa encontrada"
          description="Adicione uma tarefa ao roadmap clicando em + Nova Tarefa."
        />
      ) : (
        <div className="space-y-2">
          {filteredTasks.map((task) => (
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
                    <p
                      className={`text-sm font-medium ${
                        task.status === "done"
                          ? "line-through text-zinc-500"
                          : "text-zinc-100"
                      }`}
                    >
                      {task.title}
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
          ))}
        </div>
      )}
    </div>
  );
}
