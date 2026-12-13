"use client";

import { useState, useTransition } from "react";
import { CalendarDays, Plus, Sparkles, Trash2, X } from "lucide-react";
import type { Project, WorkAgendaEntry } from "@/db/schema";
import {
  deleteAgendaEntryAction,
  runMorningBriefingAction,
  saveAgendaEntryAction,
} from "@/app/actions/agenda";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";

interface AgendaManagerProps {
  project: Project;
  initialEntries: WorkAgendaEntry[];
}

export function AgendaManager({ project, initialEntries }: AgendaManagerProps) {
  const [showForm, setShowForm] = useState(false);
  const [workDate, setWorkDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [notes, setNotes] = useState("");
  const [commitsCount, setCommitsCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const totalCommits = initialEntries.reduce((acc, e) => acc + (e.commitsCount || 0), 0);

  function resetForm(closeAfter = true) {
    setWorkDate(new Date().toISOString().slice(0, 10));
    setTitle("");
    setSummary("");
    setNotes("");
    setCommitsCount(0);
    if (closeAfter) setShowForm(false);
  }

  function loadEntry(entry: WorkAgendaEntry) {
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
        projectId: project.id,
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
        description="Diário executivo de entregas, commits e plano diário automático das 05:00."
        projectBadge={{ name: project.name, slug: project.slug, status: project.status }}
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
                else setShowForm(true);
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

      {/* Faixa compacta de resumo */}
      <div className="flex flex-wrap items-center gap-6 border border-zinc-800 bg-zinc-900/40 px-4 py-3 text-xs text-zinc-400">
        <span>
          Dias registrados:{" "}
          <strong className="text-zinc-100">{initialEntries.length}</strong>
        </span>
        <span>
          Commits contabilizados: <strong className="text-zinc-100">{totalCommits}</strong>
        </span>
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
              Registrar Dia de Trabalho
            </h2>
            <button
              type="button"
              onClick={() => resetForm(true)}
              className="text-xs text-zinc-400 hover:text-zinc-200 cursor-pointer"
            >
              Fechar
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <input
              type="date"
              value={workDate}
              onChange={(e) => setWorkDate(e.target.value)}
              className="border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
            />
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
          Histórico de Trabalho ({initialEntries.length})
        </h3>
        {initialEntries.length === 0 ? (
          <EmptyState
            icon={<CalendarDays className="h-5 w-5" />}
            title="Nenhum dia registrado"
            description="Clique em + Registrar Dia ou gere o briefing automático de hoje."
          />
        ) : (
          <div className="space-y-2.5">
            {initialEntries.map((entry) => (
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
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
