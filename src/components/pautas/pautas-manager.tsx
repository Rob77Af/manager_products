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
  Newspaper,
  Search,
  ShieldAlert,
  Upload,
  Users,
  X,
} from "lucide-react";
import type { MuseAuthor, MusePauta, Project } from "@/db/schema";
import {
  promoteMusePautaToBlogDraftAction,
  seedMuseAuthorsAction,
  updateMuseAuthorAction,
  updateMusePautaStatusAction,
} from "@/app/actions/muse-pautas";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";

interface PautasManagerProps {
  initialPautas: MusePauta[];
  initialAuthors?: MuseAuthor[];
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

export function PautasManager({
  initialPautas,
  initialAuthors = [],
  activeProject,
}: PautasManagerProps) {
  const router = useRouter();
  const [slotFilter, setSlotFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [articleTypeFilter, setArticleTypeFilter] = useState<string>("all");
  const [dateFilter, setDateFilter] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [showAuthorsPanel, setShowAuthorsPanel] = useState<boolean>(false);
  const [avatarDrafts, setAvatarDrafts] = useState<Record<string, string>>(() =>
    Object.fromEntries(initialAuthors.map((a) => [a.id, a.avatarUrl ?? ""]))
  );
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const authorsById = useMemo(
    () => new Map(initialAuthors.map((a) => [a.id, a])),
    [initialAuthors]
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return initialPautas.filter((p) => {
      if (slotFilter !== "all" && p.slot !== slotFilter) return false;
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (articleTypeFilter !== "all" && (p.articleType ?? "pauta") !== articleTypeFilter) {
        return false;
      }
      if (dateFilter && toSaoPauloDateKey(p.generatedAt) !== dateFilter) return false;
      if (q) {
        const primaryAuthor = p.authorId ? authorsById.get(p.authorId) : null;
        const hay = [
          p.title,
          p.externalId,
          p.category,
          p.angle,
          p.summary,
          primaryAuthor?.byline ?? "",
          primaryAuthor?.name ?? "",
          primaryAuthor?.slug ?? "",
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    initialPautas,
    slotFilter,
    statusFilter,
    articleTypeFilter,
    dateFilter,
    searchQuery,
    authorsById,
  ]);

  function handleSeedAuthors() {
    setError(null);
    setFeedback(null);
    setBusyId("seed-authors");
    startTransition(async () => {
      try {
        const res = await seedMuseAuthorsAction();
        if (!res.ok) {
          setError(res.error);
        } else {
          setFeedback(
            `Seed de autores concluído: ${res.inserted} inserido(s), ${res.existing} já existente(s).`
          );
          router.refresh();
        }
      } finally {
        setBusyId(null);
      }
    });
  }

  function handleSaveAuthorAvatar(authorId: string, nextUrl: string) {
    setError(null);
    setFeedback(null);
    setBusyId(authorId);
    startTransition(async () => {
      try {
        const res = await updateMuseAuthorAction({ id: authorId, avatarUrl: nextUrl });
        if (!res.ok) {
          setError(res.error);
        } else {
          setFeedback(`Avatar de ${res.author.byline} atualizado.`);
          router.refresh();
        }
      } finally {
        setBusyId(null);
      }
    });
  }

  function handleToggleAuthorActive(author: MuseAuthor) {
    setError(null);
    setFeedback(null);
    setBusyId(author.id);
    startTransition(async () => {
      try {
        const res = await updateMuseAuthorAction({
          id: author.id,
          isActive: !author.isActive,
        });
        if (!res.ok) {
          setError(res.error);
        } else {
          setFeedback(
            `${res.author.byline} marcado como ${res.author.isActive ? "ativo" : "inativo"}.`
          );
          router.refresh();
        }
      } finally {
        setBusyId(null);
      }
    });
  }

  function handleAvatarFilePick(authorId: string, file: File | null) {
    if (!file) return;
    if (file.size > 700_000) {
      setError("Arquivo de avatar muito grande (máximo ~700KB). Comprima antes de enviar.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      if (!dataUrl) return;
      setAvatarDrafts((prev) => ({ ...prev, [authorId]: dataUrl }));
      handleSaveAuthorAvatar(authorId, dataUrl);
    };
    reader.readAsDataURL(file);
  }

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
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAuthorsPanel((v) => !v)}
              className="inline-flex items-center gap-1.5 border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-zinc-200 hover:border-amber-400/50 hover:text-amber-300 cursor-pointer"
            >
              <Users className="h-3.5 w-3.5" />
              Autores Virtuais ({initialAuthors.filter((a) => a.isActive).length})
            </button>
            <span className="inline-flex items-center gap-1 border border-indigo-500/40 bg-indigo-500/15 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-indigo-300">
              <Bot className="h-3.5 w-3.5" />
              Origem: Muse
            </span>
          </div>
        }
      />

      {showAuthorsPanel && (
        <section className="border border-zinc-800 bg-zinc-900/60 p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-3">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-200">
                Autores Virtuais (BOTs) · Strategic Daily
              </h2>
              <p className="text-[11px] text-zinc-400">
                Autores ativos são expostos em GET /api/muse/contexto e vinculados via author.slug no import.
              </p>
            </div>
            <button
              type="button"
              disabled={isPending && busyId === "seed-authors"}
              onClick={handleSeedAuthors}
              className="border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold uppercase text-amber-300 hover:bg-amber-500/20 disabled:opacity-50 cursor-pointer"
            >
              Popular Seed Idempotente
            </button>
          </div>

          {initialAuthors.length === 0 ? (
            <p className="text-xs text-zinc-400">
              Nenhum autor virtual cadastrado. Clique em &ldquo;Popular Seed Idempotente&rdquo; ou rode{" "}
              <code className="font-mono text-zinc-200">npm run db:seed:muse-authors</code>.
            </p>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
              {initialAuthors.map((author) => {
                const draftUrl = avatarDrafts[author.id] ?? author.avatarUrl ?? "";
                const isBusy = isPending && busyId === author.id;
                return (
                  <div
                    key={author.id}
                    className="border border-zinc-800 bg-zinc-950 p-3 space-y-2.5 flex flex-col justify-between"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {author.avatarUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={author.avatarUrl}
                              alt={author.name}
                              className="h-10 w-10 rounded-full object-cover border border-zinc-700 shrink-0"
                            />
                          ) : (
                            <div className="h-10 w-10 rounded-full bg-zinc-900 border border-zinc-700 flex items-center justify-center text-zinc-400 shrink-0">
                              <Bot className="h-4 w-4" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-zinc-100 truncate">
                              {author.byline}
                            </p>
                            <p className="text-[11px] text-zinc-400 truncate">{author.name}</p>
                            <p className="text-[10px] font-mono text-zinc-500">{author.slug}</p>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleToggleAuthorActive(author)}
                          className={`border px-1.5 py-0.5 text-[10px] font-semibold uppercase cursor-pointer ${
                            author.isActive
                              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                              : "border-zinc-700 bg-zinc-900 text-zinc-500"
                          }`}
                        >
                          {author.isActive ? "Ativo" : "Inativo"}
                        </button>
                      </div>

                      <p className="text-[11px] text-zinc-300">{author.role}</p>
                      <p className="text-[10px] text-zinc-500">{author.region}</p>

                      {Array.isArray(author.beats) && author.beats.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {author.beats.map((b) => (
                            <span
                              key={b}
                              className="border border-zinc-800 bg-zinc-900 px-1.5 py-0.5 text-[10px] text-zinc-400"
                            >
                              {b}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="pt-2 border-t border-zinc-800/80 space-y-1.5">
                      <label className="block text-[10px] uppercase tracking-wider text-zinc-500">
                        Avatar (URL ou Upload PNG/JPG/WEBP)
                      </label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={draftUrl}
                          onChange={(e) =>
                            setAvatarDrafts((prev) => ({ ...prev, [author.id]: e.target.value }))
                          }
                          placeholder="https://... ou /avatars/..."
                          className="flex-1 min-w-0 border border-zinc-800 bg-zinc-900 px-2 py-1 text-[11px] text-zinc-200"
                        />
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleSaveAuthorAvatar(author.id, draftUrl)}
                          className="border border-zinc-700 bg-zinc-800 px-2 py-1 text-[10px] font-semibold uppercase text-zinc-200 hover:bg-zinc-700 cursor-pointer shrink-0"
                        >
                          Salvar
                        </button>
                      </div>
                      <label className="inline-flex items-center gap-1.5 text-[10px] text-indigo-300 hover:text-indigo-200 cursor-pointer">
                        <Upload className="h-3 w-3" />
                        <span>Subir arquivo de imagem (até 700KB)</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="hidden"
                          onChange={(e) =>
                            handleAvatarFilePick(author.id, e.target.files?.[0] ?? null)
                          }
                        />
                      </label>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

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

        <select
          value={articleTypeFilter}
          onChange={(e) => setArticleTypeFilter(e.target.value)}
          aria-label="Filtrar por tipo de matéria"
          className="border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-200"
        >
          <option value="all">Todos os tipos</option>
          <option value="pauta">Pauta</option>
          <option value="materia_propria">Matéria Própria</option>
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

        {(dateFilter ||
          slotFilter !== "all" ||
          statusFilter !== "all" ||
          articleTypeFilter !== "all" ||
          searchQuery) && (
          <button
            type="button"
            onClick={() => {
              setDateFilter("");
              setSlotFilter("all");
              setStatusFilter("all");
              setArticleTypeFilter("all");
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
            const primaryAuthor = pauta.authorId ? authorsById.get(pauta.authorId) ?? null : null;
            const coauthors = (Array.isArray(pauta.coauthorIds) ? pauta.coauthorIds : [])
              .map((cid) => authorsById.get(cid))
              .filter((a): a is MuseAuthor => Boolean(a));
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
                    <span
                      className={`border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide inline-flex items-center gap-1 ${
                        pauta.articleType === "materia_propria"
                          ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                          : "border-zinc-700 bg-zinc-900 text-zinc-300"
                      }`}
                    >
                      <Newspaper className="h-2.5 w-2.5" />
                      {pauta.articleType === "materia_propria" ? "Matéria Própria" : "Pauta"}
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

                {(primaryAuthor || coauthors.length > 0 || pauta.primarySource || pauta.disclosure) && (
                  <div className="flex flex-wrap items-center gap-2 text-[11px] border border-zinc-800/80 bg-zinc-950/70 px-2.5 py-1.5">
                    {primaryAuthor && (
                      <span className="inline-flex items-center gap-1.5 text-zinc-200 font-semibold">
                        {primaryAuthor.avatarUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={primaryAuthor.avatarUrl}
                            alt={primaryAuthor.name}
                            className="h-4 w-4 rounded-full object-cover border border-zinc-700"
                          />
                        ) : (
                          <Bot className="h-3.5 w-3.5 text-emerald-400" />
                        )}
                        <span>{primaryAuthor.byline}</span>
                      </span>
                    )}
                    {coauthors.length > 0 && (
                      <span className="text-zinc-400">
                        + {coauthors.map((c) => c.byline).join(", ")}
                      </span>
                    )}
                    {pauta.primarySource && (
                      <a
                        href={pauta.primarySource.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-indigo-300 hover:underline"
                      >
                        <span>
                          Fonte primária: {pauta.primarySource.publisher || "Link"}
                        </span>
                        <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    )}
                    {pauta.disclosure && (
                      <span
                        title={pauta.disclosure}
                        className="inline-flex items-center gap-1 text-amber-300/90"
                      >
                        <ShieldAlert className="h-3 w-3" />
                        <span>Disclosure</span>
                      </span>
                    )}
                  </div>
                )}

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
