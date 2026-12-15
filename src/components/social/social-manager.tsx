"use client";

import { useState, useTransition } from "react";
import {
  Check,
  CopyPlus,
  Download,
  ExternalLink,
  Film,
  Link2,
  Loader2,
  Pencil,
  Plus,
  Send,
  Share2,
  Sliders,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import type { Project, SocialConnection, SocialPost } from "@/db/schema";
import {
  cloneVideoKitForPlatformAction,
  deleteSocialPostAction,
  publishSocialPostNowAction,
  saveSocialPostAction,
  triggerRenderVideoAction,
  updateSocialStatusAction,
} from "@/app/actions/social";
import {
  getPostVideoOverride,
  getProjectVideoBrandKit,
  TARGET_PLATFORM_PROFILES,
  type TargetPlatformProfileId,
} from "@/lib/video-production";
import { SceneImageEditor } from "@/components/social/scene-image-editor";
import { SocialConnectionsPanel } from "@/components/social/social-connections-panel";
import { VideoBrandKitPanel } from "@/components/social/video-brand-kit-panel";
import { VideoStudioModal } from "@/components/social/video-studio-modal";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { EmptyState } from "@/components/ui/empty-state";

interface SocialManagerProps {
  project: Project;
  initialPosts: SocialPost[];
  initialConnections: SocialConnection[];
  studioEnabled?: boolean;
  initialTab?: "queue" | "brand-kit" | "connections";
}

function hasReadyMp4Url(mediaUrl?: string | null): boolean {
  const trimmed = mediaUrl?.trim() ?? "";
  if (!trimmed) return false;
  if (trimmed.startsWith("https://github.com/") && trimmed.includes("/actions/runs/")) {
    return false;
  }
  return true;
}

export function SocialManager({
  project,
  initialPosts,
  initialConnections,
  studioEnabled = true,
  initialTab = "queue",
}: SocialManagerProps) {
  const [activeTab, setActiveTab] = useState<"queue" | "brand-kit" | "connections">(initialTab);
  const [showForm, setShowForm] = useState(false);
  const [studioPostId, setStudioPostId] = useState<string | null>(null);
  const [platformFilter, setPlatformFilter] = useState<string>("all");
  const [onlyVideoKits, setOnlyVideoKits] = useState(false);

  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [platform, setPlatform] = useState<"youtube" | "tiktok" | "instagram" | "x">("tiktok");
  const [format, setFormat] = useState<
    "short" | "video" | "reel" | "carousel" | "thread" | "post"
  >("short");
  const [title, setTitle] = useState("");
  const [caption, setCaption] = useState("");
  const [scriptMd, setScriptMd] = useState("");
  const [hashtags, setHashtags] = useState("#F1 #Formula1 #TS1");
  const [scheduledAt, setScheduledAt] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [publishedUrl, setPublishedUrl] = useState("");
  const [status, setStatus] = useState<
    "idea" | "draft" | "scheduled" | "published" | "archived"
  >("draft");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [renderingPostId, setRenderingPostId] = useState<string | null>(null);
  const [publishingPostId, setPublishingPostId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const filtered = initialPosts.filter((p) => {
    if (platformFilter !== "all" && p.platform !== platformFilter) return false;
    if (onlyVideoKits && !p.audioDataUrl && (!Array.isArray(p.scenesJson) || p.scenesJson.length === 0)) {
      return false;
    }
    return true;
  });

  const activeConnectionsCount = initialConnections.filter(
    (c) => c.isActive && Boolean(c.webhookUrl)
  ).length;
  const brandKit = getProjectVideoBrandKit(project.metadata);
  const activeStudioPost = studioPostId
    ? initialPosts.find((p) => p.id === studioPostId) ?? null
    : null;

  function resetForm(closeAfter = true) {
    setEditingId(undefined);
    setTitle("");
    setCaption("");
    setScriptMd("");
    setHashtags("#F1 #Formula1 #TS1");
    setScheduledAt("");
    setMediaUrl("");
    setPublishedUrl("");
    setStatus("draft");
    if (closeAfter) setShowForm(false);
  }

  function openNewPostForm() {
    if (showForm && !editingId) {
      setShowForm(false);
      return;
    }
    resetForm(false);
    setActiveTab("queue");
    setShowForm(true);
  }

  function loadPost(post: SocialPost) {
    setEditingId(post.id);
    setPlatform(post.platform);
    setFormat(post.format);
    setTitle(post.title);
    setCaption(post.caption);
    setScriptMd(post.scriptMd);
    setHashtags(post.hashtags.join(" "));
    setScheduledAt(
      post.scheduledAt ? new Date(post.scheduledAt).toISOString().slice(0, 16) : ""
    );
    setMediaUrl(post.mediaUrl);
    setPublishedUrl(post.publishedUrl);
    setStatus(post.status);
    setActiveTab("queue");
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
      const res = await saveSocialPostAction({
        id: editingId,
        projectId: project.id,
        platform,
        format,
        title,
        caption,
        scriptMd,
        hashtags,
        scheduledAt: scheduledAt || undefined,
        mediaUrl,
        publishedUrl,
        status,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      resetForm(true);
      setNotice(editingId ? "Post social atualizado." : "Post social criado.");
    });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Social Hub & Vídeo"
        description="Passo 3 e 4 do fluxo: edite roteiros e cenas 9:16, baixe áudio/MP4 ou conecte webhooks para publicação automática."
        projectBadge={{ name: project.name, slug: project.slug, status: project.status }}
        actions={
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
                Novo Post / Roteiro
              </>
            )}
          </button>
        }
      />

      {/* Abas Principais */}
      <div className="flex flex-wrap items-center gap-2 border-b border-zinc-800 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab("queue")}
          className={`inline-flex items-center gap-2 border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
            activeTab === "queue"
              ? "border-indigo-500/60 bg-indigo-600/20 text-indigo-200"
              : "border-zinc-800 bg-zinc-900/50 text-zinc-400 hover:text-zinc-200"
          }`}
        >
          <Share2 className="h-3.5 w-3.5" />
          Fila &amp; Video Kits ({initialPosts.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("brand-kit")}
          className={`inline-flex items-center gap-2 border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
            activeTab === "brand-kit"
              ? "border-amber-500/60 bg-amber-500/20 text-amber-200"
              : "border-zinc-800 bg-zinc-900/50 text-zinc-400 hover:text-zinc-200"
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" />
          Brand Kit &amp; Vídeo
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("connections")}
          className={`inline-flex items-center gap-2 border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
            activeTab === "connections"
              ? "border-teal-500/60 bg-teal-600/20 text-teal-200"
              : "border-zinc-800 bg-zinc-900/50 text-zinc-400 hover:text-zinc-200"
          }`}
        >
          <Link2 className="h-3.5 w-3.5" />
          Conexões &amp; Webhooks ({activeConnectionsCount}/4 ativas)
        </button>
      </div>

      {error && (
        <p className="text-sm text-red-300 bg-red-500/10 border border-red-500/30 px-4 py-2.5">
          {error}
        </p>
      )}
      {notice && (
        <p className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 px-4 py-2.5">
          {notice}
        </p>
      )}

      {activeTab === "connections" ? (
        <SocialConnectionsPanel projectId={project.id} connections={initialConnections} />
      ) : activeTab === "brand-kit" ? (
        <VideoBrandKitPanel projectId={project.id} initialBrandKit={brandKit} />
      ) : (
        <div className="space-y-6">
          {showForm && (
            <form
              onSubmit={handleSubmit}
              className="border border-zinc-800 bg-zinc-900/60 p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold flex items-center gap-2">
                  {editingId ? (
                    <>
                      <Pencil className="h-4 w-4 text-indigo-400" />
                      Editar Post Social
                    </>
                  ) : (
                    <>
                      <Plus className="h-4 w-4 text-indigo-400" />
                      Novo Post / Roteiro Social
                    </>
                  )}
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
                  type="text"
                  required
                  placeholder="Título do conteúdo"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="md:col-span-2 border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
                />
                <select
                  value={platform}
                  onChange={(e) =>
                    setPlatform(e.target.value as "youtube" | "tiktok" | "instagram" | "x")
                  }
                  className="border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
                >
                  <option value="tiktok">TikTok</option>
                  <option value="youtube">YouTube</option>
                  <option value="instagram">Instagram</option>
                  <option value="x">X (Twitter)</option>
                </select>
                <select
                  value={format}
                  onChange={(e) =>
                    setFormat(
                      e.target.value as
                        | "short"
                        | "video"
                        | "reel"
                        | "carousel"
                        | "thread"
                        | "post"
                    )
                  }
                  className="border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
                >
                  <option value="short">Short / Vertical</option>
                  <option value="video">Vídeo Longo</option>
                  <option value="reel">Reel</option>
                  <option value="carousel">Carrossel</option>
                  <option value="thread">Thread</option>
                  <option value="post">Post Único</option>
                </select>
              </div>

              <textarea
                rows={3}
                placeholder="Legenda / Copy da publicação"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                className="w-full border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              />

              <textarea
                rows={4}
                placeholder="Roteiro de vídeo / cenas (ideal para TikTok e YouTube Shorts)"
                value={scriptMd}
                onChange={(e) => setScriptMd(e.target.value)}
                className="w-full border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              />

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input
                  type="text"
                  placeholder="Hashtags (#F1 #TS1)"
                  value={hashtags}
                  onChange={(e) => setHashtags(e.target.value)}
                  className="border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
                />
                <input
                  type="datetime-local"
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                  className="border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
                />
                <select
                  value={status}
                  onChange={(e) =>
                    setStatus(
                      e.target.value as "idea" | "draft" | "scheduled" | "published" | "archived"
                    )
                  }
                  className="border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
                >
                  <option value="idea">Ideia</option>
                  <option value="draft">Rascunho</option>
                  <option value="scheduled">Agendado</option>
                  <option value="published">Publicado</option>
                  <option value="archived">Arquivado</option>
                </select>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="URL do vídeo (.mp4 / Cloudflare R2 — opcional)"
                  value={mediaUrl}
                  onChange={(e) => setMediaUrl(e.target.value)}
                  className="w-full border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
                />
                <input
                  type="text"
                  placeholder="URL publicada (opcional)"
                  value={publishedUrl}
                  onChange={(e) => setPublishedUrl(e.target.value)}
                  className="w-full border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={isPending}
                  className="bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50 cursor-pointer"
                >
                  {editingId ? "Salvar Alterações" : "Criar Post Social"}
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

          {/* Filtros de Rede & Video Kits */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: "all", label: "Todas" },
                { id: "tiktok", label: "TikTok" },
                { id: "instagram", label: "Instagram" },
                { id: "youtube", label: "YouTube" },
                { id: "x", label: "X (Twitter)" },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setPlatformFilter(item.id)}
                  className={`border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    platformFilter === item.id
                      ? "border-indigo-500/60 bg-indigo-600/20 text-indigo-200"
                      : "border-zinc-800 bg-zinc-900/50 text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setOnlyVideoKits((v) => !v)}
              className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                onlyVideoKits
                  ? "border-amber-500/60 bg-amber-500/15 text-amber-300"
                  : "border-zinc-800 bg-zinc-900/50 text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <Film className="h-3.5 w-3.5" />
              Apenas Video Kits
            </button>
          </div>

          <section className="space-y-3">
            {filtered.length === 0 ? (
              <EmptyState
                icon={<Share2 className="h-5 w-5" />}
                title="Nenhum post social na fila"
                description="Gere um Social Pack ou Video Kit 9:16 em 1 clique a partir de uma matéria no Blog & CMS, ou crie manualmente acima."
              />
            ) : (
              <div className="space-y-3">
                {filtered.map((post) => (
                  <div
                    key={post.id}
                    className="border border-zinc-800 bg-zinc-900/50 p-4 flex flex-col lg:flex-row lg:items-start justify-between gap-4"
                  >
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="bg-zinc-800 px-2 py-0.5 text-[10px] uppercase font-semibold text-zinc-200">
                          {post.platform} · {post.format}
                        </span>
                        <button
                          type="button"
                          onClick={() => loadPost(post)}
                          className="text-sm font-semibold text-zinc-100 hover:text-indigo-300 text-left cursor-pointer"
                        >
                          {post.title}
                        </button>
                        <StatusBadge status={post.status} />
                        {post.scheduledAt && (
                          <span className="text-[11px] text-zinc-400">
                            Agendado:{" "}
                            {new Date(post.scheduledAt).toLocaleString("pt-BR")}
                          </span>
                        )}
                      </div>

                      {post.caption && (
                        <p className="text-xs text-zinc-400 line-clamp-2">{post.caption}</p>
                      )}

                      {post.hashtags.length > 0 && (
                        <p className="text-[11px] text-indigo-300/80">
                          {post.hashtags.join(" ")}
                        </p>
                      )}

                      {post.audioDataUrl && (
                        <div className="pt-1 flex flex-wrap items-center gap-2">
                          <audio controls src={post.audioDataUrl} className="h-8 max-w-full" />
                          <a
                            href={post.audioDataUrl}
                            download={`narracao-${post.id.slice(0, 8)}.wav`}
                            className="border border-zinc-700 px-2.5 py-1 text-[11px] text-zinc-200 hover:bg-zinc-800 inline-flex items-center gap-1"
                          >
                            <Download className="h-3 w-3" />
                            Áudio (.wav)
                          </a>
                          {post.subtitlesSrt && (
                            <a
                              href={`data:text/plain;charset=utf-8,${encodeURIComponent(
                                post.subtitlesSrt
                              )}`}
                              download={`legendas-${post.id.slice(0, 8)}.srt`}
                              className="border border-zinc-700 px-2.5 py-1 text-[11px] text-zinc-200 hover:bg-zinc-800 inline-flex items-center gap-1"
                            >
                              <Download className="h-3 w-3" />
                              Legendas (.srt)
                            </a>
                          )}
                          {hasReadyMp4Url(post.mediaUrl) ? (
                            <a
                              href={post.mediaUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="bg-emerald-600/20 border border-emerald-500/30 px-2.5 py-1 text-[11px] text-emerald-300 hover:bg-emerald-600/30 inline-flex items-center gap-1"
                            >
                              <Download className="h-3 w-3" />
                              Baixar MP4 (R2)
                            </a>
                          ) : (
                            <>
                              <button
                                type="button"
                                disabled={isPending || Boolean(renderingPostId)}
                                onClick={() => {
                                  setError(null);
                                  setNotice(null);
                                  setRenderingPostId(post.id);
                                  startTransition(async () => {
                                    try {
                                      const res = await triggerRenderVideoAction(post.id);
                                      if (!res.ok) {
                                        setError(res.error);
                                        return;
                                      }
                                      if (res.dispatched) {
                                        setNotice(
                                          `Renderização MP4 iniciada no GitHub Actions para "${post.title}". Aguarde ~1 min e recarregue esta página.`
                                        );
                                      } else {
                                        try {
                                          await navigator.clipboard.writeText(res.postId);
                                        } catch {
                                          // ignore clipboard failure
                                        }
                                        window.open(res.workflowUrl, "_blank", "noopener,noreferrer");
                                        setNotice(
                                          `ID ${res.postId} copiado! Cole no campo "social_post_id" e clique em Run workflow no GitHub Actions (dica: adicione GITHUB_WORKFLOW_TOKEN na Vercel para 1 clique direto).`
                                        );
                                      }
                                    } finally {
                                      setRenderingPostId(null);
                                    }
                                  });
                                }}
                                className="border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-[11px] font-medium text-amber-200 hover:bg-amber-500/25 inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                                title="Gerar arquivo .mp4 (cenas + áudio + legendas) e subir para o Cloudflare R2"
                              >
                                {renderingPostId === post.id ? (
                                  <>
                                    <Loader2 className="h-3 w-3 animate-spin" />
                                    Iniciando render...
                                  </>
                                ) : (
                                  <>
                                    <Film className="h-3 w-3" />
                                    Renderizar MP4
                                    <ExternalLink className="h-2.5 w-2.5 opacity-70" />
                                  </>
                                )}
                              </button>
                              <span
                                className="border border-zinc-800 px-2 py-1 text-[10px] text-zinc-400 select-all"
                                title="ID do Video Kit"
                              >
                                ID: {post.id}
                              </span>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => setStudioPostId(post.id)}
                            className="border border-indigo-500/40 bg-indigo-500/15 px-2.5 py-1 text-[11px] font-medium text-indigo-200 hover:bg-indigo-500/25 inline-flex items-center gap-1 cursor-pointer"
                            title="Editar legendas, estilo visual, voz TTS, trilha do R2 e vinheta"
                          >
                            <Sliders className="h-3 w-3" />
                            Legendas &amp; Áudio
                          </button>
                          <label className="inline-flex items-center gap-1 border border-zinc-700 bg-zinc-900 px-2 py-1 text-[10px] text-zinc-300">
                            <CopyPlus className="h-3 w-3 text-teal-400" />
                            <select
                              defaultValue=""
                              disabled={isPending}
                              onChange={(e) => {
                                const chosen = e.target.value as TargetPlatformProfileId | "";
                                e.target.value = "";
                                if (!chosen) return;
                                setError(null);
                                setNotice(null);
                                startTransition(async () => {
                                  const res = await cloneVideoKitForPlatformAction({
                                    postId: post.id,
                                    targetProfile: chosen,
                                  });
                                  if (!res.ok) setError(res.error);
                                  else setNotice(`Variante "${res.label}" criada na fila com Safe Zone ajustada!`);
                                });
                              }}
                              className="bg-transparent text-zinc-200 outline-none cursor-pointer"
                            >
                              <option value="" className="bg-zinc-950">
                                Adaptar p/ rede...
                              </option>
                              {Object.values(TARGET_PLATFORM_PROFILES).map((prof) => (
                                <option key={prof.id} value={prof.id} className="bg-zinc-950">
                                  {prof.label}
                                </option>
                              ))}
                            </select>
                          </label>
                        </div>
                      )}

                      {Array.isArray(post.scenesJson) && post.scenesJson.length > 0 && (
                        <SceneImageEditor
                          postId={post.id}
                          scenes={post.scenesJson}
                          studioEnabled={studioEnabled}
                        />
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => loadPost(post)}
                        className="border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-300 hover:bg-zinc-800 inline-flex items-center gap-1 cursor-pointer"
                        title="Editar post"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Editar
                      </button>

                      {post.status !== "published" && (() => {
                        const isVideoKit =
                          Boolean(post.audioDataUrl) ||
                          (Array.isArray(post.scenesJson) && post.scenesJson.length > 0);
                        const missingMp4 = isVideoKit && !hasReadyMp4Url(post.mediaUrl);
                        const isPublishingThis = publishingPostId === post.id;

                        return (
                          <>
                            <button
                              type="button"
                              disabled={isPending || missingMp4 || Boolean(publishingPostId)}
                              onClick={() => {
                                setError(null);
                                setNotice(null);
                                setPublishingPostId(post.id);
                                startTransition(async () => {
                                  try {
                                    const res = await publishSocialPostNowAction(post.id);
                                    if (!res.ok) setError(res.error);
                                    else setNotice(`Post "${post.title}" enviado via Webhook!`);
                                  } finally {
                                    setPublishingPostId(null);
                                  }
                                });
                              }}
                              className={`border px-2.5 py-1.5 text-xs font-medium inline-flex items-center gap-1 transition-colors ${
                                missingMp4
                                  ? "border-zinc-800 bg-zinc-900 text-zinc-500 cursor-not-allowed"
                                  : "border-teal-500/30 bg-teal-600/20 text-teal-300 hover:bg-teal-600/30 cursor-pointer disabled:opacity-50"
                              }`}
                              title={
                                missingMp4
                                  ? "Renderize o MP4 no botão acima antes de enviar para a rede"
                                  : "Disparar publicação automática via Webhook configurado"
                              }
                            >
                              {isPublishingThis ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Send className="h-3.5 w-3.5" />
                              )}
                              {isPublishingThis
                                ? "Enviando..."
                                : missingMp4
                                  ? "Aguardando MP4"
                                  : "Enviar Rede"}
                            </button>
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() =>
                                startTransition(() => {
                                  void updateSocialStatusAction(post.id, "published");
                                })
                              }
                              className="border border-emerald-500/30 bg-emerald-600/20 px-2.5 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-600/30 inline-flex items-center gap-1 cursor-pointer"
                              title="Apenas marcar como publicado manualmente"
                            >
                              <Check className="h-3.5 w-3.5" />
                              Marcar OK
                            </button>
                          </>
                        );
                      })()}

                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() =>
                          startTransition(() => {
                            void deleteSocialPostAction(post.id);
                          })
                        }
                        className="border border-transparent p-1.5 text-zinc-500 hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-400 cursor-pointer"
                        title="Excluir"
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
      )}

      {activeStudioPost && (
        <VideoStudioModal
          projectId={project.id}
          post={activeStudioPost}
          brandKit={brandKit}
          initialOverride={getPostVideoOverride(project.metadata, activeStudioPost.id)}
          onClose={() => setStudioPostId(null)}
          onStatusMessage={(msg) => setNotice(msg)}
        />
      )}
    </div>
  );
}
