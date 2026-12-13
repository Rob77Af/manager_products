"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2, Image as ImageIcon, Target, X } from "lucide-react";
import GraphicStyleWorkbench from "@/components/studio/graphic-style-workbench";
import { StudioImageQueue, type PendingImageNeed } from "@/components/studio/studio-image-queue";
import { QuickAiLinks } from "@/components/studio/quick-ai-links";
import { WikimediaSearchPanel } from "@/components/studio/wikimedia-search-panel";
import { compressDataUrlForAspect } from "@/lib/media/image-utils";
import { updateBlogCoverImageAction } from "@/app/actions/blog";
import { updateSceneImageAction } from "@/app/actions/social";

export function GraphicStudioWorkspace({
  projectName,
  initialItems,
  initialFocusId,
}: {
  projectName?: string;
  initialItems: PendingImageNeed[];
  initialFocusId?: string;
}) {
  const [items, setItems] = useState<PendingImageNeed[]>(initialItems);
  const [selectedItem, setSelectedItem] = useState<PendingImageNeed | null>(() => {
    if (initialFocusId) {
      const focused = initialItems.find((it) => it.id === initialFocusId);
      if (focused) return focused;
    }
    return initialItems[0] ?? null;
  });
  const [stageImage, setStageImage] = useState<string | undefined>(undefined);
  const [notice, setNotice] = useState<{
    text: string;
    destinationHref?: string;
    destinationLabel?: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  async function handleExportFromWorkbench(exportedDataUrl: string) {
    if (!selectedItem) return;
    setError(null);
    setNotice(null);

    try {
      const compressed = await compressDataUrlForAspect(
        exportedDataUrl,
        selectedItem.aspectRatio
      );

      startTransition(async () => {
        const res =
          selectedItem.targetType === "blog"
            ? await updateBlogCoverImageAction(selectedItem.targetPostId, compressed)
            : await updateSceneImageAction(
                selectedItem.targetPostId,
                selectedItem.sceneIndex ?? 0,
                compressed
              );

        if (!res.ok) {
          setError(res.error);
          return;
        }

        const savedLabel = selectedItem.label;
        const targetType = selectedItem.targetType;
        const remaining = items.filter((it) => it.id !== selectedItem.id);
        setItems(remaining);
        setSelectedItem(remaining[0] ?? null);
        setNotice({
          text: `Imagem salva diretamente em ${
            targetType === "blog" ? "Blog & CMS" : "Social Hub"
          } (${savedLabel})!`,
          destinationHref: targetType === "blog" ? "/blog" : "/social",
          destinationLabel: targetType === "blog" ? "Ver no Blog" : "Ver no Social Hub",
        });
      });
    } catch {
      setError("Não foi possível processar e salvar a imagem no destino.");
    }
  }

  return (
    <div className="space-y-3">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/80 pb-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center border border-teal-500/30 bg-teal-500/10 text-teal-400">
            <ImageIcon className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg font-bold tracking-tight text-zinc-100 truncate">
              Estúdio Gráfico{projectName ? ` · ${projectName}` : ""}
            </h1>
            <p className="text-xs text-zinc-400 truncate">
              Passo 2 do fluxo: trate imagens, aplique identidade visual e salve direto na capa do Blog ou na cena do Vídeo.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            href="/blog"
            className="inline-flex items-center gap-1 border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800"
          >
            <ArrowLeft className="h-3 w-3" />
            Blog &amp; CMS
          </Link>
          <Link
            href="/social"
            className="inline-flex items-center gap-1 border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800"
          >
            Social Hub
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </header>

      <StudioImageQueue
        items={items}
        selectedId={selectedItem?.id ?? null}
        onSelect={(item) => {
          setSelectedItem(item);
          setError(null);
        }}
      />

      {selectedItem && (
        <div className="border border-teal-500/40 bg-teal-950/20 px-3.5 py-2.5 space-y-2 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Target className="h-4 w-4 text-teal-400 shrink-0" />
              <span className="text-zinc-300 truncate">
                Destino ativo:{" "}
                <strong className="text-teal-200">
                  {selectedItem.targetType === "blog" ? "Capa do Blog" : "Cena Social"} ·{" "}
                  {selectedItem.label}
                </strong>{" "}
                <span className="text-zinc-400">({selectedItem.aspectRatio})</span>
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSelectedItem(null)}
              className="border border-zinc-700 px-2 py-0.5 text-[11px] text-zinc-300 hover:bg-zinc-800 inline-flex items-center gap-1 cursor-pointer"
              title="Voltar ao modo livre (baixar PNG)"
            >
              <X className="h-3 w-3" />
              Modo Livre
            </button>
          </div>

          <QuickAiLinks
            prompt={selectedItem.prompt}
            searchQuery={selectedItem.searchQuery}
            aspectRatio={selectedItem.aspectRatio}
          />
        </div>
      )}

      <WikimediaSearchPanel
        defaultQuery={selectedItem?.searchQuery || "Formula 1 car"}
        aspectRatio={selectedItem?.aspectRatio || "16:9"}
        onSelectImageDataUrl={(dataUrl, label) => {
          setStageImage(dataUrl);
          setNotice({
            text: `Foto "${label}" carregada no palco! Aplique o estilo e salve.`,
          });
        }}
      />

      {notice && (
        <div className="border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs text-emerald-300 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{notice.text}</span>
          </div>
          {notice.destinationHref && notice.destinationLabel && (
            <Link
              href={notice.destinationHref}
              className="inline-flex items-center gap-1 border border-emerald-500/40 bg-emerald-600/20 px-2.5 py-1 text-xs font-semibold text-emerald-200 hover:bg-emerald-600/30"
            >
              {notice.destinationLabel}
              <ArrowRight className="h-3 w-3" />
            </Link>
          )}
        </div>
      )}
      {error && <p className="text-xs text-red-400">{error}</p>}

      <GraphicStyleWorkbench
        initialImage={stageImage}
        defaultAspectRatio={selectedItem?.aspectRatio}
        skipDownload={Boolean(selectedItem)}
        exportButtonLabel={
          selectedItem
            ? isPending
              ? "Salvando..."
              : selectedItem.targetType === "blog"
                ? "Salvar no Blog"
                : "Salvar na Cena"
            : undefined
        }
        onExportImage={
          selectedItem
            ? (dataUrl) => {
                void handleExportFromWorkbench(dataUrl);
              }
            : undefined
        }
        className="!min-h-[78vh] lg:!h-[calc(100vh-170px)] border border-zinc-800 overflow-hidden"
      />
    </div>
  );
}
