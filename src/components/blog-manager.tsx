"use client";

import { useState, useTransition } from "react";
import { Check, Eye, FileText, Film, Pencil, Plus, Share2, Sparkles, Star, Trash2 } from "lucide-react";
import type { BlogPost, Project } from "@/db/schema";
import { useDefaultProject } from "@/hooks/use-default-project";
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

interface BlogManagerProps {
  projects: Project[];
  initialPosts: BlogPost[];
  reportCountByPostId?: Record<string, number>;
}

export function BlogManager({
  projects,
  initialPosts,
  reportCountByPostId = {},
}: BlogManagerProps) {
  const {
    selectedProjectId,
    setSelectedProjectId,
    isCurrentDefault,
    setAsDefault,
  } = useDefaultProject(projects);
  const [viewMode, setViewMode] = useState<"edit" | "preview">("edit");
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [deck, setDeck] = useState("");
  const [category, setCategory] = useState("Editorial F1");
  const [authorName, setAuthorName] = useState("TS1 Editorial");
  const [coverImageUrl, setCoverImageUrl] = useState("");
  const [contentMd, setContentMd] = useState("");
  const [status, setStatus] = useState<"pending_review" | "draft" | "published" | "archived">(
    "draft"
  );
  const [error, setError] = useState<string | null>(null);
  const [automationTopic, setAutomationTopic] = useState("");
  const [automationNotice, setAutomationNotice] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const filteredPosts = selectedProjectId
    ? initialPosts.filter((p) => p.projectId === selectedProjectId)
    : initialPosts;

  function resetForm() {
    setEditingId(undefined);
    setTitle("");
    setSlug("");
    setDeck("");
    setContentMd("");
    setCoverImageUrl("");
    setStatus("draft");
  }

  function loadPost(post: BlogPost, mode: "edit" | "preview" = "edit") {
    setEditingId(post.id);
    setSelectedProjectId(post.projectId);
    setTitle(post.title);
    setSlug(post.slug);
    setDeck(post.deck);
    setCategory(post.category);
    setAuthorName(post.authorName);
    setCoverImageUrl(post.coverImageUrl);
    setContentMd(post.contentMd);
    setStatus(post.status);
    setViewMode(mode);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedProjectId) return;
    setError(null);
    startTransition(async () => {
      const res = await saveBlogPostAction({
        id: editingId,
        projectId: selectedProjectId,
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
      resetForm();
    });
  }

  function handleRunAutomation() {
    if (!selectedProjectId) return;
    setError(null);
    setAutomationNotice(null);
    startTransition(async () => {
      const res = await runBlogAutomationAction(selectedProjectId, automationTopic || undefined);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setAutomationTopic("");
      setAutomationNotice(res.summary);
    });
  }

  if (projects.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-zinc-800 p-8 text-center text-sm text-zinc-400">
        Cadastre pelo menos um projeto em <strong>Projetos</strong> antes de gerenciar o Blog.
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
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
          <button
            type="button"
            onClick={() => setAsDefault(selectedProjectId)}
            className={`rounded-lg border px-2.5 py-2 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              isCurrentDefault
                ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
                : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-100"
            }`}
            title="Definir este projeto como padrão em todas as abas"
          >
            <Star className={`h-3.5 w-3.5 ${isCurrentDefault ? "fill-amber-400 text-amber-400" : ""}`} />
            {isCurrentDefault ? "Projeto padrão" : "Definir como padrão"}
          </button>
        </div>
        {error && <p className="text-sm text-red-400">{error}</p>}
      </div>

      <section className="rounded-xl border border-indigo-500/30 bg-indigo-500/5 p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold flex items-center gap-2 text-indigo-200">
              <Sparkles className="h-4 w-4 text-indigo-400" />
              Automação de Conteúdo F1 (Site Oficial + Equipes + Portais)
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Coleta notícias recentes do Formula1.com, canais oficiais das equipes, Motorsport, Autosport, BBC, Sky Sports e The Race, gerando uma matéria em revisão.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            placeholder="Foco editorial opcional (ex: GP da Austrália, Ferrari, regulamento 2026)"
            value={automationTopic}
            onChange={(e) => setAutomationTopic(e.target.value)}
            className="flex-1 min-w-[240px] rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
          />
          <button
            type="button"
            disabled={isPending}
            onClick={handleRunAutomation}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50 flex items-center gap-2 cursor-pointer"
          >
            <Sparkles className="h-4 w-4" />
            {isPending ? "Coletando & Gerando..." : "Pesquisar Fontes & Gerar Matéria"}
          </button>
        </div>
        {automationNotice && (
          <p className="text-xs text-emerald-300">{automationNotice}</p>
        )}
      </section>

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold flex items-center gap-2">
            <Plus className="h-4 w-4 text-indigo-400" />
            {editingId ? "Editar Matéria" : "Nova Matéria"}
          </h2>
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-zinc-800 bg-zinc-950 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setViewMode("edit")}
                className={`rounded-md px-2.5 py-1 inline-flex items-center gap-1 cursor-pointer ${
                  viewMode === "edit" ? "bg-indigo-600 text-white" : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Pencil className="h-3 w-3" />
                Editar
              </button>
              <button
                type="button"
                onClick={() => setViewMode("preview")}
                className={`rounded-md px-2.5 py-1 inline-flex items-center gap-1 cursor-pointer ${
                  viewMode === "preview" ? "bg-indigo-600 text-white" : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Eye className="h-3 w-3" />
                Leitura
              </button>
            </div>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs text-zinc-400 hover:text-zinc-200 cursor-pointer"
              >
                Cancelar edição
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <input
            type="text"
            required
            placeholder="Título da matéria"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
          />
          <input
            type="text"
            placeholder="Slug (opcional, gerado automaticamente)"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
          />
          <input
            type="text"
            placeholder="Categoria (ex: Editorial F1)"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
          />
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Autor"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              className="flex-1 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
            />
            <select
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as "pending_review" | "draft" | "published" | "archived")
              }
              className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
            >
              <option value="draft">Rascunho</option>
              <option value="pending_review">Em revisão</option>
              <option value="published">Publicado</option>
              <option value="archived">Arquivado</option>
            </select>
          </div>
        </div>

        <input
          type="text"
          placeholder="Subtítulo / Deck (resumo curto)"
          value={deck}
          onChange={(e) => setDeck(e.target.value)}
          className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
        />

        <input
          type="text"
          placeholder="URL da imagem de capa (opcional)"
          value={coverImageUrl}
          onChange={(e) => setCoverImageUrl(e.target.value)}
          className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
        />

        {viewMode === "preview" ? (
          <article className="rounded-xl border border-zinc-800 bg-zinc-950/90 p-6 sm:p-8 space-y-4 max-w-3xl">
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
            rows={14}
            placeholder="Conteúdo em Markdown..."
            value={contentMd}
            onChange={(e) => setContentMd(e.target.value)}
            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm leading-relaxed text-zinc-100"
          />
        )}

        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50 cursor-pointer"
        >
          {editingId ? "Salvar Alterações" : "Criar Matéria"}
        </button>
      </form>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
          Matérias ({filteredPosts.length})
        </h3>
        {filteredPosts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-800 p-8 text-center text-sm text-zinc-400">
            Nenhuma matéria cadastrada para este projeto ainda.
          </div>
        ) : (
          <div className="space-y-2">
            {filteredPosts.map((post) => (
              <div
                key={post.id}
                className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-indigo-400 shrink-0" />
                    <button
                      type="button"
                      onClick={() => loadPost(post)}
                      className="text-sm font-medium text-zinc-100 hover:text-indigo-300 text-left truncate cursor-pointer"
                    >
                      {post.title}
                    </button>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] uppercase font-medium ${
                        post.status === "published"
                          ? "bg-emerald-500/15 text-emerald-300"
                          : post.status === "pending_review"
                            ? "bg-amber-500/15 text-amber-300"
                            : "bg-zinc-700/40 text-zinc-300"
                      }`}
                    >
                      {post.status}
                    </span>
                    {(reportCountByPostId[post.id] ?? 0) > 0 && (
                      <span className="rounded-full bg-red-500/20 px-2 py-0.5 text-[10px] uppercase font-semibold text-red-300">
                        Reportado ({reportCountByPostId[post.id]})
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-zinc-400 mt-1 truncate">
                    /{post.slug} · {post.category} · {post.authorName}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => loadPost(post, "preview")}
                    className="rounded-lg bg-zinc-800 px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-700 flex items-center gap-1 cursor-pointer"
                    title="Abrir em modo de leitura"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Ler
                  </button>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() =>
                      startTransition(async () => {
                        setError(null);
                        const res = await generateSocialPackFromBlogAction(post.id);
                        if (!res.ok) {
                          setError(res.error);
                        } else {
                          setAutomationNotice(res.summary);
                        }
                      })
                    }
                    className="rounded-lg bg-indigo-600/20 px-2.5 py-1.5 text-xs font-medium text-indigo-300 hover:bg-indigo-600/30 flex items-center gap-1 cursor-pointer"
                    title="Gerar roteiro TikTok/Shorts, Instagram e X"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    Social Pack
                  </button>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() =>
                      startTransition(async () => {
                        setError(null);
                        const res = await generateVideoKitFromBlogAction(post.id);
                        if (!res.ok) {
                          setError(res.error);
                        } else {
                          setAutomationNotice(res.summary);
                        }
                      })
                    }
                    className="rounded-lg bg-amber-600/20 px-2.5 py-1.5 text-xs font-medium text-amber-300 hover:bg-amber-600/30 flex items-center gap-1 cursor-pointer"
                    title="Gerar Video Kit 9:16 (roteiro cena-a-cena + áudio TTS + legendas SRT)"
                  >
                    <Film className="h-3.5 w-3.5" />
                    Gerar Vídeo
                  </button>
                  {post.status !== "published" && (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() =>
                        startTransition(() => {
                          void updateBlogStatusAction(post.id, "published");
                        })
                      }
                      className="rounded-lg bg-emerald-600/20 px-2.5 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-600/30 flex items-center gap-1 cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Publicar
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() =>
                      startTransition(() => {
                        void deleteBlogPostAction(post.id);
                      })
                    }
                    className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-800 hover:text-red-400 cursor-pointer"
                    title="Excluir matéria"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
