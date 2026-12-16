"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  Copy,
  Image as ImageIcon,
  Images,
  Loader2,
  Monitor,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
  X,
} from "lucide-react";
import type { Project } from "@/db/schema";
import {
  addProjectGalleryImageAction,
  removeProjectGalleryImageAction,
  reuseGalleryImageInBlogAction,
  reuseGalleryImageInSocialSceneAction,
  setProjectHomeBackgroundAction,
} from "@/app/actions/gallery";
import { compressDataUrlForAspect } from "@/lib/media/image-utils";
import type { GalleryAspectRatio, ProjectGalleryItem } from "@/lib/project-gallery";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";

interface BlogTargetOption {
  id: string;
  title: string;
  status: string;
}

interface SocialTargetOption {
  id: string;
  title: string;
  platform: string;
  scenesCount: number;
}

interface ProjectGalleryManagerProps {
  project: Project;
  initialItems: ProjectGalleryItem[];
  initialHomeBackgroundUrl: string | null;
  blogTargets: BlogTargetOption[];
  socialTargets: SocialTargetOption[];
  studioEnabled?: boolean;
}

type SourceFilter = "all" | "gallery" | "blog" | "social" | "curation";

export function ProjectGalleryManager({
  project,
  initialItems,
  initialHomeBackgroundUrl,
  blogTargets,
  socialTargets,
  studioEnabled = true,
}: ProjectGalleryManagerProps) {
  const router = useRouter();
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [homeBackgroundUrl, setHomeBackgroundUrl] = useState<string | null>(
    initialHomeBackgroundUrl
  );
  const [bgUrlInput, setBgUrlInput] = useState(initialHomeBackgroundUrl ?? "");

  const [showAddForm, setShowAddForm] = useState(false);
  const [newLabel, setNewLabel] = useState("");
  const [newImageUrl, setNewImageUrl] = useState("");
  const [newAspect, setNewAspect] = useState<GalleryAspectRatio>("16:9");
  const [newTags, setNewTags] = useState("");

  const [reuseItem, setReuseItem] = useState<ProjectGalleryItem | null>(null);
  const [reuseTargetType, setReuseTargetType] = useState<"blog" | "social">("blog");
  const [selectedBlogId, setSelectedBlogId] = useState(blogTargets[0]?.id ?? "");
  const [selectedSocialId, setSelectedSocialId] = useState(socialTargets[0]?.id ?? "");
  const [selectedSceneIdx, setSelectedSceneIdx] = useState(0);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const galleryFileRef = useRef<HTMLInputElement>(null);
  const bgFileRef = useRef<HTMLInputElement>(null);

  const isTs1Project =
    project.slug.toLowerCase().includes("ts1") ||
    project.name.toLowerCase().includes("ts1");

  const filteredItems = useMemo(() => {
    return initialItems.filter((item) => {
      if (sourceFilter !== "all" && item.source !== sourceFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesLabel = item.label.toLowerCase().includes(q);
        const matchesSource = item.sourceLabel.toLowerCase().includes(q);
        const matchesTags = item.tags.some((t) => t.toLowerCase().includes(q));
        return matchesLabel || matchesSource || matchesTags;
      }
      return true;
    });
  }, [initialItems, sourceFilter, searchQuery]);

  const counts = useMemo(
    () => ({
      all: initialItems.length,
      gallery: initialItems.filter((i) => i.source === "gallery").length,
      blog: initialItems.filter((i) => i.source === "blog").length,
      social: initialItems.filter((i) => i.source === "social").length,
      curation: initialItems.filter((i) => i.source === "curation").length,
    }),
    [initialItems]
  );

  function readAndCompressFile(
    file: File,
    aspect: GalleryAspectRatio,
    onDone: (dataUrl: string) => void
  ) {
    setError(null);
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const raw = typeof ev.target?.result === "string" ? ev.target.result : "";
      if (!raw) {
        setError("Não foi possível ler o arquivo.");
        return;
      }
      try {
        const compressed = await compressDataUrlForAspect(raw, aspect);
        onDone(compressed);
      } catch {
        setError("Falha ao processar a imagem selecionada.");
      }
    };
    reader.onerror = () => setError("Não foi possível ler o arquivo selecionado.");
    reader.readAsDataURL(file);
  }

  function handleSaveHomeBackground(urlToSave: string) {
    setError(null);
    setNotice(null);
    startTransition(async () => {
      const res = await setProjectHomeBackgroundAction(project.id, urlToSave);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setHomeBackgroundUrl(res.homeBackgroundImageUrl);
      setBgUrlInput(res.homeBackgroundImageUrl ?? "");
      setNotice(
        res.homeBackgroundImageUrl
          ? `Background da página inicial atualizado para "${project.name}"!`
          : "Background personalizado removido (usando padrão do site)."
      );
      router.refresh();
    });
  }

  function handleAddToGallery(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    startTransition(async () => {
      const res = await addProjectGalleryImageAction({
        projectId: project.id,
        label: newLabel,
        imageUrl: newImageUrl,
        aspectRatio: newAspect,
        tags: newTags,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setNewLabel("");
      setNewImageUrl("");
      setNewTags("");
      setShowAddForm(false);
      setNotice(`Imagem "${res.image.label}" adicionada à galeria de ${project.name}.`);
      router.refresh();
    });
  }

  function handleSaveItemToGallery(item: ProjectGalleryItem) {
    setError(null);
    setNotice(null);
    startTransition(async () => {
      const res = await addProjectGalleryImageAction({
        projectId: project.id,
        label: item.label,
        imageUrl: item.imageUrl,
        aspectRatio: item.aspectRatio ?? "16:9",
        tags: item.tags.join(", "),
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setNotice(`Imagem "${item.label}" salva na galeria permanente do projeto.`);
      router.refresh();
    });
  }

  function handleRemoveGalleryItem(imageId: string) {
    setError(null);
    setNotice(null);
    startTransition(async () => {
      const res = await removeProjectGalleryImageAction(project.id, imageId);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setNotice("Imagem removida da galeria.");
      router.refresh();
    });
  }

  function handleApplyReuse() {
    if (!reuseItem) return;
    setError(null);
    setNotice(null);
    startTransition(async () => {
      if (reuseTargetType === "blog") {
        if (!selectedBlogId) {
          setError("Selecione uma matéria de destino.");
          return;
        }
        const res = await reuseGalleryImageInBlogAction({
          projectId: project.id,
          blogPostId: selectedBlogId,
          imageUrl: reuseItem.imageUrl,
        });
        if (!res.ok) {
          setError(res.error);
          return;
        }
        setNotice("Imagem aplicada como capa da matéria no Blog & CMS!");
        setReuseItem(null);
        router.refresh();
      } else {
        if (!selectedSocialId) {
          setError("Selecione um post social de destino.");
          return;
        }
        const res = await reuseGalleryImageInSocialSceneAction({
          projectId: project.id,
          postId: selectedSocialId,
          sceneIndex: selectedSceneIdx,
          imageDataUrl: reuseItem.imageUrl,
        });
        if (!res.ok) {
          setError(res.error);
          return;
        }
        setNotice(`Imagem aplicada na Cena ${selectedSceneIdx + 1} do Social Hub!`);
        setReuseItem(null);
        router.refresh();
      }
    });
  }

  const selectedSocialOption = socialTargets.find((s) => s.id === selectedSocialId);
  const availableSceneCount = Math.max(1, selectedSocialOption?.scenesCount ?? 1);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Galeria de Imagens do Projeto"
        description="Consulte, salve e reaproveite imagens do Blog, Social Hub e Estúdio Gráfico, ou defina o background da página inicial."
        projectBadge={{ name: project.name, slug: project.slug, status: project.status }}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {studioEnabled && (
              <Link
                href="/graphic-studio"
                className="inline-flex items-center gap-1.5 border border-teal-500/40 bg-teal-500/10 px-3.5 py-2 text-xs font-semibold text-teal-300 hover:bg-teal-500/20"
              >
                <Wand2 className="h-3.5 w-3.5" />
                Abrir Estúdio Gráfico
              </Link>
            )}
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                showAddForm
                  ? "border border-zinc-700 bg-zinc-900 text-zinc-200 hover:bg-zinc-800"
                  : "bg-indigo-600 text-white hover:bg-indigo-500"
              }`}
            >
              {showAddForm ? (
                <>
                  <X className="h-3.5 w-3.5" />
                  Fechar Formulário
                </>
              ) : (
                <>
                  <Plus className="h-3.5 w-3.5" />
                  Adicionar Imagem
                </>
              )}
            </button>
          </div>
        }
      />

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

      {/* Controle de Background da Página Inicial (TS1 / Projeto) */}
      <section className="border border-amber-500/30 bg-zinc-900/60 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center border border-amber-500/40 bg-amber-500/10 text-amber-300">
              <Monitor className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-zinc-100">
                Background da Página Inicial {isTs1Project ? "(TS1)" : `(${project.name})`}
              </h2>
              <p className="text-xs text-zinc-400">
                Define a imagem de fundo exibida na capa inicial do site junto ao título{" "}
                <strong className="text-zinc-200">THE STRATEGIST ONE</strong>.
              </p>
            </div>
          </div>

          {homeBackgroundUrl && (
            <button
              type="button"
              disabled={isPending}
              onClick={() => handleSaveHomeBackground("")}
              className="border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-300 hover:bg-red-500/20 cursor-pointer disabled:opacity-50"
            >
              Limpar Background
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-5 aspect-video border border-zinc-800 bg-black relative overflow-hidden flex items-center justify-center">
            {homeBackgroundUrl ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={homeBackgroundUrl}
                  alt="Preview do background da página inicial"
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/35 to-black/50" />
              </>
            ) : (
              <div className="absolute inset-0 bg-gradient-to-br from-zinc-950 via-zinc-900 to-black" />
            )}
            <span
              className="relative z-10 px-4 text-center text-lg sm:text-xl font-bold italic uppercase tracking-wider text-white select-none"
              style={{
                textShadow:
                  "0 3px 0 #000000, -1px -1px 0 #000000, 1px -1px 0 #000000, -1px 1px 0 #000000, 1px 1px 0 #000000, 0 8px 18px rgba(0,0,0,0.95)",
              }}
            >
              THE STRATEGIST ONE
            </span>
          </div>

          <div className="lg:col-span-7 space-y-3">
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={bgUrlInput}
                onChange={(e) => setBgUrlInput(e.target.value)}
                placeholder="Cole a URL da imagem (https://...) ou envie um arquivo abaixo"
                className="flex-1 min-w-[220px] border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 outline-none focus:border-amber-400"
              />
              <button
                type="button"
                disabled={isPending || !bgUrlInput.trim()}
                onClick={() => handleSaveHomeBackground(bgUrlInput)}
                className="bg-amber-500 px-4 py-2 text-xs font-bold text-black hover:bg-amber-400 disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
              >
                {isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                Aplicar URL
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={bgFileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (!file) return;
                  readAndCompressFile(file, "16:9", (compressed) => {
                    setBgUrlInput(compressed);
                    handleSaveHomeBackground(compressed);
                  });
                }}
              />
              <button
                type="button"
                disabled={isPending}
                onClick={() => bgFileRef.current?.click()}
                className="border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-200 hover:bg-zinc-800 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" />
                Enviar Arquivo do Computador (16:9)
              </button>
              <span className="text-[11px] text-zinc-400">
                Ou clique em <strong>Usar na Home</strong> em qualquer imagem da galeria abaixo.
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Formulário Adicionar Imagem à Galeria */}
      {showAddForm && (
        <form
          onSubmit={handleAddToGallery}
          className="border border-zinc-800 bg-zinc-900/60 p-4 sm:p-5 space-y-3"
        >
          <h3 className="text-sm font-semibold text-zinc-100">
            Salvar Nova Imagem na Galeria ({project.name})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="Título / descrição curta da imagem"
              className="border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100"
            />
            <select
              value={newAspect}
              onChange={(e) => setNewAspect(e.target.value as GalleryAspectRatio)}
              className="border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100"
            >
              <option value="16:9">16:9 (Horizontal / Capa / Home)</option>
              <option value="9:16">9:16 (Vertical / Reels / Shorts)</option>
              <option value="4:5">4:5 (Feed Instagram)</option>
              <option value="1:1">1:1 (Quadrado)</option>
            </select>
            <input
              type="text"
              value={newTags}
              onChange={(e) => setNewTags(e.target.value)}
              placeholder="Tags (ex: Ferrari, pitwall, Silverstone)"
              className="border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              required
              value={newImageUrl}
              onChange={(e) => setNewImageUrl(e.target.value)}
              placeholder="Cole a URL (https://...) ou faça upload do computador"
              className="flex-1 min-w-[220px] border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100"
            />
            <input
              ref={galleryFileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                if (!newLabel.trim()) {
                  setNewLabel(file.name.replace(/\.[^.]+$/, ""));
                }
                readAndCompressFile(file, newAspect, (compressed) => {
                  setNewImageUrl(compressed);
                });
              }}
            />
            <button
              type="button"
              onClick={() => galleryFileRef.current?.click()}
              className="border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-zinc-200 hover:bg-zinc-800 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" />
              Enviar Arquivo
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50 cursor-pointer"
            >
              Salvar na Galeria
            </button>
          </div>
        </form>
      )}

      {/* Filtros & Busca */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: "all", label: "Todas", count: counts.all },
              { id: "gallery", label: "Galeria Salva", count: counts.gallery },
              { id: "blog", label: "Capas do Blog", count: counts.blog },
              { id: "social", label: "Cenas Social", count: counts.social },
              { id: "curation", label: "Curadoria", count: counts.curation },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSourceFilter(tab.id)}
              className={`border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                sourceFilter === tab.id
                  ? "border-indigo-500/60 bg-indigo-600/20 text-indigo-200"
                  : "border-zinc-800 bg-zinc-900/50 text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {tab.label} ({tab.count})
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="h-3.5 w-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por título, origem ou tag..."
            className="w-full border border-zinc-800 bg-zinc-950 pl-8 pr-3 py-1.5 text-xs text-zinc-100 placeholder-zinc-500"
          />
        </div>
      </div>

      {/* Grade de Imagens */}
      {filteredItems.length === 0 ? (
        <EmptyState
          icon={<Images className="h-5 w-5" />}
          title="Nenhuma imagem encontrada neste projeto"
          description="Adicione uma imagem acima, salve capas no Blog & CMS, ou crie cenas no Estúdio Gráfico para consultar e reaproveitar aqui."
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredItems.map((item) => {
            const isActiveBg = homeBackgroundUrl === item.imageUrl;
            return (
              <article
                key={item.id}
                className={`border bg-zinc-900/50 flex flex-col justify-between overflow-hidden ${
                  isActiveBg ? "border-amber-400" : "border-zinc-800"
                }`}
              >
                <div>
                  <div className="aspect-video w-full bg-black relative overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.imageUrl}
                      alt={item.label}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-2 left-2 flex flex-wrap gap-1">
                      <span className="bg-black/80 border border-zinc-700 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-200">
                        {item.sourceLabel}
                      </span>
                      {item.aspectRatio && (
                        <span className="bg-black/80 border border-zinc-700 px-1.5 py-0.5 text-[10px] text-zinc-300">
                          {item.aspectRatio}
                        </span>
                      )}
                    </div>
                    {isActiveBg && (
                      <span className="absolute top-2 right-2 bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-black">
                        BG HOME ATIVO
                      </span>
                    )}
                  </div>

                  <div className="p-3 space-y-1.5">
                    <p className="text-xs font-semibold text-zinc-100 line-clamp-2">
                      {item.label}
                    </p>
                    {item.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {item.tags.slice(0, 4).map((tag, idx) => (
                          <span
                            key={`${item.id}-tag-${idx}`}
                            className="bg-zinc-950 border border-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-400"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="p-3 pt-0 flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={isPending || isActiveBg}
                    onClick={() => handleSaveHomeBackground(item.imageUrl)}
                    className={`border px-2 py-1 text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer disabled:opacity-60 ${
                      isActiveBg
                        ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
                        : "border-amber-500/30 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20"
                    }`}
                    title="Definir esta imagem como background da página inicial"
                  >
                    <Monitor className="h-3 w-3" />
                    {isActiveBg ? "Em uso na Home" : "Usar na Home"}
                  </button>

                  {studioEnabled && (
                    <Link
                      href={`/graphic-studio?galleryId=${encodeURIComponent(item.id)}`}
                      className="border border-teal-500/40 bg-teal-500/10 px-2 py-1 text-[11px] font-medium text-teal-200 hover:bg-teal-500/20 inline-flex items-center gap-1"
                    >
                      <ImageIcon className="h-3 w-3" />
                      Estúdio
                    </Link>
                  )}

                  {(blogTargets.length > 0 || socialTargets.length > 0) && (
                    <button
                      type="button"
                      onClick={() => {
                        setReuseItem(item);
                        setReuseTargetType(blogTargets.length > 0 ? "blog" : "social");
                      }}
                      className="border border-indigo-500/40 bg-indigo-500/10 px-2 py-1 text-[11px] font-medium text-indigo-200 hover:bg-indigo-500/20 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Sparkles className="h-3 w-3" />
                      Reaproveitar
                    </button>
                  )}

                  {item.source !== "gallery" && (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleSaveItemToGallery(item)}
                      className="border border-zinc-700 px-2 py-1 text-[11px] text-zinc-300 hover:bg-zinc-800 inline-flex items-center gap-1 cursor-pointer"
                      title="Fixar na Galeria Salva do projeto"
                    >
                      <Plus className="h-3 w-3" />
                      Salvar
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard.writeText(item.imageUrl);
                      setCopiedId(item.id);
                      setTimeout(() => setCopiedId((curr) => (curr === item.id ? null : curr)), 1800);
                    }}
                    className="border border-zinc-700 px-2 py-1 text-[11px] text-zinc-300 hover:bg-zinc-800 inline-flex items-center gap-1 cursor-pointer"
                    title="Copiar URL/Base64 da imagem"
                  >
                    {copiedId === item.id ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-400" />
                        Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        Copiar
                      </>
                    )}
                  </button>

                  {item.source === "gallery" && item.sourceId && (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleRemoveGalleryItem(item.sourceId!)}
                      className="border border-transparent p-1 text-zinc-500 hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-400 cursor-pointer ml-auto"
                      title="Remover da Galeria"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal de Reaproveitamento Direto */}
      {reuseItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md border border-zinc-800 bg-zinc-950 p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-zinc-100">
                  Reaproveitar Imagem em {project.name}
                </h3>
                <p className="text-xs text-zinc-400 mt-1 line-clamp-1">
                  {reuseItem.label}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReuseItem(null)}
                className="text-zinc-400 hover:text-zinc-200 p-1 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={blogTargets.length === 0}
                onClick={() => setReuseTargetType("blog")}
                className={`border py-2 text-xs font-semibold cursor-pointer disabled:opacity-40 ${
                  reuseTargetType === "blog"
                    ? "border-indigo-500 bg-indigo-500/20 text-indigo-200"
                    : "border-zinc-800 bg-zinc-900 text-zinc-400"
                }`}
              >
                Capa do Blog ({blogTargets.length})
              </button>
              <button
                type="button"
                disabled={socialTargets.length === 0}
                onClick={() => setReuseTargetType("social")}
                className={`border py-2 text-xs font-semibold cursor-pointer disabled:opacity-40 ${
                  reuseTargetType === "social"
                    ? "border-indigo-500 bg-indigo-500/20 text-indigo-200"
                    : "border-zinc-800 bg-zinc-900 text-zinc-400"
                }`}
              >
                Cena Social ({socialTargets.length})
              </button>
            </div>

            {reuseTargetType === "blog" ? (
              <div className="space-y-1.5">
                <label className="block text-[11px] text-zinc-400">
                  Selecione a matéria do Blog &amp; CMS:
                </label>
                <select
                  value={selectedBlogId}
                  onChange={(e) => setSelectedBlogId(e.target.value)}
                  className="w-full border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100"
                >
                  {blogTargets.map((b) => (
                    <option key={b.id} value={b.id}>
                      [{b.status}] {b.title}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <label className="block text-[11px] text-zinc-400">
                    Selecione o Post / Video Kit:
                  </label>
                  <select
                    value={selectedSocialId}
                    onChange={(e) => {
                      setSelectedSocialId(e.target.value);
                      setSelectedSceneIdx(0);
                    }}
                    className="w-full border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100"
                  >
                    {socialTargets.map((s) => (
                      <option key={s.id} value={s.id}>
                        [{s.platform}] {s.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="block text-[11px] text-zinc-400">Cena de destino:</label>
                  <select
                    value={selectedSceneIdx}
                    onChange={(e) => setSelectedSceneIdx(Number(e.target.value))}
                    className="w-full border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100"
                  >
                    {Array.from({ length: availableSceneCount }, (_, idx) => (
                      <option key={idx} value={idx}>
                        Cena {idx + 1}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-800">
              <button
                type="button"
                onClick={() => setReuseItem(null)}
                className="border border-zinc-700 px-3 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={handleApplyReuse}
                className="bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50 cursor-pointer"
              >
                {isPending ? "Aplicando..." : "Aplicar Imagem"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
