"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Target, X } from "lucide-react";
import GraphicStyleWorkbench, {
  type OutputAspectRatio,
} from "@/components/graphic-style-workbench";
import { StudioImageQueue, type PendingImageNeed } from "@/components/studio-image-queue";
import { updateBlogCoverImageAction } from "@/app/actions/blog";
import { updateSceneImageAction } from "@/app/actions/social";

function getDimensionsForAspect(aspect: OutputAspectRatio): { w: number; h: number } {
  switch (aspect) {
    case "16:9":
      return { w: 1280, h: 720 };
    case "9:16":
      return { w: 1080, h: 1920 };
    case "4:5":
      return { w: 1080, h: 1350 };
    case "1:1":
      return { w: 1080, h: 1080 };
    default:
      return { w: 1280, h: 720 };
  }
}

async function compressExportForTarget(
  sourceDataUrl: string,
  aspect: OutputAspectRatio
): Promise<string> {
  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("Falha ao carregar imagem exportada."));
    img.src = sourceDataUrl;
  });

  const { w, h } = getDimensionsForAspect(aspect);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas indisponível");

  const scale = Math.max(w / img.width, h / img.height);
  const drawW = img.width * scale;
  const drawH = img.height * scale;
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, (w - drawW) / 2, (h - drawH) / 2, drawW, drawH);

  let quality = 0.84;
  let dataUrl = canvas.toDataURL("image/jpeg", quality);
  while (dataUrl.length > 850_000 && quality > 0.4) {
    quality -= 0.08;
    dataUrl = canvas.toDataURL("image/jpeg", quality);
  }
  return dataUrl;
}

export function GraphicStudioWorkspace({
  initialItems,
}: {
  initialItems: PendingImageNeed[];
}) {
  const [items, setItems] = useState<PendingImageNeed[]>(initialItems);
  const [selectedItem, setSelectedItem] = useState<PendingImageNeed | null>(
    initialItems[0] ?? null
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  async function handleExportFromWorkbench(exportedDataUrl: string) {
    if (!selectedItem) return;
    setError(null);
    setNotice(null);

    try {
      const compressed = await compressExportForTarget(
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
        <div className="rounded-xl border border-teal-500/40 bg-teal-950/20 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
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
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[11px] text-zinc-400 hidden sm:inline">
              Cole a imagem (Ctrl+V) ou clique em Foto → edite → clique em{" "}
              <strong className="text-white">
                {selectedItem.targetType === "blog" ? "Salvar no Blog" : "Salvar na Cena"}
              </strong>
            </span>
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
        </div>
      )}

      {notice && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}
      {error && <p className="text-xs text-red-400">{error}</p>}

      <GraphicStyleWorkbench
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
