"use client";

import { useState } from "react";
import { Check, Copy, ExternalLink, Image as ImageIcon, Layers, Target } from "lucide-react";
import type { OutputAspectRatio } from "@/components/graphic-style-workbench";

export interface PendingImageNeed {
  id: string;
  source: "blog" | "social";
  targetType: "blog" | "social_scene";
  targetPostId: string;
  sceneIndex?: number;
  platformLabel: string;
  aspectRatio: OutputAspectRatio;
  label: string;
  prompt: string;
  searchQuery: string;
}

export function buildGoogleImageSearchUrl(query: string, aspectRatio: OutputAspectRatio): string {
  const orientationParam =
    aspectRatio === "16:9"
      ? "isz:l,iar:w"
      : aspectRatio === "9:16" || aspectRatio === "4:5"
        ? "isz:l,iar:t"
        : aspectRatio === "1:1"
          ? "isz:l,iar:s"
          : "isz:l";

  return `https://www.google.com/search?tbm=isch&tbs=${encodeURIComponent(
    orientationParam
  )}&q=${encodeURIComponent(query)}`;
}

export function StudioImageQueue({
  items,
  selectedId,
  onSelect,
}: {
  items: PendingImageNeed[];
  selectedId: string | null;
  onSelect: (item: PendingImageNeed) => void;
}) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(items.length > 0);

  if (items.length === 0) return null;

  function handleCopy(item: PendingImageNeed) {
    void navigator.clipboard.writeText(item.prompt);
    setCopiedId(item.id);
    onSelect(item);
    setTimeout(() => setCopiedId((curr) => (curr === item.id ? null : curr)), 1800);
  }

  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-3 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-2 text-xs font-semibold text-zinc-100 cursor-pointer"
        >
          <Layers className="h-4 w-4 text-teal-400" />
          <span>Fila de Imagens Pendentes — Blog &amp; Social ({items.length})</span>
          <span className="text-[10px] font-normal text-zinc-400">
            {expanded ? "(ocultar)" : "(expandir)"}
          </span>
        </button>
        <span className="text-[11px] text-zinc-400">
          Selecione um item, busque no Google já no formato certo, cole com Ctrl+V no Estúdio e salve direto no destino
        </span>
      </div>

      {expanded && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2 max-h-60 overflow-y-auto pr-1">
          {items.map((item) => {
            const googleUrl = buildGoogleImageSearchUrl(item.searchQuery, item.aspectRatio);
            const isSelected = selectedId === item.id;
            return (
              <div
                key={item.id}
                className={`rounded-lg border p-2.5 flex flex-col justify-between gap-2 transition-colors ${
                  isSelected
                    ? "border-teal-500 bg-teal-950/20"
                    : "border-zinc-800 bg-zinc-950 hover:border-zinc-700"
                }`}
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <ImageIcon className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
                    <span
                      className={`rounded px-1.5 py-0.5 text-[9px] uppercase font-semibold shrink-0 ${
                        item.source === "blog"
                          ? "bg-emerald-500/15 text-emerald-300"
                          : "bg-amber-500/15 text-amber-300"
                      }`}
                    >
                      {item.platformLabel} · {item.aspectRatio}
                    </span>
                    <p className="text-xs font-medium text-zinc-100 truncate">{item.label}</p>
                  </div>
                  <p className="text-[10px] text-zinc-400 line-clamp-2">{item.prompt}</p>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onSelect(item)}
                    className={`rounded border px-2 py-1 text-[10px] font-medium inline-flex items-center gap-1 cursor-pointer ${
                      isSelected
                        ? "border-teal-500 bg-teal-500/20 text-teal-200"
                        : "border-indigo-500/40 bg-indigo-500/10 text-indigo-300 hover:bg-indigo-500/20"
                    }`}
                    title="Definir como destino para salvar direto do Estúdio"
                  >
                    <Target className="h-3 w-3" />
                    {isSelected ? "Ativo" : "Selecionar"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopy(item)}
                    className="rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-[10px] font-medium text-zinc-200 hover:bg-zinc-800 inline-flex items-center gap-1 cursor-pointer"
                  >
                    {copiedId === item.id ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-400" />
                        Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        Prompt
                      </>
                    )}
                  </button>
                  <a
                    href={googleUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => onSelect(item)}
                    className="flex-1 rounded border border-teal-500/40 bg-teal-500/10 px-2 py-1 text-[10px] font-medium text-teal-300 hover:bg-teal-500/20 inline-flex items-center justify-center gap-1"
                    title={`Buscar imagens no Google já filtradas para ${item.aspectRatio}`}
                  >
                    <ExternalLink className="h-3 w-3" />
                    Buscar ({item.aspectRatio})
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
