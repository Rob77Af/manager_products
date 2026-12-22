"use client";

import { useRef, useState } from "react";
import { Image as ImageIcon, Upload, X } from "lucide-react";
import type { ProjectGalleryItem } from "@/lib/project-gallery";

interface ImageAssetPickerProps {
  label?: string;
  value: string;
  onChange: (nextUrl: string) => void;
  galleryItems: ProjectGalleryItem[];
  placeholder?: string;
  allowClearLabel?: string;
}

async function compressImageFileToDataUrl(file: File, maxWidth = 1600): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Falha ao ler arquivo de imagem."));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error("Arquivo não é uma imagem válida."));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas indisponível no navegador."));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        let dataUrl = canvas.toDataURL("image/webp", 0.84);
        if (!dataUrl.startsWith("data:image/webp") || dataUrl.length > 1_650_000) {
          dataUrl = canvas.toDataURL("image/jpeg", 0.82);
        }
        if (dataUrl.length > 1_750_000) {
          dataUrl = canvas.toDataURL("image/jpeg", 0.65);
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function ImageAssetPicker({
  label = "Imagem (URL, Upload ou Galeria)",
  value,
  onChange,
  galleryItems,
  placeholder = "https://... ou /f1_hero_banner.jpg",
  allowClearLabel = "Limpar",
}: ImageAssetPickerProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setUploading(true);
    try {
      const dataUrl = await compressImageFileToDataUrl(file);
      onChange(dataUrl);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Erro ao processar imagem.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="text-[10px] uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
          <ImageIcon className="h-3 w-3 text-amber-400" />
          {label}
        </label>
        <div className="flex items-center gap-1.5">
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1 border border-zinc-700 bg-zinc-900 px-2 py-1 text-[10px] text-zinc-200 hover:border-amber-400 hover:text-amber-300 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Upload className="h-3 w-3" />
            {uploading ? "Processando..." : "Upload"}
          </button>
          {value && (
            <button
              type="button"
              onClick={() => onChange("")}
              className="inline-flex items-center gap-1 border border-zinc-800 px-2 py-1 text-[10px] text-zinc-400 hover:border-red-500/50 hover:text-red-300 transition-colors cursor-pointer"
            >
              <X className="h-3 w-3" />
              {allowClearLabel}
            </button>
          )}
        </div>
      </div>

      <input
        type="text"
        value={value.startsWith("data:image/") ? "[Imagem enviada localmente]" : value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-amber-400"
      />

      {uploadError && <p className="text-[11px] text-red-400">{uploadError}</p>}

      {galleryItems.length > 0 && (
        <div className="flex gap-1.5 overflow-x-auto pb-1 pt-0.5">
          {galleryItems.slice(0, 12).map((item) => {
            const active = value === item.imageUrl;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChange(item.imageUrl)}
                className={`shrink-0 w-12 h-9 border overflow-hidden cursor-pointer transition-colors ${
                  active ? "border-amber-400 ring-1 ring-amber-400" : "border-zinc-800 hover:border-amber-400"
                }`}
                title={item.label}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.imageUrl}
                  alt={item.label}
                  className="w-full h-full object-cover"
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
