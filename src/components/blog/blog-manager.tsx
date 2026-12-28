"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  Eye,
  FileText,
  Film,
  Image as ImageIcon,
  Loader2,
  Mic,
  Newspaper,
  Pencil,
  Plus,
  Search,
  Share2,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import type { BlogPost, Project } from "@/db/schema";
import {
  deleteBlogPostAction,
  runBlogAutomationAction,
  saveBlogPostAction,
  updateBlogStatusAction,
} from "@/app/actions/blog";
import {
  generateSocialPackFromBlogAction,
  generateVideoKitFromBlogAction,
} from "@/app/actions/social";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { EmptyState } from "@/components/ui/empty-state";
import AiModelSwitcher from "@/components/ai-model-switcher/ai-modeli-swircher";

interface BlogManagerProps {
  project: Project;
  initialPosts: BlogPost[];
  reportCountByPostId?: Record<string, number>;
  studioEnabled?: boolean;
  socialEnabled?: boolean;
  dailyLayoutEnabled?: boolean;
}

type BlogFilterTab =
  | "all"
  | "pending_review"
  | "published"
  | "draft"
  | "no_cover"
  | "reported";

const POST_DATE_FORMATTER = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "America/Sao_Paulo",
});

function formatPostDate(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return POST_DATE_FORMATTER.format(date);
}

export function BlogManager({
  project,
  initialPosts,
  reportCountByPostId = {},
  studioEnabled = true,
  socialEnabled = true,
  dailyLayoutEnabled = true,
}: BlogManagerProps) {
  const router = useRouter();
  const [filterTab, setFilterTab] = useState<BlogFilterTab>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [showAutomation, setShowAutomation] = useState(false);
  const [showAiRewriter, setShowAiRewriter] = useState(false);

  const [viewMode, setViewMode] = useState<"edit" | "preview">("edit");
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [deck, setDeck] = useState("");
  const [category, setCategory] = useState("Editorial F1");
  const [authorName, setAuthorName] = useState("TS1 Editorial");
  const [coverImageUrl, setCoverImageUrl] = useState("");
  const [contentMd, setContentMd] = useState("");
  const [status, setStatus] = useState<
    "pending_review" | "draft" | "published" | "archived"
  >("draft");
  const [error, setError] = useState<string | null>(null);
  const [automationTopic, setAutomationTopic] = useState("");
  const [lastClippingPost, setLastClippingPost] = useState<BlogPost | null>(null);
  const [discardingId, setDiscardingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ text: string; showSocialLink?: boolean } | null>(null);
  const [activeAction, setActiveAction] = useState<{
    postId: string;
    type: "video" | "social" | "publish" | "delete";
    title?: string;
    voiceLabel?: string;
  } | null>(null);
  const [selectedReelVoice, setSelectedReelVoice] = useState<"male" | "female">("male");
  const [voiceModalPost, setVoiceModalPost] = useState<BlogPost | null>(null);
  const [isPending, startTransition] = useTransition();

  function triggerVideoKitGeneration(post: BlogPost, voice: "male" | "female") {
    const voiceLabel = voice === "male" ? "R.Valente" : "C.Mendes";
    setVoiceModalPost(null);
    setError(null);
    setNotice(null);
    setActiveAction({
      postId: post.id,
      type: "video",
      title: post.title,
      voiceLabel,
    });
    startTransition(async () => {
      try {
        const res = await generateVideoKitFromBlogAction(post.id, voice);
        if (!res.ok) {
          setError(res.error);
        } else {
          setNotice({ text: res.summary, showSocialLink: true });
        }
      } finally {
        setActiveAction(null);
      }
    });
  }

  const counts = {
    all: initialPosts.length,
    pending_review: initialPosts.filter((p) => p.status === "pending_review").length,
    published: initialPosts.filter((p) => p.status === "published").length,
    draft: initialPosts.filter((p) => p.status === "draft").length,
    no_cover: initialPosts.filter((p) => !p.coverImageUrl).length,
    reported: initialPosts.filter((p) => (reportCountByPostId[p.id] ?? 0) > 0).length,
  };

  const filteredPosts = initialPosts.filter((post) => {
    if (filterTab === "pending_review" && post.status !== "pending_review") return false;
    if (filterTab === "published" && post.status !== "published") return false;
    if (filterTab === "draft" && post.status !== "draft") return false;
    if (filterTab === "no_cover" && Boolean(post.coverImageUrl)) return false;
    if (filterTab === "reported" && (reportCountByPostId[post.id] ?? 0) === 0) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        post.title.toLowerCase().includes(q) ||
        post.category.toLowerCase().includes(q) ||
        post.slug.toLowerCase().includes(q)
      );
    }
    return true;
  });

  function resetForm(closeAfter = true) {
    setEditingId(undefined);
    setTitle("");
    setSlug("");
    setDeck("");
    setCategory("Editorial F1");
    setAuthorName("TS1 Editorial");
    setContentMd("");
    setCoverImageUrl("");
    setStatus("draft");
    setViewMode("edit");
    setShowAiRewriter(false);
    if (closeAfter) setShowForm(false);
  }

  function openNewPostForm() {
    if (showForm && !editingId) {
      setShowForm(false);
      return;
    }
    resetForm(false);
    setShowForm(true);
  }

  function loadPost(post: BlogPost, mode: "edit" | "preview" = "edit", openAi = false) {
    setEditingId(post.id);
    setTitle(post.title);
    setSlug(post.slug);
    setDeck(post.deck);
    setCategory(post.category);
    setAuthorName(post.authorName);
    setCoverImageUrl(post.coverImageUrl);
    setContentMd(post.contentMd);
    setStatus(post.status);
    setViewMode(mode);
    setShowAiRewriter(openAi);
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
      const res = await saveBlogPostAction({
        id: editingId,
        projectId: project.id,
        title,
        slug: slug || undefined,
        deck,
        category,
        authorName,
        coverImageUrl,
        contentMd,
        status,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      resetForm(true);
      setNotice({ text: editingId ? "Matéria atualizada com sucesso." : "Matéria criada com sucesso." });
    });
  }

  function handleRunAutomation() {
    setError(null);
    setNotice(null);
    startTransition(async () => {
      const res = await runBlogAutomationAction(project.id, automationTopic || undefined);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setAutomationTopic("");
      setLastClippingPost(res.post);
      setNotice({ text: res.summary });
      router.refresh();
    });
  }

  function handleDiscardPost(post: BlogPost) {
    setError(null);
    setNotice(null);
    setDiscardingId(post.id);
    startTransition(async () => {
      try {
        const res = await deleteBlogPostAction(post.id);
        if (!res.ok) {
          setError(res.error);
          return;
        }
        if (lastClippingPost?.id === post.id) {
          setLastClippingPost(null);
        }
        if (editingId === post.id) {
          resetForm(true);
        }
        setNotice({ text: `Reportagem sugerida "${post.title}" descartada.` });
        router.refresh();
      } finally {
        setDiscardingId(null);
      }
    });
  }

  const tabs: Array<{ id: BlogFilterTab; label: string; count: number; show?: boolean }> = [
    { id: "all", label: "Todas", count: counts.all, show: true },
    { id: "pending_review", label: "Em revisão", count: counts.pending_review, show: true },
    { id: "published", label: "Publicadas", count: counts.published, show: true },
    { id: "draft", label: "Rascunhos", count: counts.draft, show: true },
    { id: "no_cover", label: "Sem capa", count: counts.no_cover, show: true },
    { id: "reported", label: "Reportadas", count: counts.reported, show: counts.reported > 0 },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Blog & CMS"
        description="Passo 1 do fluxo editorial: gere matérias via clipping ou manualmente, envie para o Estúdio Gráfico criar a capa e transforme em Vídeo 9:16 ou Social Pack."
        projectBadge={{ name: project.name, slug: project.slug, status: project.status }}
        actions={
          <>
            {dailyLayoutEnabled && (
              <Link
                href="/daily-layout"
                className="inline-flex items-center gap-2 border border-amber-500/40 bg-amber-500/10 px-3.5 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-500/20 transition-colors"
              >
                <Newspaper className="h-3.5 w-3.5" />
                Diagramar Jornal
              </Link>
            )}
            <button
              type="button"
              onClick={() => setShowAutomation((v) => !v)}
              className={`inline-flex items-center gap-2 border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                showAutomation
                  ? "border-indigo-500/60 bg-indigo-500/20 text-indigo-200"
                  : "border-indigo-500/30 bg-indigo-500/10 text-indigo-300 hover:bg-indigo-500/20"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Clipping F1 com IA
            </button>
            <button
              type="button"
              onClick={openNewPostForm}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                showForm && !editingId
                  ? "border border-zinc-700 bg-zinc-900 text-zinc-200 hover:bg-zinc-800"
                  : "bg-indigo-600 text-white hover:bg-indigo-500"
              }`}
            >
              {showForm && !editingId ? (
                <>
                  <X className="h-3.5 w-3.5" />
                  Fechar Editor
                </>
              ) : (
                <>
                  <Plus className="h-3.5 w-3.5" />
                  Nova Matéria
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

      {activeAction && (activeAction.type === "video" || activeAction.type === "social") && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2.5 border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200"
        >
          <Loader2 className="h-4 w-4 animate-spin text-amber-400 shrink-0" />
          <span>
            {activeAction.type === "video"
              ? `Em andamento: gerando Video Kit 9:16 (roteiro + narração ${activeAction.voiceLabel ?? ""} + legendas) para "${activeAction.title ?? "matéria"}"...`
              : `Em andamento: gerando Social Pack (TikTok, Instagram e X) para "${activeAction.title ?? "matéria"}"...`}
          </span>
        </div>
      )}

      {notice && (
        <div className="flex flex-wrap items-center justify-between gap-3 border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300">
          <span>{notice.text}</span>
          {notice.showSocialLink && (
            <Link
              href="/social"
              className="inline-flex items-center gap-1.5 bg-emerald-600/20 border border-emerald-500/40 px-3 py-1 text-xs font-semibold text-emerald-200 hover:bg-emerald-600/30"
            >
              Abrir no Social Hub
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      )}

      {lastClippingPost && (
        <div className="border border-amber-500/40 bg-amber-500/10 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-300 bg-amber-500/20 border border-amber-500/40 px-2 py-0.5">
                Sugestão de Clipping Gerada
              </span>
              {lastClippingPost.sourceClipping && (
                <span className="text-[11px] text-zinc-400">{lastClippingPost.sourceClipping}</span>
              )}
            </div>
            <p className="text-sm font-semibold text-zinc-100 truncate">{lastClippingPost.title}</p>
            {lastClippingPost.deck && (
              <p className="text-xs text-zinc-400 line-clamp-1">{lastClippingPost.deck}</p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => loadPost(lastClippingPost, "preview")}
              className="border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800 inline-flex items-center gap-1 cursor-pointer"
            >
              <Eye className="h-3.5 w-3.5" />
              Ler
            </button>
            <button
              type="button"
              onClick={() => loadPost(lastClippingPost, "edit")}
              className="border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800 inline-flex items-center gap-1 cursor-pointer"
            >
              <Pencil className="h-3.5 w-3.5" />
              Editar
            </button>
            <button
              type="button"
              onClick={() => setLastClippingPost(null)}
              className="border border-emerald-500/40 bg-emerald-600/20 px-3 py-1.5 text-xs font-medium text-emerald-200 hover:bg-emerald-600/30 inline-flex items-center gap-1 cursor-pointer"
            >
              <Check className="h-3.5 w-3.5" />
              Manter
            </button>
            <button
              type="button"
              disabled={isPending || Boolean(activeAction)}
              onClick={() => handleDiscardPost(lastClippingPost)}
              className="border border-red-500/40 bg-red-500/15 px-3 py-1.5 text-xs font-semibold text-red-300 hover:bg-red-500/25 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {discardingId === lastClippingPost.id ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Trash2 className="h-3.5 w-3.5" />
              )}
              {discardingId === lastClippingPost.id ? "Descartando..." : "Descartar Sugestão"}
            </button>
          </div>
        </div>
      )}

      {showAutomation && (
        <section className="border border-indigo-500/30 bg-indigo-500/5 p-4 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold flex items-center gap-2 text-indigo-200">
                <Sparkles className="h-4 w-4 text-indigo-400" />
                Automação de Conteúdo F1 (Site Oficial + Equipes + Portais)
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Coleta notícias recentes do Formula1.com, canais oficiais, Motorsport, Autosport, BBC, Sky Sports e The Race, gerando uma matéria em revisão.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAutomation(false)}
              className="p-1 text-zinc-400 hover:text-zinc-200 cursor-pointer"
              title="Fechar painel"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              placeholder="Foco editorial opcional (ex: GP da Austrália, Ferrari, regulamento 2026)"
              value={automationTopic}
              onChange={(e) => setAutomationTopic(e.target.value)}
              className="flex-1 min-w-[240px] border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
            />
            <button
              type="button"
              disabled={isPending}
              onClick={handleRunAutomation}
              className="bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50 flex items-center gap-2 cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {isPending ? "Coletando & Gerando..." : "Pesquisar Fontes & Gerar Matéria"}
            </button>
          </div>
        </section>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="border border-zinc-800 bg-zinc-900/60 p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold flex items-center gap-2">
              {editingId ? (
                <>
                  <Pencil className="h-4 w-4 text-indigo-400" />
                  Editar Matéria
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4 text-indigo-400" />
                  Nova Matéria
                </>
              )}
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowAiRewriter((v) => !v)}
                className={`border px-2.5 py-1 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  showAiRewriter
                    ? "border-indigo-500/60 bg-indigo-500/20 text-indigo-200"
                    : "border-indigo-500/30 bg-indigo-500/10 text-indigo-300 hover:bg-indigo-500/20"
                }`}
              >
                <Wand2 className="h-3.5 w-3.5" />
                {showAiRewriter ? "Ocultar IA" : "Reescrever com IA"}
              </button>
              <div className="inline-flex border border-zinc-800 bg-zinc-950 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setViewMode("edit")}
                  className={`px-2.5 py-1 inline-flex items-center gap-1 cursor-pointer ${
                    viewMode === "edit"
                      ? "bg-indigo-600 text-white"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  <Pencil className="h-3 w-3" />
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("preview")}
                  className={`px-2.5 py-1 inline-flex items-center gap-1 cursor-pointer ${
                    viewMode === "preview"
                      ? "bg-indigo-600 text-white"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  <Eye className="h-3 w-3" />
                  Leitura
                </button>
              </div>
              <button
                type="button"
                onClick={() => resetForm(true)}
                className="text-xs text-zinc-400 hover:text-zinc-200 cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
            <label className="lg:col-span-7 space-y-1">
              <span className="block text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                Título
              </span>
              <input
                type="text"
                required
                placeholder="Título da matéria"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              />
            </label>
            <label className="lg:col-span-5 space-y-1">
              <span className="block text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                Slug
              </span>
              <input
                type="text"
                placeholder="Slug (opcional, gerado automaticamente)"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className="w-full border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              />
            </label>

            <label className="lg:col-span-12 space-y-1">
              <span className="block text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                Subtítulo / Deck
              </span>
              <input
                type="text"
                placeholder="Subtítulo / Deck (resumo curto)"
                value={deck}
                onChange={(e) => setDeck(e.target.value)}
                className="w-full border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              />
            </label>

            <label className="lg:col-span-4 space-y-1">
              <span className="block text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                Categoria
              </span>
              <input
                type="text"
                placeholder="Categoria (ex: Editorial F1)"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              />
            </label>
            <label className="lg:col-span-4 space-y-1">
              <span className="block text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                Autor
              </span>
              <input
                type="text"
                placeholder="Autor"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                className="w-full border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              />
            </label>
            <label className="lg:col-span-4 space-y-1">
              <span className="block text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                Status
              </span>
              <select
                value={status}
                onChange={(e) =>
                  setStatus(
                    e.target.value as "pending_review" | "draft" | "published" | "archived"
                  )
                }
                className="w-full border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              >
                <option value="draft">Rascunho</option>
                <option value="pending_review">Em revisão</option>
                <option value="published">Publicado</option>
                <option value="archived">Arquivado</option>
              </select>
            </label>

            <label
              className={`${
                coverImageUrl.trim() ? "lg:col-span-9" : "lg:col-span-12"
              } space-y-1`}
            >
              <span className="block text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                Imagem de capa (URL)
              </span>
              <input
                type="text"
                placeholder="URL da imagem de capa (opcional — ou crie no Estúdio Gráfico)"
                value={coverImageUrl}
                onChange={(e) => setCoverImageUrl(e.target.value)}
                className="w-full border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              />
            </label>
            {coverImageUrl.trim() && (
              <div className="lg:col-span-3 space-y-1">
                <span className="block text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                  Prévia 16:9
                </span>
                <div className="aspect-video border border-zinc-800 bg-zinc-950 overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={coverImageUrl}
                    alt={title || "Prévia da capa"}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            )}
          </div>

          {showAiRewriter && (
            <AiModelSwitcher
              endpoint="/api/chat"
              mode="blog-rewrite"
              blogContext={{ title, deck, contentMd }}
              onApplyContent={(rewritten) => {
                setContentMd(rewritten);
                setViewMode("edit");
                setNotice({
                  text: "Conteúdo reescrito aplicado no editor. Revise e salve as alterações.",
                });
              }}
              onClose={() => setShowAiRewriter(false)}
            />
          )}

          {viewMode === "preview" ? (
            <article className="border border-zinc-800 bg-zinc-950/90 p-6 sm:p-8 space-y-4 max-w-4xl mx-auto">
              {coverImageUrl.trim() && (
                <div className="aspect-video w-full border border-zinc-800 bg-zinc-950 overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={coverImageUrl}
                    alt={title || "Capa da matéria"}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <div className="flex flex-wrap items-center gap-2 text-xs uppercase tracking-wider text-indigo-400">
                <span>{category || "Editorial"}</span>
                <span className="text-zinc-600">·</span>
                <span className="text-zinc-400">{authorName || "Editorial"}</span>
              </div>
              <h3 className="text-2xl font-bold text-zinc-100 leading-tight">
                {title || "Sem título"}
              </h3>
              {deck && <p className="text-base italic text-zinc-300 leading-relaxed">{deck}</p>}
              <hr className="border-zinc-800" />
              <div className="space-y-4 text-[15px] leading-7 text-zinc-200">
                {(contentMd || "Nenhum conteúdo preenchido.")
                  .split(/\n{2,}/)
                  .map((block, idx) => {
                    const trimmed = block.trim();
                    if (!trimmed) return null;
                    if (trimmed.startsWith("### ")) {
                      return (
                        <h5 key={idx} className="text-lg font-semibold text-zinc-100 pt-2">
                          {trimmed.slice(4)}
                        </h5>
                      );
                    }
                    if (trimmed.startsWith("## ")) {
                      return (
                        <h4 key={idx} className="text-xl font-bold text-zinc-100 pt-3">
                          {trimmed.slice(3)}
                        </h4>
                      );
                    }
                    if (trimmed.startsWith("- ")) {
                      const items = trimmed.split("\n").map((l) => l.replace(/^- /, "").trim());
                      return (
                        <ul key={idx} className="list-disc pl-5 space-y-1.5 text-zinc-300">
                          {items.map((item, j) => (
                            <li key={j}>{item}</li>
                          ))}
                        </ul>
                      );
                    }
                    return (
                      <p key={idx} className="whitespace-pre-line">
                        {trimmed}
                      </p>
                    );
                  })}
              </div>
            </article>
          ) : (
            <textarea
              rows={12}
              placeholder="Conteúdo em Markdown..."
              value={contentMd}
              onChange={(e) => setContentMd(e.target.value)}
              className="w-full border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm leading-relaxed text-zinc-100"
            />
          )}

          <div className="flex items-center gap-2 pt-3 border-t border-zinc-800/80">
            <button
              type="submit"
              disabled={isPending}
              className="bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50 cursor-pointer"
            >
              {editingId ? "Salvar Alterações" : "Criar Matéria"}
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

      {/* Barra de Filtros e Busca */}
      <div className="border border-zinc-800/80 bg-zinc-900/40 p-2.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {tabs
            .filter((t) => t.show)
            .map((tab) => {
              const active = filterTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterTab(tab.id)}
                  className={`border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? "border-indigo-500/60 bg-indigo-600/20 text-indigo-200"
                      : "border-zinc-800 bg-zinc-900/50 text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {tab.label} ({tab.count})
                </button>
              );
            })}
        </div>

        <div className="relative w-full lg:w-72 xl:w-80">
          <Search className="h-3.5 w-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filtrar matérias..."
            className="w-full border border-zinc-800 bg-zinc-950 pl-8 pr-8 py-1.5 text-xs text-zinc-100 placeholder-zinc-500"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-zinc-500 hover:text-zinc-200 cursor-pointer"
              aria-label="Limpar busca"
              title="Limpar busca"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Lista de Matérias */}
      <section className="space-y-3">
        {filteredPosts.length === 0 ? (
          <EmptyState
            icon={<FileText className="h-5 w-5" />}
            title="Nenhuma matéria encontrada"
            description={
              initialPosts.length === 0
                ? "Crie uma matéria manualmente ou clique em Clipping F1 com IA para gerar automaticamente."
                : "Nenhuma matéria corresponde aos filtros aplicados."
            }
          />
        ) : (
          <div className="space-y-3">
            {filteredPosts.map((post) => {
              const reports = reportCountByPostId[post.id] ?? 0;
              const hasCover = Boolean(post.coverImageUrl);
              const formattedDate = formatPostDate(post.publishedAt ?? post.createdAt);
              return (
                <article
                  key={post.id}
                  className="border border-zinc-800 bg-zinc-900/50 hover:border-zinc-700/80 transition-colors p-4 lg:p-5 flex flex-col gap-3.5"
                >
                  {/* Zona Superior: Capa + Conteúdo */}
                  <div className="flex flex-col sm:flex-row items-start gap-4 lg:gap-5">
                    {/* Miniatura da Capa (16:9) */}
                    <div className="w-full sm:w-44 lg:w-52 shrink-0 aspect-video border border-zinc-800 bg-zinc-950 overflow-hidden">
                      {hasCover ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={post.coverImageUrl}
                          alt={post.title}
                          className="w-full h-full object-cover"
                        />
                      ) : studioEnabled ? (
                        <Link
                          href={`/graphic-studio?focus=blog-${post.id}`}
                          className="w-full h-full flex flex-col items-center justify-center gap-1 text-[10px] text-zinc-500 hover:text-teal-300 transition-colors"
                          title="Criar capa no Estúdio Gráfico"
                        >
                          <ImageIcon className="h-4 w-4" />
                          <span>Criar capa</span>
                        </Link>
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[10px] text-zinc-600">
                          Sem capa
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1 flex flex-col gap-1.5 w-full">
                      {/* Linha de Status e Metadados */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StatusBadge status={post.status} />
                          {post.sourceType === "muse" && (
                            <span className="border border-indigo-500/40 bg-indigo-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-300 whitespace-nowrap">
                              Muse
                            </span>
                          )}
                          <span className="border border-zinc-800 bg-zinc-950 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-zinc-300 whitespace-nowrap">
                            {post.category}
                          </span>
                          {!hasCover && (
                            <span className="border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-300 whitespace-nowrap">
                              Falta capa
                            </span>
                          )}
                          {reports > 0 && (
                            <span className="border border-red-500/30 bg-red-500/15 px-2 py-0.5 text-[10px] uppercase font-semibold text-red-300 whitespace-nowrap">
                              Reportado ({reports})
                            </span>
                          )}
                        </div>

                        <div className="hidden sm:flex items-center gap-2 text-[11px] text-zinc-500 shrink-0">
                          <span>{post.authorName}</span>
                          {formattedDate && (
                            <>
                              <span className="text-zinc-700">·</span>
                              <span>{formattedDate}</span>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Título */}
                      <button
                        type="button"
                        onClick={() => loadPost(post, "edit")}
                        className="text-base lg:text-[17px] font-semibold leading-snug text-zinc-100 hover:text-indigo-300 text-left line-clamp-2 transition-colors cursor-pointer"
                      >
                        {post.title}
                      </button>

                      {/* Deck */}
                      {post.deck && (
                        <p className="text-xs sm:text-[13px] text-zinc-400 leading-relaxed line-clamp-2">
                          {post.deck}
                        </p>
                      )}

                      {/* Rodapé de Metadados / Slug */}
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-zinc-500">
                        <span className="font-mono truncate max-w-full">/{post.slug}</span>
                        <span className="sm:hidden">· {post.authorName}</span>
                        {post.sourceClipping && (
                          <>
                            <span className="text-zinc-700">·</span>
                            <span className="truncate">{post.sourceClipping}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Zona Inferior: Barra de Ações Editorial */}
                  <div className="pt-3 border-t border-zinc-800/80 flex flex-wrap items-center justify-between gap-2.5">
                    {/* Grupo Esquerdo: Leitura / Edição + Produção Visual / Social */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => loadPost(post, "preview")}
                        className="border border-zinc-700 bg-zinc-800 px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-700 inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                        title="Abrir em modo de leitura"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Ler
                      </button>

                      <button
                        type="button"
                        onClick={() => loadPost(post, "edit")}
                        className="border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-300 hover:bg-zinc-800 inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                        title="Editar matéria"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Editar
                      </button>

                      <button
                        type="button"
                        onClick={() => loadPost(post, "edit", true)}
                        className="border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1.5 text-xs font-medium text-indigo-300 hover:bg-indigo-500/20 inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                        title="Abrir editor com assistente de reescrita IA (modelos gratuitos)"
                      >
                        <Wand2 className="h-3.5 w-3.5" />
                        Reescrever IA
                      </button>

                      {(studioEnabled || socialEnabled) && (
                        <span
                          aria-hidden="true"
                          className="hidden md:block h-4 w-px bg-zinc-800 mx-1"
                        />
                      )}

                      {studioEnabled && (
                        <Link
                          href={`/graphic-studio?focus=blog-${post.id}`}
                          className={`border px-2.5 py-1.5 text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap transition-colors ${
                            hasCover
                              ? "border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-teal-500/40 hover:text-teal-300"
                              : "border-teal-500/40 bg-teal-500/15 text-teal-300 hover:bg-teal-500/25"
                          }`}
                          title="Abrir esta matéria no Estúdio Gráfico para criar ou editar a capa 16:9"
                        >
                          <ImageIcon className="h-3.5 w-3.5" />
                          {hasCover ? "Trocar Capa" : "Capa no Estúdio"}
                        </Link>
                      )}

                      {socialEnabled && (
                        <>
                          {(() => {
                            const isGeneratingVideo =
                              activeAction?.postId === post.id && activeAction.type === "video";
                            const isGeneratingSocial =
                              activeAction?.postId === post.id && activeAction.type === "social";
                            return (
                              <>
                                <button
                                  type="button"
                                  disabled={isPending || Boolean(activeAction)}
                                  onClick={() => setVoiceModalPost(post)}
                                  className={`border px-2.5 py-1.5 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer disabled:cursor-not-allowed ${
                                    isGeneratingVideo
                                      ? "border-amber-400 bg-amber-500/25 text-amber-200"
                                      : "border-amber-500/30 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25 disabled:opacity-50"
                                  }`}
                                  title="Escolher voz (R.Valente ou C.Mendes) e gerar Video Kit 9:16"
                                >
                                  {isGeneratingVideo ? (
                                    <>
                                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                      Gerando vídeo...
                                    </>
                                  ) : (
                                    <>
                                      <Film className="h-3.5 w-3.5" />
                                      Gerar Vídeo
                                    </>
                                  )}
                                </button>
                                <button
                                  type="button"
                                  disabled={isPending || Boolean(activeAction)}
                                  onClick={() => {
                                    setError(null);
                                    setNotice(null);
                                    setActiveAction({
                                      postId: post.id,
                                      type: "social",
                                      title: post.title,
                                    });
                                    startTransition(async () => {
                                      try {
                                        const res = await generateSocialPackFromBlogAction(post.id);
                                        if (!res.ok) {
                                          setError(res.error);
                                        } else {
                                          setNotice({ text: res.summary, showSocialLink: true });
                                        }
                                      } finally {
                                        setActiveAction(null);
                                      }
                                    });
                                  }}
                                  className={`border px-2.5 py-1.5 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer disabled:cursor-not-allowed ${
                                    isGeneratingSocial
                                      ? "border-indigo-400 bg-indigo-500/25 text-indigo-200"
                                      : "border-indigo-500/30 bg-indigo-500/15 text-indigo-300 hover:bg-indigo-500/25 disabled:opacity-50"
                                  }`}
                                  title="Gerar roteiro TikTok/Shorts, Instagram e X"
                                >
                                  {isGeneratingSocial ? (
                                    <>
                                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                      Gerando pack...
                                    </>
                                  ) : (
                                    <>
                                      <Share2 className="h-3.5 w-3.5" />
                                      Social Pack
                                    </>
                                  )}
                                </button>
                              </>
                            );
                          })()}
                        </>
                      )}
                    </div>

                    {/* Grupo Direito: Publicação / Descarte / Exclusão */}
                    <div className="flex flex-wrap items-center gap-1.5 sm:ml-auto">
                      {post.status !== "published" && (
                        <button
                          type="button"
                          disabled={isPending || Boolean(activeAction)}
                          onClick={() => {
                            setActiveAction({ postId: post.id, type: "publish" });
                            startTransition(async () => {
                              try {
                                await updateBlogStatusAction(post.id, "published");
                              } finally {
                                setActiveAction(null);
                              }
                            });
                          }}
                          className="border border-emerald-500/30 bg-emerald-600/20 px-2.5 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-600/30 inline-flex items-center gap-1 whitespace-nowrap cursor-pointer disabled:opacity-50"
                        >
                          {activeAction?.postId === post.id && activeAction.type === "publish" ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Check className="h-3.5 w-3.5" />
                          )}
                          {activeAction?.postId === post.id && activeAction.type === "publish"
                            ? "Publicando..."
                            : "Publicar"}
                        </button>
                      )}

                      {post.status === "pending_review" ? (
                        <button
                          type="button"
                          disabled={isPending || Boolean(activeAction)}
                          onClick={() => handleDiscardPost(post)}
                          className="border border-red-500/30 bg-red-500/10 px-2.5 py-1.5 text-xs font-medium text-red-300 hover:bg-red-500/20 inline-flex items-center gap-1 whitespace-nowrap cursor-pointer disabled:opacity-50"
                          title="Descartar reportagem sugerida"
                        >
                          {discardingId === post.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="h-3.5 w-3.5" />
                          )}
                          {discardingId === post.id ? "Descartando..." : "Descartar"}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={isPending || Boolean(activeAction)}
                          onClick={() => handleDiscardPost(post)}
                          className="border border-transparent p-1.5 text-zinc-500 hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-400 cursor-pointer disabled:opacity-50"
                          title="Excluir matéria"
                          aria-label="Excluir matéria"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {voiceModalPost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md border border-zinc-800 bg-zinc-950 p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                  <Mic className="h-3.5 w-3.5" />
                  Narração do Vídeo / Reel (9:16)
                </p>
                <h3 className="text-base font-bold text-zinc-100 mt-1">
                  Escolha a voz antes de criar o vídeo
                </h3>
                <p className="text-xs text-zinc-400 mt-1 line-clamp-2">
                  Matéria: {voiceModalPost.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setVoiceModalPost(null)}
                className="text-zinc-400 hover:text-zinc-200 p-1 cursor-pointer"
                aria-label="Fechar seleção de voz"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(
                [
                  {
                    id: "male" as const,
                    name: "R.Valente",
                    role: "Âncora de Pitwall",
                    desc: "Voz masculina grave e analítica (Charon)",
                  },
                  {
                    id: "female" as const,
                    name: "C.Mendes",
                    role: "Correspondente de Paddock",
                    desc: "Voz feminina ágil e energética (Aoede)",
                  },
                ] as const
              ).map((voice) => {
                const active = selectedReelVoice === voice.id;
                return (
                  <button
                    key={voice.id}
                    type="button"
                    onClick={() => setSelectedReelVoice(voice.id)}
                    className={`border p-3 text-left transition-colors cursor-pointer ${
                      active
                        ? "border-amber-400 bg-amber-500/15"
                        : "border-zinc-800 bg-zinc-900/60 hover:border-zinc-700"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-zinc-100">{voice.name}</span>
                      <span
                        className={`text-[10px] font-semibold uppercase px-1.5 py-0.5 ${
                          active
                            ? "bg-amber-400 text-black"
                            : "bg-zinc-800 text-zinc-400"
                        }`}
                      >
                        {active ? "Selecionada" : voice.id === "male" ? "Masc" : "Fem"}
                      </span>
                    </div>
                    <p className="text-[11px] font-medium text-amber-300/90 mt-1">
                      {voice.role}
                    </p>
                    <p className="text-[11px] text-zinc-400 mt-0.5">{voice.desc}</p>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-800">
              <button
                type="button"
                onClick={() => setVoiceModalPost(null)}
                className="border border-zinc-700 px-3.5 py-2 text-xs text-zinc-300 hover:bg-zinc-800 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => triggerVideoKitGeneration(voiceModalPost, selectedReelVoice)}
                className="inline-flex items-center gap-1.5 bg-amber-500 px-4 py-2 text-xs font-bold text-black hover:bg-amber-400 cursor-pointer"
              >
                <Film className="h-3.5 w-3.5" />
                Gerar Vídeo com {selectedReelVoice === "male" ? "R.Valente" : "C.Mendes"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
