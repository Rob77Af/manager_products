"use client";

import { useRef, useState, useTransition } from "react";
import { ImagePlus, Pencil, Search, Upload, X } from "lucide-react";
import { updateSceneImageAction } from "@/app/actions/social";
import GraphicStyleWorkbench from "@/components/graphic-style-workbench";

interface Scene {
  startSec: number;
  endSec: number;
  narration: string;
  visualPrompt: string;
  onScreenText: string;
  imageDataUrl?: string;
}

async function compressDataUrlToJpeg(sourceDataUrl: string): Promise<string> {
  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("Falha ao carregar imagem exportada."));
    img.src = sourceDataUrl;
  });

  const targetW = 1080;
  const targetH = 1920;
  const canvas = document.createElement("canvas");
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas indisponível");

  const scale = Math.max(targetW / img.width, targetH / img.height);
  const drawW = img.width * scale;
  const drawH = img.height * scale;
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.drawImage(img, (targetW - drawW) / 2, (targetH - drawH) / 2, drawW, drawH);

  let quality = 0.84;
  let dataUrl = canvas.toDataURL("image/jpeg", quality);
  while (dataUrl.length > 850_000 && quality > 0.4) {
    quality -= 0.08;
    dataUrl = canvas.toDataURL("image/jpeg", quality);
  }
  return dataUrl;
}

function SceneRow({ postId, scene, index }: { postId: string; scene: Scene; index: number }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | undefined>(scene.imageDataUrl);
  const [editorImage, setEditorImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSelectFile(file: File) {
    setError(null);
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (typeof ev.target?.result === "string") {
        setEditorImage(ev.target.result);
      }
    };
    reader.onerror = () => setError("Não foi possível ler o arquivo selecionado.");
    reader.readAsDataURL(file);
  }

  async function handleSaveFromWorkbench(exportedDataUrl: string) {
    setError(null);
    try {
      const compressed = await compressDataUrlToJpeg(exportedDataUrl);
      startTransition(async () => {
        const res = await updateSceneImageAction(postId, index, compressed);
        if (!res.ok) {
          setError(res.error);
          return;
        }
        setPreview(compressed);
        setEditorImage(null);
      });
    } catch {
      setError("Não foi possível comprimir e salvar a imagem editada.");
    }
  }

  function handleRemove() {
    setError(null);
    startTransition(async () => {
      const res = await updateSceneImageAction(postId, index, "");
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setPreview(undefined);
    });
  }

  return (
    <>
      <div className="flex gap-3 text-[11px] text-zinc-300">
        <div className="relative shrink-0 w-[54px] h-[96px] rounded border border-zinc-700 bg-zinc-950 overflow-hidden">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt={`Cena ${index + 1}`} className="w-full h-full object-cover" />
          ) : (
            <button
              type="button"
              disabled={isPending}
              onClick={() => inputRef.current?.click()}
              className="w-full h-full flex items-center justify-center text-zinc-500 hover:text-indigo-300 cursor-pointer"
              title="Enviar e editar imagem da cena"
            >
              <ImagePlus className="h-4 w-4" />
            </button>
          )}
          {preview && (
            <button
              type="button"
              disabled={isPending}
              onClick={handleRemove}
              className="absolute top-0.5 right-0.5 rounded bg-black/70 p-0.5 text-zinc-200 hover:text-red-400 cursor-pointer"
              title="Remover imagem"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <span className="text-amber-300 font-semibold">
            Cena {index + 1} [{scene.startSec}s–{scene.endSec}s]
          </span>{" "}
          {scene.narration}
          <p className="text-[10px] text-zinc-500">Sugestão visual: {scene.visualPrompt}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <a
              href={`https://www.google.com/search?tbm=isch&tbs=${encodeURIComponent("isz:l,iar:t")}&q=${encodeURIComponent(
                `${scene.onScreenText || scene.narration.slice(0, 70)} Formula 1 F1`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded border border-teal-500/40 bg-teal-500/10 px-2.5 py-0.5 text-[10px] font-medium text-teal-300 hover:bg-teal-500/20 inline-flex items-center gap-1"
              title="Buscar imagens na internet com o contexto desta cena"
            >
              <Search className="h-2.5 w-2.5" />
              Buscar Imagem
            </a>
            <button
              type="button"
              disabled={isPending}
              onClick={() => inputRef.current?.click()}
              className="rounded border border-zinc-700 px-2 py-0.5 text-[10px] text-zinc-200 hover:bg-zinc-800 inline-flex items-center gap-1 cursor-pointer"
            >
              <Upload className="h-2.5 w-2.5" />
              {isPending ? "Salvando..." : preview ? "Trocar arquivo" : "Abrir arquivo"}
            </button>
            {preview && (
              <button
                type="button"
                disabled={isPending}
                onClick={() => setEditorImage(preview)}
                className="rounded border border-indigo-500/40 bg-indigo-500/10 px-2 py-0.5 text-[10px] text-indigo-300 hover:bg-indigo-500/20 inline-flex items-center gap-1 cursor-pointer"
              >
                <Pencil className="h-2.5 w-2.5" />
                Editar no Estúdio
              </button>
            )}
            {error && <span className="text-[10px] text-red-400">{error}</span>}
          </div>
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleSelectFile(file);
              e.target.value = "";
            }}
          />
        </div>
      </div>

      {editorImage && (
        <div className="fixed inset-0 z-50 bg-black/90 flex flex-col">
          <div className="shrink-0 flex items-center justify-between px-4 py-2 bg-zinc-950 border-b border-zinc-800">
            <span className="text-xs font-semibold text-zinc-200">
              Editando Cena {index + 1} · Aplique o estilo e clique em{" "}
              <strong className="text-teal-300">Salvar na Cena</strong>
            </span>
            <button
              type="button"
              onClick={() => setEditorImage(null)}
              className="rounded-lg border border-zinc-700 px-3 py-1 text-xs text-zinc-300 hover:bg-zinc-800 inline-flex items-center gap-1 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              Fechar
            </button>
          </div>
          <div className="flex-1 min-h-0 overflow-hidden">
            <GraphicStyleWorkbench
              initialImage={editorImage}
              skipDownload
              exportButtonLabel={isPending ? "Salvando..." : "Salvar na Cena"}
              onExportImage={(dataUrl) => {
                void handleSaveFromWorkbench(dataUrl);
              }}
              className="!min-h-0 !h-full"
            />
          </div>
        </div>
      )}
    </>
  );
}

export function SceneImageEditor({ postId, scenes }: { postId: string; scenes: Scene[] }) {
  const withImage = scenes.filter((s) => Boolean(s.imageDataUrl)).length;
  return (
    <details className="mt-2">
      <summary className="text-[11px] text-indigo-300 cursor-pointer">
        Storyboard e imagens ({withImage}/{scenes.length} cenas com imagem)
      </summary>
      <p className="mt-2 text-[10px] text-zinc-500">
        Ao selecionar uma foto, ela abre no Estúdio Gráfico para você aplicar estilo e enquadramento 9:16 antes de salvar na cena.
      </p>
      <div className="mt-2 space-y-3 pl-2 border-l border-zinc-800">
        {scenes.map((scene, idx) => (
          <SceneRow key={idx} postId={postId} scene={scene} index={idx} />
        ))}
      </div>
    </details>
  );
}
