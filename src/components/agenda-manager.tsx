"use client";

import { useState, useTransition } from "react";
import { CalendarDays, Plus, Sparkles, Trash2 } from "lucide-react";
import type { Project, WorkAgendaEntry } from "@/db/schema";
import { useDefaultProject } from "@/hooks/use-default-project";
import {
  deleteAgendaEntryAction,
  runMorningBriefingAction,
  saveAgendaEntryAction,
} from "@/app/actions/agenda";

interface AgendaManagerProps {
  projects: Project[];
  initialEntries: WorkAgendaEntry[];
}

export function AgendaManager({ projects, initialEntries }: AgendaManagerProps) {
  const { selectedProjectId, setSelectedProjectId } = useDefaultProject(projects);
  const [workDate, setWorkDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [notes, setNotes] = useState("");
  const [commitsCount, setCommitsCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const filtered = selectedProjectId
    ? initialEntries.filter((e) => e.projectId === selectedProjectId)
    : initialEntries;

  const totalCommits = filtered.reduce((acc, e) => acc + (e.commitsCount || 0), 0);

  function loadEntry(entry: WorkAgendaEntry) {
    setSelectedProjectId(entry.projectId);
    setWorkDate(entry.workDate);
    setTitle(entry.title);
    setSummary(entry.summary);
    setNotes(entry.notes);
    setCommitsCount(entry.commitsCount);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedProjectId) return;
    setError(null);
    startTransition(async () => {
      const res = await saveAgendaEntryAction({
        projectId: selectedProjectId,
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
      setTitle("");
      setSummary("");
      setNotes("");
      setCommitsCount(0);
    });
  }

  if (projects.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-zinc-800 p-8 text-center text-sm text-zinc-400">
        Cadastre um projeto em <strong>Projetos</strong> antes de registrar a Agenda de Trabalho.
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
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

        <div className="flex items-center gap-4 text-xs text-zinc-400">
          <span>
            Dias registrados: <strong className="text-zinc-100">{filtered.length}</strong>
          </span>
          <span>
            Commits totais: <strong className="text-zinc-100">{totalCommits}</strong>
          </span>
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
            className="rounded-lg bg-indigo-600/20 border border-indigo-500/30 px-3 py-1.5 text-xs font-medium text-indigo-300 hover:bg-indigo-600/30 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {isPending ? "Gerando..." : "Gerar Briefing & Agenda de Hoje"}
          </button>
        </div>
      </div>

      {notice && <p className="text-xs text-emerald-300">{notice}</p>}
      {error && <p className="text-sm text-red-400">{error}</p>}

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5 space-y-4"
      >
        <h2 className="text-base font-semibold flex items-center gap-2">
          <Plus className="h-4 w-4 text-indigo-400" />
          Registrar Dia de Trabalho
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input
            type="date"
            value={workDate}
            onChange={(e) => setWorkDate(e.target.value)}
            className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
          />
          <input
            type="text"
            required
            placeholder="Título / foco do dia"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="md:col-span-2 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
          />
          <input
            type="number"
            min={0}
            placeholder="Commits"
            value={commitsCount}
            onChange={(e) => setCommitsCount(Number(e.target.value) || 0)}
            className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
          />
        </div>
        <textarea
          rows={3}
          placeholder="Resumo executivo do que foi entregue"
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
        />
        <textarea
          rows={2}
          placeholder="Notas / próximos passos (opcional)"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
        />
        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50 cursor-pointer"
        >
          Salvar Registro do Dia
        </button>
      </form>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
          Histórico de Trabalho ({filtered.length})
        </h3>
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-800 p-8 text-center text-sm text-zinc-400">
            Nenhum dia registrado para este projeto ainda.
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map((entry) => (
              <div
                key={entry.id}
                className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 flex items-start justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <CalendarDays className="h-4 w-4 text-indigo-400 shrink-0" />
                    <span className="rounded bg-zinc-800 px-2 py-0.5 text-xs font-medium text-zinc-200">
                      {entry.workDate}
                    </span>
                    <button
                      type="button"
                      onClick={() => loadEntry(entry)}
                      className="text-sm font-semibold text-zinc-100 hover:text-indigo-300 text-left truncate cursor-pointer"
                    >
                      {entry.title}
                    </button>
                    <span className="text-xs text-zinc-500">
                      {entry.commitsCount} commits
                    </span>
                  </div>
                  {entry.summary && (
                    <p className="text-xs text-zinc-300 whitespace-pre-line">{entry.summary}</p>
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
                  className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-800 hover:text-red-400 cursor-pointer"
                  title="Excluir registro"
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
