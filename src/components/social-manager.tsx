"use client";

import { useState, useTransition } from "react";
import { Check, Download, Plus, Send, Share2, Trash2 } from "lucide-react";
import type { Project, SocialPost } from "@/db/schema";
import { useDefaultProject } from "@/hooks/use-default-project";
import {
  deleteSocialPostAction,
  publishSocialPostNowAction,
  saveSocialPostAction,
  updateSocialStatusAction,
} from "@/app/actions/social";
import { SceneImageEditor } from "@/components/scene-image-editor";

interface SocialManagerProps {
  projects: Project[];
  initialPosts: SocialPost[];
}

export function SocialManager({ projects, initialPosts }: SocialManagerProps) {
  const { selectedProjectId, setSelectedProjectId } = useDefaultProject(projects);
  const [platformFilter, setPlatformFilter] = useState<string>("all");
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [platform, setPlatform] = useState<"youtube" | "tiktok" | "instagram" | "x">("tiktok");
  const [format, setFormat] = useState<"short" | "video" | "reel" | "carousel" | "thread" | "post">("short");
  const [title, setTitle] = useState("");
  const [caption, setCaption] = useState("");
  const [scriptMd, setScriptMd] = useState("");
  const [hashtags, setHashtags] = useState("#F1 #Formula1 #TS1");
  const [scheduledAt, setScheduledAt] = useState("");
  const [publishedUrl, setPublishedUrl] = useState("");
  const [status, setStatus] = useState<"idea" | "draft" | "scheduled" | "published" | "archived">("draft");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const filtered = initialPosts.filter((p) => {
    if (selectedProjectId && p.projectId !== selectedProjectId) return false;
    if (platformFilter !== "all" && p.platform !== platformFilter) return false;
    return true;
  });

  function resetForm() {
    setEditingId(undefined);
    setTitle("");
    setCaption("");
    setScriptMd("");
    setScheduledAt("");
    setPublishedUrl("");
    setStatus("draft");
  }

  function loadPost(post: SocialPost) {
    setEditingId(post.id);
    setSelectedProjectId(post.projectId);
    setPlatform(post.platform);
    setFormat(post.format);
    setTitle(post.title);
    setCaption(post.caption);
    setScriptMd(post.scriptMd);
    setHashtags(post.hashtags.join(" "));
    setScheduledAt(post.scheduledAt ? new Date(post.scheduledAt).toISOString().slice(0, 16) : "");
    setPublishedUrl(post.publishedUrl);
    setStatus(post.status);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedProjectId) return;
    setError(null);
    startTransition(async () => {
      const res = await saveSocialPostAction({
        id: editingId,
        projectId: selectedProjectId,
        platform,
        format,
        title,
        caption,
        scriptMd,
        hashtags,
        scheduledAt: scheduledAt || undefined,
        publishedUrl,
        status,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      resetForm();
    });
  }

  if (projects.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-zinc-800 p-8 text-center text-sm text-zinc-400">
        Cadastre um projeto em <strong>Projetos</strong> antes de gerenciar o Social Hub.
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center gap-3">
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

        <select
          value={platformFilter}
          onChange={(e) => setPlatformFilter(e.target.value)}
          className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100"
        >
          <option value="all">Todas as redes</option>
          <option value="youtube">YouTube</option>
          <option value="tiktok">TikTok</option>
          <option value="instagram">Instagram</option>
          <option value="x">X (Twitter)</option>
        </select>

        {error && <p className="text-sm text-red-400">{error}</p>}
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold flex items-center gap-2">
            <Plus className="h-4 w-4 text-indigo-400" />
            {editingId ? "Editar Post Social" : "Novo Post / Roteiro Social"}
          </h2>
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

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input
            type="text"
            required
            placeholder="Título do conteúdo"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="md:col-span-2 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
          />
          <select
            value={platform}
            onChange={(e) => setPlatform(e.target.value as "youtube" | "tiktok" | "instagram" | "x")}
            className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
          >
            <option value="tiktok">TikTok</option>
            <option value="youtube">YouTube</option>
            <option value="instagram">Instagram</option>
            <option value="x">X (Twitter)</option>
          </select>
          <select
            value={format}
            onChange={(e) =>
              setFormat(e.target.value as "short" | "video" | "reel" | "carousel" | "thread" | "post")
            }
            className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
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
          className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
        />

        <textarea
          rows={4}
          placeholder="Roteiro de vídeo / cenas (ideal para TikTok e YouTube Shorts)"
          value={scriptMd}
          onChange={(e) => setScriptMd(e.target.value)}
          className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            type="text"
            placeholder="Hashtags (#F1 #TS1)"
            value={hashtags}
            onChange={(e) => setHashtags(e.target.value)}
            className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
          />
          <input
            type="datetime-local"
            value={scheduledAt}
            onChange={(e) => setScheduledAt(e.target.value)}
            className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
          />
          <select
            value={status}
            onChange={(e) =>
              setStatus(e.target.value as "idea" | "draft" | "scheduled" | "published" | "archived")
            }
            className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
          >
            <option value="idea">Ideia</option>
            <option value="draft">Rascunho</option>
            <option value="scheduled">Agendado</option>
            <option value="published">Publicado</option>
            <option value="archived">Arquivado</option>
          </select>
        </div>

        <input
          type="text"
          placeholder="URL publicada (opcional)"
          value={publishedUrl}
          onChange={(e) => setPublishedUrl(e.target.value)}
          className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
        />

        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50 cursor-pointer"
        >
          {editingId ? "Salvar Alterações" : "Criar Post Social"}
        </button>
      </form>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
          Fila Social ({filtered.length})
        </h3>
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-800 p-8 text-center text-sm text-zinc-400">
            Nenhum post social cadastrado. Você também pode gerar um Social Pack em 1 clique na aba <strong>Blog &amp; CMS</strong>.
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map((post) => (
              <div
                key={post.id}
                className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Share2 className="h-4 w-4 text-indigo-400 shrink-0" />
                    <span className="rounded bg-zinc-800 px-2 py-0.5 text-[10px] uppercase font-semibold text-zinc-200">
                      {post.platform} · {post.format}
                    </span>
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
                          : post.status === "scheduled"
                            ? "bg-amber-500/15 text-amber-300"
                            : "bg-zinc-700/40 text-zinc-300"
                      }`}
                    >
                      {post.status}
                    </span>
                  </div>
                  {post.caption && (
                    <p className="text-xs text-zinc-400 mt-1 line-clamp-2">{post.caption}</p>
                  )}
                  {post.audioDataUrl && (
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <audio controls src={post.audioDataUrl} className="h-8 max-w-full" />
                      <a
                        href={post.audioDataUrl}
                        download={`narracao-${post.id.slice(0, 8)}.wav`}
                        className="rounded-lg border border-zinc-700 px-2.5 py-1 text-[11px] text-zinc-200 hover:bg-zinc-800 inline-flex items-center gap-1"
                      >
                        <Download className="h-3 w-3" />
                        Áudio (.wav)
                      </a>
                      {post.subtitlesSrt && (
                        <a
                          href={`data:text/plain;charset=utf-8,${encodeURIComponent(post.subtitlesSrt)}`}
                          download={`legendas-${post.id.slice(0, 8)}.srt`}
                          className="rounded-lg border border-zinc-700 px-2.5 py-1 text-[11px] text-zinc-200 hover:bg-zinc-800 inline-flex items-center gap-1"
                        >
                          <Download className="h-3 w-3" />
                          Legendas (.srt)
                        </a>
                      )}
                      {post.mediaUrl ? (
                        <a
                          href={post.mediaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-lg bg-emerald-600/20 border border-emerald-500/30 px-2.5 py-1 text-[11px] text-emerald-300 hover:bg-emerald-600/30 inline-flex items-center gap-1"
                        >
                          <Download className="h-3 w-3" />
                          Baixar MP4 (GitHub)
                        </a>
                      ) : (
                        <span
                          className="rounded-lg border border-zinc-800 px-2 py-1 text-[10px] text-zinc-400 select-all"
                          title="Use este ID no workflow Render Video MP4 do GitHub Actions"
                        >
                          ID: {post.id}
                        </span>
                      )}
                    </div>
                  )}
                  {Array.isArray(post.scenesJson) && post.scenesJson.length > 0 && (
                    <SceneImageEditor postId={post.id} scenes={post.scenesJson} />
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {post.status !== "published" && (
                    <>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => {
                          setError(null);
                          startTransition(async () => {
                            const res = await publishSocialPostNowAction(post.id);
                            if (!res.ok) setError(res.error);
                          });
                        }}
                        className="rounded-lg bg-teal-600/20 px-2.5 py-1.5 text-xs font-medium text-teal-300 hover:bg-teal-600/30 flex items-center gap-1 cursor-pointer"
                        title="Disparar publicação automática via Webhook configurado"
                      >
                        <Send className="h-3.5 w-3.5" />
                        Enviar Rede
                      </button>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() =>
                          startTransition(() => {
                            void updateSocialStatusAction(post.id, "published");
                          })
                        }
                        className="rounded-lg bg-emerald-600/20 px-2.5 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-600/30 flex items-center gap-1 cursor-pointer"
                        title="Apenas marcar como publicado manualmente"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Marcar OK
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() =>
                      startTransition(() => {
                        void deleteSocialPostAction(post.id);
                      })
                    }
                    className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-800 hover:text-red-400 cursor-pointer"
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
  );
}
