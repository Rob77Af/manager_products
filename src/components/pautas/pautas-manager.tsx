"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bot,
  ExternalLink,
  FilePlus2,
  Filter,
  Inbox,
  Search,
  X,
} from "lucide-react";
import type { MusePauta, Project } from "@/db/schema";
import {
  promoteMusePautaToBlogDraftAction,
  updateMusePautaStatusAction,
} from "@/app/actions/muse-pautas";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";

interface PautasManagerProps {
  initialPautas: MusePauta[];
  activeProject: Project | null;
}

const SLOT_LABELS: Record<string, string> = {
  manha: "Manhã",
  tarde: "Tarde",
  noite: "Noite",
  extra: "Extra",
};

const STATUS_STYLES: Record<string, { label: string; classes: string }> = {
  pauta: {
    label: "Pauta",
    classes: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  },
  rascunho: {
    label: "Rascunho",
    classes: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30",
  },
  publicada: {
    label: "Publicada",
    classes: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  },
  descartada: {
    label: "Descartada",
    classes: "bg-zinc-800 text-zinc-400 border-zinc-700",
  },
};

const DATE_KEY_FORMATTER = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Sao_Paulo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const DATETIME_FORMATTER = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

function toSaoPauloDateKey(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return DATE_KEY_FORMATTER.format(date);
}

function formatDateTime(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return DATETIME_FORMATTER.format(date);
}

export function PautasManager({ initialPautas, activeProject }: PautasManagerProps) {
  const router = useRouter();
  const [slotFilter, setSlotFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [dateFilter, setDateFilter] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return initialPautas.filter((p) => {
      if (slotFilter !== "all" && p.slot !== slotFilter) return false;
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (dateFilter && toSaoPauloDateKey(p.generatedAt) !== dateFilter) return false;
      if (q) {
        const hay = [
          p.title,
          p.externalId,
          p.category,
          p.angle,
          p.summary,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [initialPautas, slotFilter, statusFilter, dateFilter, searchQuery]);

  function handleStatusChange(
    id: string,
    nextStatus: "pauta" | "rascunho" | "publicada" | "descartada"
  ) {
    setError(null);
    setFeedback(null);
    setBusyId(id);
    startTransition(async () => {
      try {
        const res = await updateMusePautaStatusAction(id, nextStatus);
        if (!res.ok) {
          setError(res.error);
        } else {
          setFeedback(`Status atualizado para "${nextStatus}".`);
          router.refresh();
        }
      } finally {
        setBusyId(null);
      }
    });
  }

  function handlePromoteToBlog(pautaId: string) {
    if (!activeProject) {
      setError("Selecione um projeto ativo para criar o rascunho no Blog.");
      return;
    }
    setError(null);
    setFeedback(null);
    setBusyId(pautaId);
    startTransition(async () => {
      try {
        const res = await promoteMusePautaToBlogDraftAction(pautaId, activeProject.id);
        if (!res.ok) {
          setError(res.error);
        } else {
          setFeedback(
            res.alreadyExists
              ? "Esta pauta já possui um rascunho vinculado no Blog."
              : `Rascunho criado no Blog (${activeProject.name}) como "draft".`
          );
          router.refresh();
        }
      } finally {
        setBusyId(null);
      }
    });
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Pautas Editoriais · Muse"
        description="Pautas recebidas via POST /api/muse/pautas/import entram sempre como rascunho/pauta para revisão humana."
        projectBadge={
          activeProject
            ? {
                name: activeProject.name,
                slug: activeProject.slug,
                status: activeProject.status,
              }
            : undefined
        }
        actions={
          <span className="inline-flex items-center gap-1 border border-indigo-500/40 bg-indigo-500/15 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-indigo-300">
            <Bot className="h-3.5 w-3.5" />
            Origem: Muse
          </span>
        }
      />

      {error && (
        <div className="border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-200">
          {error}
        </div>
      )}
      {feedback && (
        <div className="border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200 flex items-center justify-between gap-2">
          <span>{feedback}</span>
          <Link href="/blog" className="underline hover:text-white">
            Abrir Blog &amp; CMS
          </Link>
        </div>
      )}

      {/* Filtros */}
      <section className="border border-zinc-800 bg-zinc-900/50 p-3 flex flex-wrap items-center gap-2.5">
        <div className="inline-flex items-center gap-1.5 text-xs text-zinc-400 pr-1">
          <Filter className="h-3.5 w-3.5" />
          Filtros:
        </div>

        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          aria-label="Filtrar por data"
          className="border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-200"
        />

        <select
          value={slotFilter}
          onChange={(e) => setSlotFilter(e.target.value)}
          aria-label="Filtrar por slot"
          className="border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-200"
        >
          <option value="all">Todos os slots</option>
          <option value="manha">Manhã</option>
          <option value="tarde">Tarde</option>
          <option value="noite">Noite</option>
          <option value="extra">Extra</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filtrar por status"
          className="border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-200"
        >
          <option value="all">Todos os status</option>
          <option value="pauta">Pauta</option>
          <option value="rascunho">Rascunho</option>
          <option value="publicada">Publicada</option>
          <option value="descartada">Descartada</option>
        </select>

        <div className="relative flex-1 min-w-[200px]">
          <Search className="h-3.5 w-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por título, categoria ou external_id..."
            className="w-full border border-zinc-800 bg-zinc-950 pl-8 pr-7 py-1.5 text-xs text-zinc-200"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-200 cursor-pointer"
              aria-label="Limpar busca"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {(dateFilter || slotFilter !== "all" || statusFilter !== "all" || searchQuery) && (
          <button
            type="button"
            onClick={() => {
              setDateFilter("");
              setSlotFilter("all");
              setStatusFilter("all");
              setSearchQuery("");
            }}
            className="text-xs text-zinc-400 hover:text-zinc-100 underline cursor-pointer"
          >
            Limpar
          </button>
        )}
      </section>

      {/* Lista */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<Inbox className="h-5 w-5" />}
          title="Nenhuma pauta encontrada"
          description={
            initialPautas.length === 0
              ? "Envie um lote para POST /api/muse/pautas/import para visualizar pautas aqui."
              : "Nenhuma pauta corresponde aos filtros selecionados."
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((pauta) => {
            const st = STATUS_STYLES[pauta.status] ?? STATUS_STYLES.pauta;
            const sources = Array.isArray(pauta.sources) ? pauta.sources : [];
            const isBusy = isPending && busyId === pauta.id;

            return (
              <article
                key={pauta.id}
                className="border border-zinc-800 bg-zinc-900/50 p-4 space-y-3 hover:border-zinc-700 transition-colors"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="border border-indigo-500/40 bg-indigo-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-300">
                      Muse
                    </span>
                    <span className="border border-zinc-700 bg-zinc-950 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-zinc-200">
                      Slot: {SLOT_LABELS[pauta.slot] ?? pauta.slot}
                    </span>
                    <span className="border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-300">
                      Prioridade P{pauta.priority}
                    </span>
                    <span
                      className={`border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${st.classes}`}
                    >
                      {st.label}
                    </span>
                    <span className="border border-zinc-800 bg-zinc-950 px-2 py-0.5 text-[10px] uppercase text-zinc-400">
                      {pauta.category}
                    </span>
                  </div>

                  <div className="text-[11px] text-zinc-500 flex items-center gap-2">
                    <span className="font-mono">{pauta.externalId}</span>
                    <span>·</span>
                    <span>{formatDateTime(pauta.generatedAt)}</span>
                  </div>
                </div>

                <div className="space-y-1">
                  <Link
                    href={`/pautas/${pauta.id}`}
                    className="text-base font-semibold text-zinc-100 hover:text-indigo-300 transition-colors block"
                  >
                    {pauta.title}
                  </Link>
                  {pauta.angle && (
                    <p className="text-xs text-indigo-200/80">{pauta.angle}</p>
                  )}
                  {pauta.summary && (
                    <p className="text-xs text-zinc-400 line-clamp-2">{pauta.summary}</p>
                  )}
                </div>

                {sources.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    <span className="text-[11px] text-zinc-500">Fontes:</span>
                    {sources.slice(0, 4).map((src, idx) => (
                      <a
                        key={`${src.url}-${idx}`}
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 border border-zinc-800 bg-zinc-950 px-2 py-0.5 text-[11px] text-zinc-300 hover:border-indigo-500/50 hover:text-indigo-200"
                      >
                        <span className="truncate max-w-[200px]">
                          {src.publisher || src.title}
                        </span>
                        <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                      </a>
                    ))}
                  </div>
                )}

                <div className="pt-2.5 border-t border-zinc-800/80 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/pautas/${pauta.id}`}
                      className="border border-zinc-700 bg-zinc-800 px-2.5 py-1 text-xs font-medium text-zinc-200 hover:bg-zinc-700"
                    >
                      Ver pauta completa
                    </Link>

                    {pauta.blogPostId ? (
                      <Link
                        href="/blog"
                        className="border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20"
                      >
                        Rascunho criado no Blog
                      </Link>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy || !activeProject}
                        onClick={() => handlePromoteToBlog(pauta.id)}
                        className="border border-indigo-500/40 bg-indigo-500/15 px-2.5 py-1 text-xs font-medium text-indigo-200 hover:bg-indigo-500/25 disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <FilePlus2 className="h-3.5 w-3.5" />
                        Criar rascunho no Blog
                      </button>
                    )}
                  </div>

                  <select
                    value={pauta.status}
                    disabled={isBusy}
                    onChange={(e) =>
                      handleStatusChange(
                        pauta.id,
                        e.target.value as "pauta" | "rascunho" | "publicada" | "descartada"
                      )
                    }
                    aria-label="Alterar status da pauta"
                    className="border border-zinc-700 bg-zinc-950 px-2 py-1 text-xs text-zinc-200"
                  >
                    <option value="pauta">Status: Pauta</option>
                    <option value="rascunho">Status: Rascunho</option>
                    <option value="publicada">Status: Publicada</option>
                    <option value="descartada">Status: Descartada</option>
                  </select>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
