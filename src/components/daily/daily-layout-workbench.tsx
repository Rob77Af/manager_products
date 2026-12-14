"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowUpDown,
  Check,
  Eye,
  EyeOff,
  FileText,
  Image as ImageIcon,
  Newspaper,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import type { BlogPost, Project } from "@/db/schema";
import {
  resetDailyLayoutAction,
  saveDailyLayoutAction,
} from "@/app/actions/daily-layout";
import {
  DAILY_SLOTS,
  DAILY_SLOT_KEYS,
  DEFAULT_DAILY_SUBTITLE,
  type DailyLayoutConfig,
  type DailySlotKey,
} from "@/lib/daily-layout";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { EmptyState } from "@/components/ui/empty-state";

interface DailyLayoutWorkbenchProps {
  project: Project;
  initialPosts: BlogPost[];
  initialLayout: DailyLayoutConfig;
  studioEnabled: boolean;
  blogEnabled: boolean;
}

const SLOT_SHORT_LABELS: Record<DailySlotKey, string> = {
  lead: "MANCHETE",
  feature: "ILUSTRADA",
  teaser1: "CHAMADA 1",
  teaser2: "CHAMADA 2",
  teaser3: "CHAMADA 3",
  bottom: "INFERIOR",
  side: "LATERAL",
};

function formatDateBr(value?: Date | string | null): string {
  if (!value) return "Sem data";
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "Sem data";
  return d.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function normalizeIsoDate(value?: Date | string | null): string {
  if (!value) return "";
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

export function DailyLayoutWorkbench({
  project,
  initialPosts,
  initialLayout,
  studioEnabled,
  blogEnabled,
}: DailyLayoutWorkbenchProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [layout, setLayout] = useState<DailyLayoutConfig>(initialLayout);
  const [activeSlot, setActiveSlot] = useState<DailySlotKey>("lead");
  const [isDirty, setIsDirty] = useState(false);

  const [statusFilter, setStatusFilter] = useState<
    "published" | "pending_review" | "draft" | "all"
  >("published");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [coverFilter, setCoverFilter] = useState<"all" | "with_cover" | "no_cover">("all");
  const [searchQuery, setSearchQuery] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const postById = useMemo(
    () => new Map(initialPosts.map((p) => [p.id, p])),
    [initialPosts]
  );

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const p of initialPosts) {
      if (p.category?.trim()) set.add(p.category.trim());
    }
    return Array.from(set).sort();
  }, [initialPosts]);

  const publishedPool = useMemo(
    () => initialPosts.filter((p) => p.status === "published"),
    [initialPosts]
  );

  // Mapa reverso: postId -> slotKey atribuído manualmente
  const assignedSlotByPostId = useMemo(() => {
    const map = new Map<string, DailySlotKey>();
    for (const key of DAILY_SLOT_KEYS) {
      const postId = layout.slots[key];
      if (postId) map.set(postId, key);
    }
    return map;
  }, [layout.slots]);

  const hiddenSet = useMemo(
    () => new Set(layout.hiddenPostIds),
    [layout.hiddenPostIds]
  );

  // Pré-visualização resolvida: respeita slots manuais e completa vazios com publicadas não ocultas
  const resolvedPreview = useMemo(() => {
    const usedIds = new Set<string>();
    const result: Record<
      DailySlotKey,
      { post: BlogPost | null; source: "manual" | "auto" | "empty" }
    > = {
      lead: { post: null, source: "empty" },
      feature: { post: null, source: "empty" },
      teaser1: { post: null, source: "empty" },
      teaser2: { post: null, source: "empty" },
      teaser3: { post: null, source: "empty" },
      bottom: { post: null, source: "empty" },
      side: { post: null, source: "empty" },
    };

    for (const key of DAILY_SLOT_KEYS) {
      const manualId = layout.slots[key];
      if (manualId) {
        const found = postById.get(manualId);
        if (found) {
          result[key] = { post: found, source: "manual" };
          usedIds.add(found.id);
        }
      }
    }

    const autoCandidates = publishedPool.filter((p) => {
      if (usedIds.has(p.id)) return false;
      if (hiddenSet.has(p.id)) return false;
      if (layout.editionDate) {
        const postDate = normalizeIsoDate(p.publishedAt ?? p.createdAt);
        if (postDate !== layout.editionDate) return false;
      }
      return true;
    });

    let cursor = 0;
    for (const key of DAILY_SLOT_KEYS) {
      if (result[key].post) continue;
      const next = autoCandidates[cursor];
      if (next) {
        result[key] = { post: next, source: "auto" };
        usedIds.add(next.id);
        cursor++;
      }
    }

    return result;
  }, [layout, postById, publishedPool, hiddenSet]);

  const filteredPosts = useMemo(() => {
    return initialPosts.filter((post) => {
      if (statusFilter !== "all" && post.status !== statusFilter) return false;
      if (categoryFilter !== "all" && post.category !== categoryFilter) return false;
      if (coverFilter === "with_cover" && !post.coverImageUrl) return false;
      if (coverFilter === "no_cover" && Boolean(post.coverImageUrl)) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          post.title.toLowerCase().includes(q) ||
          post.deck.toLowerCase().includes(q) ||
          post.category.toLowerCase().includes(q) ||
          post.authorName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [initialPosts, statusFilter, categoryFilter, coverFilter, searchQuery]);

  const assignedCount = Object.values(layout.slots).filter(Boolean).length;
  const activeSlotDef = DAILY_SLOTS.find((s) => s.key === activeSlot) ?? DAILY_SLOTS[0];

  function assignPostToSlot(postId: string, targetSlot: DailySlotKey) {
    setLayout((prev) => {
      const nextSlots: Partial<Record<DailySlotKey, string>> = { ...prev.slots };
      // Remove duplicidade em outros slots
      for (const key of DAILY_SLOT_KEYS) {
        if (nextSlots[key] === postId) {
          delete nextSlots[key];
        }
      }
      nextSlots[targetSlot] = postId;
      return {
        ...prev,
        slots: nextSlots,
        hiddenPostIds: prev.hiddenPostIds.filter((id) => id !== postId),
      };
    });
    setIsDirty(true);
    setNotice(null);
  }

  function clearSlot(slotKey: DailySlotKey) {
    setLayout((prev) => {
      const nextSlots = { ...prev.slots };
      delete nextSlots[slotKey];
      return { ...prev, slots: nextSlots };
    });
    setIsDirty(true);
  }

  function swapWithLead(slotKey: DailySlotKey) {
    if (slotKey === "lead") return;
    setLayout((prev) => {
      const nextSlots = { ...prev.slots };
      const leadId = nextSlots.lead ?? resolvedPreview.lead.post?.id;
      const otherId = nextSlots[slotKey] ?? resolvedPreview[slotKey].post?.id;
      if (otherId) nextSlots.lead = otherId;
      else delete nextSlots.lead;
      if (leadId) nextSlots[slotKey] = leadId;
      else delete nextSlots[slotKey];
      return { ...prev, slots: nextSlots };
    });
    setIsDirty(true);
  }

  function toggleHiddenPost(postId: string) {
    setLayout((prev) => {
      const isHidden = prev.hiddenPostIds.includes(postId);
      if (isHidden) {
        return {
          ...prev,
          hiddenPostIds: prev.hiddenPostIds.filter((id) => id !== postId),
        };
      }
      const nextSlots = { ...prev.slots };
      for (const key of DAILY_SLOT_KEYS) {
        if (nextSlots[key] === postId) delete nextSlots[key];
      }
      return {
        ...prev,
        slots: nextSlots,
        hiddenPostIds: [...prev.hiddenPostIds, postId],
      };
    });
    setIsDirty(true);
  }

  function handleAutoFill() {
    const candidates = publishedPool.filter((p) => !hiddenSet.has(p.id));
    if (candidates.length === 0) {
      setError("Não há matérias publicadas visíveis para preencher a capa.");
      return;
    }
    const nextSlots: Partial<Record<DailySlotKey, string>> = {};
    // Prioriza matéria com capa para Reportagem Ilustrada (feature) se possível
    const withCover = candidates.find((p) => Boolean(p.coverImageUrl));
    const remaining = [...candidates];
    if (withCover && remaining.length > 1) {
      const leadCandidate = remaining.find((p) => p.id !== withCover.id) ?? remaining[0];
      nextSlots.lead = leadCandidate.id;
      nextSlots.feature = withCover.id;
      const rest = remaining.filter(
        (p) => p.id !== leadCandidate.id && p.id !== withCover.id
      );
      (["teaser1", "teaser2", "teaser3", "bottom", "side"] as DailySlotKey[]).forEach(
        (slot, idx) => {
          if (rest[idx]) nextSlots[slot] = rest[idx].id;
        }
      );
    } else {
      DAILY_SLOT_KEYS.forEach((slot, idx) => {
        if (remaining[idx]) nextSlots[slot] = remaining[idx].id;
      });
    }

    setLayout((prev) => ({ ...prev, slots: nextSlots }));
    setIsDirty(true);
    setError(null);
    setNotice("Capa preenchida com as matérias publicadas mais recentes. Salve para aplicar.");
  }

  function handleClearCover() {
    setLayout((prev) => ({ ...prev, slots: {} }));
    setIsDirty(true);
    setNotice("Slots manuais limpos — o jornal voltará para ordem automática ao salvar.");
  }

  function handleSave() {
    setError(null);
    setNotice(null);
    startTransition(async () => {
      const res = await saveDailyLayoutAction({
        projectId: project.id,
        layout,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setLayout(res.layout);
      setIsDirty(false);
      setNotice("Diagramação do Strategic Daily salva e publicada para a API.");
      router.refresh();
    });
  }

  function handleResetServer() {
    if (!confirm("Restaurar a capa do Strategic Daily para ordem 100% automática?")) return;
    setError(null);
    startTransition(async () => {
      const res = await resetDailyLayoutAction(project.id);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setLayout(res.layout);
      setIsDirty(false);
      setNotice("Diagramação restaurada para modo automático.");
      router.refresh();
    });
  }

  function renderPreviewSlotCard(
    slotKey: DailySlotKey,
    titleSizeClass = "text-sm",
    compact = false
  ) {
    const slotDef = DAILY_SLOTS.find((s) => s.key === slotKey)!;
    const entry = resolvedPreview[slotKey];
    const post = entry.post;
    const isSelected = activeSlot === slotKey;

    return (
      <div
        onClick={() => setActiveSlot(slotKey)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") setActiveSlot(slotKey);
        }}
        className={`border p-2.5 transition-all cursor-pointer flex flex-col gap-1.5 ${
          isSelected
            ? "border-[#111111] ring-2 ring-[#F5C518] bg-white"
            : "border-[#CFC9BE] bg-[#F8F6F0] hover:border-[#111111]"
        }`}
      >
        <div className="flex items-center justify-between gap-1 text-[9px] font-bold uppercase tracking-wider">
          <span className="text-[#111111]">
            {slotDef.shortLabel}
            {isSelected ? " · SELECIONADO" : ""}
          </span>
          <span
            className={`px-1 py-0.5 ${
              entry.source === "manual"
                ? "bg-[#111111] text-[#F5C518]"
                : entry.source === "auto"
                  ? "bg-[#E6E2D8] text-[#3A3A3A]"
                  : "bg-red-100 text-red-700"
            }`}
          >
            {entry.source === "manual"
              ? "MANUAL"
              : entry.source === "auto"
                ? "AUTO"
                : "VAZIO"}
          </span>
        </div>

        {post ? (
          <>
            {!compact && post.coverImageUrl && (
              <div className="w-full aspect-[16/9] overflow-hidden border border-[#111111] bg-[#E6E2D8]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={post.coverImageUrl}
                  alt={post.title}
                  className="w-full h-full object-cover grayscale contrast-125"
                />
              </div>
            )}
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#3A3A3A]">
              {post.category}
            </p>
            <p className={`font-bold leading-tight text-[#111111] line-clamp-2 ${titleSizeClass}`}>
              {post.title}
            </p>
            {!compact && post.deck && (
              <p className="text-[11px] italic text-[#3A3A3A] line-clamp-2">{post.deck}</p>
            )}
            {slotKey === "feature" && !post.coverImageUrl && (
              <p className="text-[10px] font-semibold text-red-700 flex items-center gap-1">
                <AlertTriangle className="h-3 w-3 shrink-0" />
                Sem foto de capa (16:9)
              </p>
            )}
            <div className="mt-auto pt-1 flex items-center justify-between gap-1 border-t border-[#CFC9BE]">
              <span className="text-[9px] uppercase text-[#555]">
                {post.status === "published" ? "Publicada" : "Não publicada!"}
              </span>
              <div className="flex items-center gap-1">
                {slotKey !== "lead" && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      swapWithLead(slotKey);
                    }}
                    title="Promover para Manchete"
                    className="px-1 py-0.5 text-[9px] font-bold border border-[#111111]/40 text-[#111111] hover:bg-[#111111] hover:text-white cursor-pointer"
                  >
                    <ArrowUpDown className="h-2.5 w-2.5 inline mr-0.5" />
                    Capa
                  </button>
                )}
                {entry.source === "manual" && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      clearSlot(slotKey);
                    }}
                    title="Limpar slot"
                    className="px-1 py-0.5 text-[9px] font-bold border border-red-700/40 text-red-700 hover:bg-red-700 hover:text-white cursor-pointer"
                  >
                    <X className="h-2.5 w-2.5" />
                  </button>
                )}
              </div>
            </div>
          </>
        ) : (
          <p className="text-[11px] italic text-[#555] py-3">
            Clique aqui e selecione uma matéria à esquerda para ocupar este espaço.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Diagramação Strategic Daily"
        description="Selecione com clareza quais matérias ocupam cada posição da primeira página do jornal e oculte ou reorganize a edição antes de publicar."
        projectBadge={{ name: project.name, slug: project.slug, status: project.status }}
        actions={
          <>
            {blogEnabled && (
              <Link
                href="/blog"
                className="inline-flex items-center gap-2 border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
              >
                <FileText className="h-3.5 w-3.5 text-indigo-400" />
                Abrir Blog &amp; CMS
              </Link>
            )}
            <button
              type="button"
              onClick={handleAutoFill}
              className="inline-flex items-center gap-2 border border-amber-500/40 bg-amber-500/15 px-3.5 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-500/25 cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Auto-preencher (7 recentes)
            </button>
            <button
              type="button"
              onClick={handleClearCover}
              className="inline-flex items-center gap-2 border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs text-zinc-300 hover:bg-zinc-800 cursor-pointer"
            >
              Limpar Capa
            </button>
            <button
              type="button"
              disabled={isPending}
              onClick={handleResetServer}
              title="Restaurar configuração automática no servidor"
              className="inline-flex items-center gap-1.5 border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs text-zinc-300 hover:bg-zinc-800 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Auto
            </button>
            <button
              type="button"
              disabled={isPending}
              onClick={handleSave}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                isDirty
                  ? "bg-amber-500 text-black hover:bg-amber-400"
                  : "bg-indigo-600 text-white hover:bg-indigo-500"
              }`}
            >
              <Save className="h-3.5 w-3.5" />
              {isPending
                ? "Salvando..."
                : isDirty
                  ? "Salvar Diagramação*"
                  : "Salvar Diagramação"}
            </button>
          </>
        }
      />

      {error && (
        <p className="text-sm text-red-300 bg-red-500/10 border border-red-500/30 px-4 py-2.5">
          {error}
        </p>
      )}

      {notice && (
        <p className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 px-4 py-2.5 flex items-center gap-2">
          <Check className="h-3.5 w-3.5 shrink-0" />
          <span>{notice}</span>
        </p>
      )}

      {/* Barra de configuração da edição */}
      <section className="border border-zinc-800 bg-zinc-900/50 p-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
        <div className="md:col-span-6">
          <label className="block text-xs text-zinc-400 mb-1">
            Subtítulo da Edição (faixa abaixo do título Strategic Daily)
          </label>
          <input
            value={layout.editionSubtitle}
            onChange={(e) => {
              setLayout((prev) => ({ ...prev, editionSubtitle: e.target.value }));
              setIsDirty(true);
            }}
            placeholder={DEFAULT_DAILY_SUBTITLE}
            className="w-full border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-zinc-100"
          />
        </div>
        <div className="md:col-span-3">
          <label className="block text-xs text-zinc-400 mb-1">
            Filtrar Edição por Data (opcional)
          </label>
          <div className="flex gap-1.5">
            <input
              type="date"
              value={layout.editionDate}
              onChange={(e) => {
                setLayout((prev) => ({ ...prev, editionDate: e.target.value }));
                setIsDirty(true);
              }}
              className="w-full border border-zinc-700 bg-zinc-950 px-2.5 py-2 text-xs text-zinc-100"
            />
            {layout.editionDate && (
              <button
                type="button"
                onClick={() => {
                  setLayout((prev) => ({ ...prev, editionDate: "" }));
                  setIsDirty(true);
                }}
                className="border border-zinc-700 px-2 text-xs text-zinc-400 hover:text-zinc-200 cursor-pointer"
                title="Usar data automática"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
        <div className="md:col-span-3 flex flex-col gap-1 text-xs text-zinc-400">
          <span>
            Posições fixadas: <strong className="text-zinc-100">{assignedCount}/7</strong>
          </span>
          <span>
            Matérias ocultas da capa:{" "}
            <strong className="text-zinc-100">{layout.hiddenPostIds.length}</strong>
          </span>
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Esquerda: Seleção Editorial Clara */}
        <section className="xl:col-span-5 border border-zinc-800 bg-zinc-900/40 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-200">
                Seleção Editorial ({filteredPosts.length})
              </h2>
              <p className="text-[11px] text-amber-300 mt-0.5">
                Slot ativo: <strong>{activeSlotDef.label}</strong> ({activeSlotDef.ratioHint})
              </p>
            </div>
          </div>

          <div className="relative">
            <Search className="h-3.5 w-3.5 text-zinc-500 absolute left-2.5 top-2.5" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por título, linha-fina, autor..."
              className="w-full border border-zinc-800 bg-zinc-950 pl-8 pr-3 py-1.5 text-xs text-zinc-100"
            />
          </div>

          <div className="flex flex-wrap gap-1">
            {[
              { id: "published" as const, label: "Publicadas" },
              { id: "pending_review" as const, label: "Em revisão" },
              { id: "draft" as const, label: "Rascunhos" },
              { id: "all" as const, label: "Todas" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-2 py-1 text-[11px] border cursor-pointer ${
                  statusFilter === tab.id
                    ? "border-indigo-500/60 bg-indigo-500/20 text-indigo-200"
                    : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <select
              aria-label="Filtrar por categoria"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-xs text-zinc-200"
            >
              <option value="all">Todas categorias</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <select
              aria-label="Filtrar por imagem de capa"
              value={coverFilter}
              onChange={(e) =>
                setCoverFilter(e.target.value as "all" | "with_cover" | "no_cover")
              }
              className="border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-xs text-zinc-200"
            >
              <option value="all">Capa: Todas</option>
              <option value="with_cover">Somente com capa</option>
              <option value="no_cover">Sem capa</option>
            </select>
          </div>

          {filteredPosts.length === 0 ? (
            <EmptyState
              icon={<Newspaper className="h-5 w-5" />}
              title="Nenhuma matéria nesse filtro"
              description="Altere o filtro acima ou publique matérias em Blog & CMS."
            />
          ) : (
            <div className="space-y-2.5 max-h-[760px] overflow-y-auto pr-1">
              {filteredPosts.map((post) => {
                const assignedSlot = assignedSlotByPostId.get(post.id);
                const isHidden = hiddenSet.has(post.id);
                const isAssignedToActive = assignedSlot === activeSlot;

                return (
                  <div
                    key={post.id}
                    className={`border p-3 space-y-2 transition-colors ${
                      isAssignedToActive
                        ? "border-amber-400/70 bg-amber-500/10"
                        : assignedSlot
                          ? "border-emerald-500/40 bg-emerald-950/15"
                          : isHidden
                            ? "border-zinc-800/60 bg-zinc-950/40 opacity-60"
                            : "border-zinc-800 bg-zinc-950/80"
                    }`}
                  >
                    <div className="flex gap-2.5">
                      <div className="w-20 h-14 shrink-0 border border-zinc-800 bg-zinc-900 overflow-hidden flex items-center justify-center">
                        {post.coverImageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={post.coverImageUrl}
                            alt={post.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-[9px] uppercase text-zinc-500 text-center px-1">
                            Sem capa
                          </span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StatusBadge status={post.status} />
                          <span className="text-[10px] uppercase tracking-wider text-zinc-400">
                            {post.category}
                          </span>
                          {assignedSlot && (
                            <span className="bg-amber-500/20 border border-amber-500/40 px-1.5 py-0.5 text-[9px] font-bold text-amber-300">
                              {SLOT_SHORT_LABELS[assignedSlot]}
                            </span>
                          )}
                          {isHidden && (
                            <span className="bg-zinc-800 px-1.5 py-0.5 text-[9px] uppercase text-zinc-400">
                              Oculta da capa
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-semibold text-zinc-100 line-clamp-2">
                          {post.title}
                        </p>
                        {post.deck && (
                          <p className="text-[11px] text-zinc-400 line-clamp-1">{post.deck}</p>
                        )}
                        <p className="text-[10px] text-zinc-500">
                          {post.authorName} · {formatDateBr(post.publishedAt ?? post.createdAt)}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-zinc-800/80">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => assignPostToSlot(post.id, activeSlot)}
                          className={`px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                            isAssignedToActive
                              ? "bg-amber-500 text-black"
                              : "bg-indigo-600 text-white hover:bg-indigo-500"
                          }`}
                        >
                          {isAssignedToActive
                            ? `Em ${SLOT_SHORT_LABELS[activeSlot]}`
                            : `Colocar em ${SLOT_SHORT_LABELS[activeSlot]}`}
                        </button>

                        <select
                          aria-label={`Escolher posição de ${post.title}`}
                          value={assignedSlot ?? ""}
                          onChange={(e) => {
                            const val = e.target.value as DailySlotKey | "";
                            if (!val) {
                              if (assignedSlot) clearSlot(assignedSlot);
                            } else {
                              assignPostToSlot(post.id, val);
                            }
                          }}
                          className="border border-zinc-700 bg-zinc-900 px-2 py-1 text-[11px] text-zinc-200"
                        >
                          <option value="">Escolher posição...</option>
                          {DAILY_SLOTS.map((slot) => (
                            <option key={slot.key} value={slot.key}>
                              {slot.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {!post.coverImageUrl && studioEnabled && (
                          <Link
                            href={`/graphic-studio?focus=blog-${post.id}`}
                            className="inline-flex items-center gap-1 border border-teal-500/40 bg-teal-500/10 px-2 py-1 text-[10px] text-teal-300 hover:bg-teal-500/20"
                          >
                            <ImageIcon className="h-3 w-3" />
                            Capa
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={() => toggleHiddenPost(post.id)}
                          title={
                            isHidden
                              ? "Voltar a permitir na capa automática"
                              : "Ocultar da capa automática"
                          }
                          className="inline-flex items-center gap-1 border border-zinc-700 px-2 py-1 text-[10px] text-zinc-300 hover:bg-zinc-800 cursor-pointer"
                        >
                          {isHidden ? (
                            <>
                              <Eye className="h-3 w-3 text-emerald-400" />
                              Exibir
                            </>
                          ) : (
                            <>
                              <EyeOff className="h-3 w-3 text-zinc-400" />
                              Ocultar
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Direita: Espelho Interativo da Capa do Strategic Daily */}
        <section className="xl:col-span-7 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
            <span>
              Clique em qualquer quadro do jornal abaixo para selecioná-lo e depois escolha a
              matéria na lista ao lado.
            </span>
            <span className="text-[11px] text-amber-300">
              {activeSlotDef.section} · {activeSlotDef.description}
            </span>
          </div>

          {/* Folha de Papel do Jornal */}
          <div className="border-2 border-[#2A2A2A] bg-[#F8F6F0] text-[#111111] p-4 sm:p-6 space-y-4">
            {/* Masthead */}
            <div className="border-t-[3px] border-b-[3px] border-[#111111] py-2 text-center space-y-1">
              <p
                className="text-3xl sm:text-5xl font-bold italic uppercase tracking-wide text-[#111111]"
                style={{ textShadow: "3px 3px 0px #F5C518" }}
              >
                Strategic Daily
              </p>
              <p className="text-xs italic text-[#2A2A2A] border-t border-[#CFC9BE] pt-1">
                {layout.editionSubtitle || DEFAULT_DAILY_SUBTITLE}
              </p>
            </div>

            {/* Faixa de Chamadas (3 colunas) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 border-b border-[#111111] pb-4">
              {renderPreviewSlotCard("teaser1", "text-xs", true)}
              {renderPreviewSlotCard("teaser2", "text-xs", true)}
              {renderPreviewSlotCard("teaser3", "text-xs", true)}
            </div>

            {/* Primeira Página (5/12 Manchete + 7/12 Reportagem Ilustrada) */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 border-b-[3px] border-[#111111] pb-4">
              <div className="md:col-span-5">
                {renderPreviewSlotCard("lead", "text-lg", true)}
              </div>
              <div className="md:col-span-7">
                {renderPreviewSlotCard("feature", "text-base", false)}
              </div>
            </div>

            {/* Rodapé da Capa (Índice fixo + Matéria Inferior + Destaque Lateral) */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-3 border-2 border-[#111111] p-2.5 flex flex-col justify-between bg-[#F8F6F0]">
                <div>
                  <p className="text-xs font-bold uppercase leading-tight">
                    Nesta
                    <br />
                    Edição
                  </p>
                  <div className="border-t border-[#111111] my-1.5" />
                  <ul className="space-y-1 text-[10px] text-[#3A3A3A]">
                    <li>01 · Manchete de Capa</li>
                    <li>02 · Caderno Paddock</li>
                    <li>03 · Pulso das Alianças</li>
                    <li>04 · Telemetria ao Vivo</li>
                  </ul>
                </div>
                <span className="text-[9px] uppercase tracking-wider text-[#555] pt-2">
                  Bloco automático
                </span>
              </div>

              <div className="md:col-span-4">
                {renderPreviewSlotCard("bottom", "text-sm", true)}
              </div>

              <div className="md:col-span-5">
                {renderPreviewSlotCard("side", "text-sm", false)}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
