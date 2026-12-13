"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Target, X } from "lucide-react";
import GraphicStyleWorkbench from "@/components/graphic-style-workbench";
import { StudioImageQueue, type PendingImageNeed } from "@/components/studio-image-queue";
import { QuickAiLinks } from "@/components/studio/quick-ai-links";
import { WikimediaSearchPanel } from "@/components/studio/wikimedia-search-panel";
import { compressDataUrlForAspect } from "@/lib/media/image-utils";
import { updateBlogCoverImageAction } from "@/app/actions/blog";
import { updateSceneImageAction } from "@/app/actions/social";

export function GraphicStudioWorkspace({
  initialItems,
}: {
  initialItems: PendingImageNeed[];
}) {
  const [items, setItems] = useState<PendingImageNeed[]>(initialItems);
  const [selectedItem, setSelectedItem] = useState<PendingImageNeed | null>(
    initialItems[0] ?? null
  );
  const [stageImage, setStageImage] = useState<string | undefined>(undefined);
  const [notice, setNotice] = useState<string | null>(null);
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
        const remaining = items.filter((it) => it.id !== selectedItem.id);
        setItems(remaining);
        setSelectedItem(remaining[0] ?? null);
        setNotice(
          `Imagem salva diretamente em ${
            selectedItem.targetType === "blog" ? "Blog & CMS" : "Social Hub"
          } (${savedLabel})!`
        );
      });
    } catch {
      setError("Não foi possível processar e salvar a imagem no destino.");
    }
  }

  return (
    <div className="space-y-3">
      <StudioImageQueue
        items={items}
        selectedId={selectedItem?.id ?? null}
        onSelect={(item) => {
          setSelectedItem(item);
          setError(null);
        }}
      />

      {selectedItem && (
        <div className="rounded-xl border border-teal-500/40 bg-teal-950/20 px-3.5 py-2.5 space-y-2 text-xs">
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
              className="rounded border border-zinc-700 px-2 py-0.5 text-[11px] text-zinc-300 hover:bg-zinc-800 inline-flex items-center gap-1 cursor-pointer"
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
          setNotice(`Foto "${label}" carregada no palco! Aplique o estilo e salve.`);
        }}
      />

      {notice && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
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
        className="!min-h-[78vh] lg:!h-[calc(100vh-170px)] rounded-xl border border-zinc-800 overflow-hidden"
      />
    </div>
  );
}
