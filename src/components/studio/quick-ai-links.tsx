"use client";

import { useState } from "react";
import { Check, ExternalLink, Sparkles } from "lucide-react";
import type { OutputAspectRatio } from "@/components/studio/graphic-style-workbench";
import { buildGoogleImageSearchUrl } from "@/lib/media/image-utils";

interface QuickAiLinksProps {
  prompt: string;
  searchQuery: string;
  aspectRatio: OutputAspectRatio;
}

const FREE_GENERATORS = [
  { id: "google-ai", label: "Google Modo IA", url: "https://www.google.com/search?udm=50" },
  { id: "bing", label: "Bing IA", url: "https://www.bing.com/images/create" },
  { id: "imagefx", label: "ImageFX", url: "https://labs.google/fx/tools/image-fx" },
  { id: "grok", label: "Grok", url: "https://x.com/i/grok" },
  { id: "leonardo", label: "Leonardo", url: "https://app.leonardo.ai/image-generation" },
] as const;

export function QuickAiLinks({ prompt, searchQuery, aspectRatio }: QuickAiLinksProps) {
  const [copiedTool, setCopiedTool] = useState<string | null>(null);

  function handleOpenGenerator(id: string, url: string) {
    if (prompt) {
      void navigator.clipboard.writeText(prompt);
      setCopiedTool(id);
      setTimeout(() => setCopiedTool((curr) => (curr === id ? null : curr)), 2000);
    }
    const targetUrl =
      id === "google-ai" && prompt
        ? `https://www.google.com/search?udm=50&q=${encodeURIComponent(`Gere uma imagem ${aspectRatio}: ${prompt}`)}`
        : id === "bing" && prompt
          ? `https://www.bing.com/images/create?q=${encodeURIComponent(`${prompt}, aspect ratio ${aspectRatio}`)}`
          : url;
    window.open(targetUrl, "_blank", "noopener,noreferrer");
  }

  const googleUrl = buildGoogleImageSearchUrl(searchQuery, aspectRatio);

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="text-[10px] text-zinc-500 inline-flex items-center gap-1 mr-1">
        <Sparkles className="h-3 w-3 text-amber-400" />
        Gerar grátis (copia prompt):
      </span>
      {FREE_GENERATORS.map((gen) => (
        <button
          key={gen.id}
          type="button"
          onClick={() => handleOpenGenerator(gen.id, gen.url)}
          className="rounded border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-[10px] font-medium text-zinc-200 hover:border-teal-500/50 hover:text-teal-300 inline-flex items-center gap-1 cursor-pointer"
          title={`Copia o prompt e abre ${gen.label}`}
        >
          {copiedTool === gen.id ? (
            <>
              <Check className="h-2.5 w-2.5 text-emerald-400" />
              Copiado!
            </>
          ) : (
            <>
              {gen.label}
              <ExternalLink className="h-2.5 w-2.5" />
            </>
          )}
        </button>
      ))}
      <a
        href={googleUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="rounded border border-teal-500/40 bg-teal-500/10 px-2 py-0.5 text-[10px] font-medium text-teal-300 hover:bg-teal-500/20 inline-flex items-center gap-1"
      >
        Google ({aspectRatio})
        <ExternalLink className="h-2.5 w-2.5" />
      </a>
    </div>
  );
}
