"use client";

import { useRef, useState, useTransition } from "react";
import { ImagePlus, X } from "lucide-react";
import { updateSceneImageAction } from "@/app/actions/social";

interface Scene {
  startSec: number;
  endSec: number;
  narration: string;
  visualPrompt: string;
  onScreenText: string;
  imageDataUrl?: string;
}

async function compressToVertical(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const targetW = 1080;
  const targetH = 1920;
  const canvas = document.createElement("canvas");
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas indisponível");

  // Cover crop centralizado para 9:16
  const scale = Math.max(targetW / bitmap.width, targetH / bitmap.height);
  const drawW = bitmap.width * scale;
  const drawH = bitmap.height * scale;
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.drawImage(bitmap, (targetW - drawW) / 2, (targetH - drawH) / 2, drawW, drawH);

  let quality = 0.82;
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
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  async function handleFile(file: File) {
    setError(null);
    try {
      const dataUrl = await compressToVertical(file);
      startTransition(async () => {
        const res = await updateSceneImageAction(postId, index, dataUrl);
        if (!res.ok) {
          setError(res.error);
          return;
        }
        setPreview(dataUrl);
      });
    } catch {
      setError("Não foi possível processar a imagem.");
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
            title="Enviar imagem da cena"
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
        <div className="mt-1 flex items-center gap-2">
          <button
            type="button"
            disabled={isPending}
            onClick={() => inputRef.current?.click()}
            className="rounded border border-zinc-700 px-2 py-0.5 text-[10px] text-zinc-200 hover:bg-zinc-800 cursor-pointer"
          >
            {isPending ? "Enviando..." : preview ? "Trocar imagem" : "Enviar imagem"}
          </button>
          {error && <span className="text-[10px] text-red-400">{error}</span>}
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleFile(file);
            e.target.value = "";
          }}
        />
      </div>
    </div>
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
        As imagens são ajustadas automaticamente para 1080x1920 (9:16). Cenas sem imagem usam IA (se houver cota) ou o fundo padrão TS1.
      </p>
      <div className="mt-2 space-y-3 pl-2 border-l border-zinc-800">
        {scenes.map((scene, idx) => (
          <SceneRow key={idx} postId={postId} scene={scene} index={idx} />
        ))}
      </div>
    </details>
  );
}
