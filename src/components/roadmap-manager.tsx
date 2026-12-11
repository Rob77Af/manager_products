"use client";

import { useState, useTransition } from "react";
import { ArrowUpRight, CheckCircle2, Circle, Clock, Inbox, Plus, Trash2, X } from "lucide-react";
import type { Project, RoadmapTriageItem, Task } from "@/db/schema";
import { useDefaultProject } from "@/hooks/use-default-project";
import {
  createTaskAction,
  createTriageItemAction,
  deleteTaskAction,
  dismissTriageItemAction,
  promoteTriageItemAction,
  updateTaskStatusAction,
} from "@/app/actions/roadmap";

interface RoadmapManagerProps {
  projects: Project[];
  initialTasks: Task[];
  initialTriage: RoadmapTriageItem[];
}

export function RoadmapManager({
  projects,
  initialTasks,
  initialTriage,
}: RoadmapManagerProps) {
  const { selectedProjectId, setSelectedProjectId } = useDefaultProject(projects);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [scheduledDate, setScheduledDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [priority, setPriority] = useState<"low" | "medium" | "high">("medium");

  const [triageTitle, setTriageTitle] = useState("");
  const [triageNotes, setTriageNotes] = useState("");
  const [triagePriority, setTriagePriority] = useState<"low" | "medium" | "high">("medium");

  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const filteredTasks = selectedProjectId
    ? initialTasks.filter((t) => t.projectId === selectedProjectId)
    : initialTasks;

  const filteredTriage = (
    selectedProjectId
      ? initialTriage.filter((t) => t.projectId === selectedProjectId)
      : initialTriage
  ).filter((t) => t.status === "inbox");

  function handleCreateTask(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedProjectId) return;
    setError(null);
    startTransition(async () => {
      const res = await createTaskAction({
        projectId: selectedProjectId,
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
    });
  }

  function handleCreateTriage(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedProjectId) return;
    setError(null);
    startTransition(async () => {
      const res = await createTriageItemAction({
        projectId: selectedProjectId,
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
    });
  }

  if (projects.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-zinc-800 p-8 text-center text-sm text-zinc-400">
        Cadastre pelo menos um projeto em <strong>Projetos</strong> antes de gerenciar o Roadmap.
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <label className="text-sm text-zinc-400">Projeto:</label>
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.slug})
              </option>
            ))}
          </select>
        </div>
        {error && <p className="text-sm text-red-400">{error}</p>}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form
          onSubmit={handleCreateTask}
          className="lg:col-span-2 rounded-xl border border-zinc-800 bg-zinc-900/50 p-5 space-y-4"
        >
          <h2 className="text-base font-semibold flex items-center gap-2">
            <Plus className="h-4 w-4 text-indigo-400" />
            Nova Tarefa no Roadmap
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder="Título da tarefa"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
            />
            <div className="flex gap-2">
              <input
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="flex-1 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              />
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as "low" | "medium" | "high")}
                className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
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
            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
          />
          <button
            type="submit"
            disabled={isPending}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50 cursor-pointer"
          >
            Adicionar Tarefa
          </button>
        </form>

        <form
          onSubmit={handleCreateTriage}
          className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5 space-y-3"
        >
          <h2 className="text-base font-semibold flex items-center gap-2">
            <Inbox className="h-4 w-4 text-amber-400" />
            Inbox de Triagem
          </h2>
          <input
            type="text"
            required
            placeholder="Nova ideia / bug / melhoria"
            value={triageTitle}
            onChange={(e) => setTriageTitle(e.target.value)}
            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
          />
          <textarea
            rows={2}
            placeholder="Notas rápidas"
            value={triageNotes}
            onChange={(e) => setTriageNotes(e.target.value)}
            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
          />
          <div className="flex items-center justify-between gap-2">
            <select
              value={triagePriority}
              onChange={(e) => setTriagePriority(e.target.value as "low" | "medium" | "high")}
              className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
            >
              <option value="low">Baixa</option>
              <option value="medium">Média</option>
              <option value="high">Alta</option>
            </select>
            <button
              type="submit"
              disabled={isPending}
              className="rounded-lg bg-amber-600 px-3 py-2 text-sm font-medium text-white hover:bg-amber-500 disabled:opacity-50 cursor-pointer"
            >
              Enviar p/ Triagem
            </button>
          </div>
        </form>
      </div>

      {filteredTriage.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-amber-400">
            Pendentes na Triagem ({filteredTriage.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredTriage.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 flex items-start justify-between gap-3"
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
                    onClick={() => startTransition(() => { void promoteTriageItemAction(item.id); })}
                    title="Promover para Roadmap"
                    className="rounded-lg bg-emerald-600/20 px-2.5 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-600/30 flex items-center gap-1 cursor-pointer"
                  >
                    <ArrowUpRight className="h-3.5 w-3.5" />
                    Promover
                  </button>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => startTransition(() => { void dismissTriageItemAction(item.id); })}
                    title="Descartar"
                    className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-red-300 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="space-y-3">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
          Tarefas do Roadmap ({filteredTasks.length})
        </h3>
        {filteredTasks.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-800 p-8 text-center text-sm text-zinc-400">
            Nenhuma tarefa cadastrada para este projeto ainda.
          </div>
        ) : (
          <div className="space-y-2">
            {filteredTasks.map((task) => (
              <div
                key={task.id}
                className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 flex items-center justify-between gap-4"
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
                    className="mt-0.5 text-zinc-400 hover:text-indigo-400 cursor-pointer"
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
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-medium ${
                        task.status === "done" ? "line-through text-zinc-500" : "text-zinc-100"
                      }`}
                    >
                      {task.title}
                    </p>
                    {task.description && (
                      <p className="text-xs text-zinc-400 mt-0.5">{task.description}</p>
                    )}
                    <div className="flex items-center gap-3 text-[11px] text-zinc-500 mt-1">
                      <span>Data: {task.scheduledDate}</span>
                      <span className="uppercase">Prioridade: {task.priority}</span>
                      <span className="uppercase">Status: {task.status}</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => startTransition(() => { void deleteTaskAction(task.id); })}
                  className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-800 hover:text-red-400 cursor-pointer"
                  title="Excluir tarefa"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
