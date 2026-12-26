"use client";

import { useState, useTransition } from "react";
import { CalendarDays, FolderKanban, Plus, Sparkles, Trash2, X } from "lucide-react";
import type { Project, WorkAgendaEntry } from "@/db/schema";
import {
  deleteAgendaEntryAction,
  runMorningBriefingAction,
  saveAgendaEntryAction,
} from "@/app/actions/agenda";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";

interface AgendaManagerProps {
  projects: Project[];
  activeProjectId: string | null;
  initialEntries: WorkAgendaEntry[];
}

type ProjectFilterValue = "all" | "general" | string;

export function AgendaManager({
  projects,
  activeProjectId,
  initialEntries,
}: AgendaManagerProps) {
  const [showForm, setShowForm] = useState(false);
  const [projectFilter, setProjectFilter] = useState<ProjectFilterValue>("all");
  const [editingEntryId, setEditingEntryId] = useState<string | undefined>(undefined);
  const [entryProjectId, setEntryProjectId] = useState<string>("");
  const [workDate, setWorkDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [notes, setNotes] = useState("");
  const [commitsCount, setCommitsCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const projectById = new Map(projects.map((p) => [p.id, p]));

  const filteredEntries = initialEntries.filter((entry) => {
    if (projectFilter === "all") return true;
    if (projectFilter === "general") return entry.projectId === null;
    return entry.projectId === projectFilter;
  });

  const totalCommits = filteredEntries.reduce((acc, e) => acc + (e.commitsCount || 0), 0);

  function resetForm(closeAfter = true) {
    setEditingEntryId(undefined);
    setEntryProjectId(
      projectFilter !== "all" && projectFilter !== "general" ? projectFilter : ""
    );
    setWorkDate(new Date().toISOString().slice(0, 10));
    setTitle("");
    setSummary("");
    setNotes("");
    setCommitsCount(0);
    if (closeAfter) setShowForm(false);
  }

  function loadEntry(entry: WorkAgendaEntry) {
    setEditingEntryId(entry.id);
    setEntryProjectId(entry.projectId ?? "");
    setWorkDate(entry.workDate);
    setTitle(entry.title);
    setSummary(entry.summary);
    setNotes(entry.notes);
    setCommitsCount(entry.commitsCount);
    setShowForm(true);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    startTransition(async () => {
      const res = await saveAgendaEntryAction({
        entryId: editingEntryId,
        projectId: entryProjectId || null,
        workDate,
        title,
        summary,
        notes,
        commitsCount,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      resetForm(true);
      setNotice("Registro de trabalho salvo na agenda.");
    });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Agenda de Trabalho"
        description="Contexto global do App: diário executivo de entregas, commits e plano diário automático das 05:00 entre todos os projetos."
        actions={
          <>
            <button
              type="button"
              disabled={isPending}
              onClick={() => {
                setError(null);
                setNotice(null);
                startTransition(async () => {
                  const res = await runMorningBriefingAction();
                  if (!res.ok) setError(res.error);
                  else setNotice(res.summary);
                });
              }}
              className="border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-2 text-xs font-semibold text-indigo-300 hover:bg-indigo-500/20 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {isPending ? "Gerando..." : "Gerar Briefing & Agenda de Hoje"}
            </button>
            <button
              type="button"
              onClick={() => {
                if (showForm) resetForm(true);
                else {
                  resetForm(false);
                  setShowForm(true);
                }
              }}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                showForm
                  ? "border border-zinc-700 bg-zinc-900 text-zinc-200 hover:bg-zinc-800"
                  : "bg-indigo-600 text-white hover:bg-indigo-500"
              }`}
            >
              {showForm ? (
                <>
                  <X className="h-3.5 w-3.5" />
                  Fechar
                </>
              ) : (
                <>
                  <Plus className="h-3.5 w-3.5" />
                  Registrar Dia
                </>
              )}
            </button>
          </>
        }
      />

      {/* Filtro por Projeto + Resumo */}
      <div className="space-y-3 border border-zinc-800 bg-zinc-900/40 px-4 py-3">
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

        <div className="flex flex-wrap items-center gap-6 text-xs text-zinc-400 pt-1 border-t border-zinc-800/80">
          <span>
            Registros exibidos:{" "}
            <strong className="text-zinc-100">{filteredEntries.length}</strong>
          </span>
          <span>
            Commits contabilizados: <strong className="text-zinc-100">{totalCommits}</strong>
          </span>
        </div>
      </div>

      {notice && (
        <p className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 px-4 py-2.5">
          {notice}
        </p>
      )}
      {error && (
        <p className="text-sm text-red-300 bg-red-500/10 border border-red-500/30 px-4 py-2.5">
          {error}
        </p>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="border border-indigo-500/30 bg-zinc-900/60 p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold flex items-center gap-2">
              <Plus className="h-4 w-4 text-indigo-400" />
              {editingEntryId ? "Editar Registro de Trabalho" : "Registrar Dia de Trabalho"}
            </h2>
            <button
              type="button"
              onClick={() => resetForm(true)}
              className="text-xs text-zinc-400 hover:text-zinc-200 cursor-pointer"
            >
              Fechar
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
            <input
              type="date"
              value={workDate}
              onChange={(e) => setWorkDate(e.target.value)}
              className="border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
            />
            <select
              value={entryProjectId}
              onChange={(e) => setEntryProjectId(e.target.value)}
              aria-label="Projeto do registro"
              className="border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
            >
              <option value="">Geral (App / Sem projeto)</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  Projeto: {p.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              placeholder="Título / foco do dia"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="md:col-span-2 border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
            />
            <input
              type="number"
              min={0}
              placeholder="Commits"
              value={commitsCount}
              onChange={(e) => setCommitsCount(Number(e.target.value) || 0)}
              className="border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
            />
          </div>
          <textarea
            rows={3}
            placeholder="Resumo executivo do que foi entregue"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            className="w-full border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
          />
          <textarea
            rows={2}
            placeholder="Notas / próximos passos (opcional)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
          />
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={isPending}
              className="bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50 cursor-pointer"
            >
              Salvar Registro do Dia
            </button>
            <button
              type="button"
              onClick={() => resetForm(true)}
              className="border border-zinc-700 px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-800 cursor-pointer"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      <section className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
          Histórico de Trabalho ({filteredEntries.length})
        </h3>
        {filteredEntries.length === 0 ? (
          <EmptyState
            icon={<CalendarDays className="h-5 w-5" />}
            title="Nenhum dia registrado"
            description="Clique em + Registrar Dia ou gere o briefing automático de hoje."
          />
        ) : (
          <div className="space-y-2.5">
            {filteredEntries.map((entry) => {
              const linkedProject = entry.projectId
                ? projectById.get(entry.projectId)
                : null;
              return (
                <div
                  key={entry.id}
                  className="border border-zinc-800 bg-zinc-900/50 p-4 flex items-start justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <CalendarDays className="h-4 w-4 text-indigo-400 shrink-0" />
                      <span className="bg-zinc-800 px-2 py-0.5 text-xs font-medium text-zinc-200">
                        {entry.workDate}
                      </span>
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
                      <button
                        type="button"
                        onClick={() => loadEntry(entry)}
                        className="text-sm font-semibold text-zinc-100 hover:text-indigo-300 text-left cursor-pointer"
                      >
                        {entry.title}
                      </button>
                      <span className="text-xs text-zinc-500">
                        {entry.commitsCount} commits
                      </span>
                    </div>
                    {entry.summary && (
                      <p className="text-xs text-zinc-300 whitespace-pre-line leading-relaxed">
                        {entry.summary}
                      </p>
                    )}
                    {entry.notes && (
                      <p className="text-xs text-zinc-500">Notas: {entry.notes}</p>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() =>
                      startTransition(() => {
                        void deleteAgendaEntryAction(entry.id);
                      })
                    }
                    className="p-2 text-zinc-500 hover:bg-zinc-800 hover:text-red-400 cursor-pointer shrink-0"
                    title="Excluir registro"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
