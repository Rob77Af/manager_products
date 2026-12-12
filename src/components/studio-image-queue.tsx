"use client";

import { useState } from "react";
import { Check, Copy, ExternalLink, Image as ImageIcon, Layers } from "lucide-react";

export interface PendingImageNeed {
  id: string;
  source: "blog" | "social";
  label: string;
  prompt: string;
  searchQuery: string;
}

export function StudioImageQueue({ items }: { items: PendingImageNeed[] }) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(items.length > 0);

  if (items.length === 0) return null;

  function handleCopy(item: PendingImageNeed) {
    void navigator.clipboard.writeText(item.prompt);
    setCopiedId(item.id);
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
          Copie o prompt para gerar com IA ou busque uma foto na web e cole aqui com Ctrl+V
        </span>
      </div>

      {expanded && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2 max-h-56 overflow-y-auto pr-1">
          {items.map((item) => {
            const googleUrl = `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(item.searchQuery)}`;
            return (
              <div
                key={item.id}
                className="rounded-lg border border-zinc-800 bg-zinc-950 p-2.5 flex flex-col justify-between gap-2"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <ImageIcon className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
                    <span
                      className={`rounded px-1.5 py-0.5 text-[9px] uppercase font-semibold ${
                        item.source === "blog"
                          ? "bg-emerald-500/15 text-emerald-300"
                          : "bg-amber-500/15 text-amber-300"
                      }`}
                    >
                      {item.source === "blog" ? "Blog" : "Social"}
                    </span>
                    <p className="text-xs font-medium text-zinc-100 truncate">{item.label}</p>
                  </div>
                  <p className="text-[10px] text-zinc-400 line-clamp-2">{item.prompt}</p>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleCopy(item)}
                    className="flex-1 rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-[10px] font-medium text-zinc-200 hover:bg-zinc-800 inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    {copiedId === item.id ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-400" />
                        Copiado!
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        Copiar Prompt
                      </>
                    )}
                  </button>
                  <a
                    href={googleUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 rounded border border-teal-500/40 bg-teal-500/10 px-2 py-1 text-[10px] font-medium text-teal-300 hover:bg-teal-500/20 inline-flex items-center justify-center gap-1"
                  >
                    <ExternalLink className="h-3 w-3" />
                    Buscar na Web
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
