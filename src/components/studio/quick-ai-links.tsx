"use client";

import { useState } from "react";
import {
  Check,
  ExternalLink,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import type { OutputAspectRatio } from "@/components/studio/graphic-style-workbench";
import { PromptCustomizerPanel } from "@/components/studio/prompt-customizer-panel";
import { buildGoogleImageSearchUrl } from "@/lib/media/image-utils";
import {
  buildBingImageCreateUrl,
  composeCustomPrompt,
  createInitialPromptState,
  randomizePromptState,
  type PromptSubjectMode,
} from "@/lib/media/prompt-customizer";

interface QuickAiLinksProps {
  prompt: string;
  searchQuery: string;
  aspectRatio: OutputAspectRatio;
  defaultOpenCustomizer?: boolean;
  defaultSubjectMode?: PromptSubjectMode;
}

const FREE_GENERATORS = [
  { id: "google-ai", label: "Google Modo IA", url: "https://www.google.com/search?udm=50" },
  { id: "bing", label: "Bing IA", url: "https://www.bing.com/images/create" },
  { id: "imagefx", label: "ImageFX", url: "https://labs.google/fx/tools/image-fx" },
  { id: "grok", label: "Grok", url: "https://x.com/i/grok" },
  { id: "leonardo", label: "Leonardo", url: "https://app.leonardo.ai/image-generation" },
] as const;

export function QuickAiLinks({
  prompt,
  searchQuery,
  aspectRatio,
  defaultOpenCustomizer = false,
  defaultSubjectMode,
}: QuickAiLinksProps) {
  const [copiedTool, setCopiedTool] = useState<string | null>(null);
  const [customizerOpen, setCustomizerOpen] = useState(defaultOpenCustomizer);
  const [customPrompt, setCustomPrompt] = useState<string>(() =>
    defaultOpenCustomizer
      ? composeCustomPrompt(
          createInitialPromptState(
            aspectRatio,
            defaultSubjectMode ?? (prompt.trim() ? "item_context" : "f1_car_box")
          ),
          prompt
        )
      : prompt
  );
  const [quickShuffleState, setQuickShuffleState] = useState(() =>
    createInitialPromptState(
      aspectRatio,
      defaultSubjectMode ?? (prompt.trim() ? "item_context" : "f1_car_box")
    )
  );

  const activePrompt = (customPrompt || prompt).trim();

  function openGeneratorWithPrompt(
    id: string,
    url: string,
    promptToUse: string
  ) {
    if (promptToUse) {
      void navigator.clipboard.writeText(promptToUse);
      setCopiedTool(id);
      setTimeout(
        () => setCopiedTool((curr) => (curr === id ? null : curr)),
        2000
      );
    }

    const targetUrl =
      id === "google-ai" && promptToUse
        ? `https://www.google.com/search?udm=50&q=${encodeURIComponent(
            `Generate a ${aspectRatio} image in English: ${promptToUse}`
          )}`
        : id === "bing" && promptToUse
          ? buildBingImageCreateUrl(promptToUse, aspectRatio)
          : url;

    window.open(targetUrl, "_blank", "noopener,noreferrer");
  }

  function handleQuickShuffle() {
    const next = randomizePromptState(quickShuffleState);
    setQuickShuffleState(next);
    const composed = composeCustomPrompt(next, prompt);
    setCustomPrompt(composed);
    void navigator.clipboard.writeText(composed);
    setCopiedTool("shuffle");
    setTimeout(
      () => setCopiedTool((curr) => (curr === "shuffle" ? null : curr)),
      1800
    );
  }

  const googleUrl = buildGoogleImageSearchUrl(searchQuery, aspectRatio);

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[10px] text-zinc-500 inline-flex items-center gap-1 mr-1">
          <Sparkles className="h-3 w-3 text-amber-400" />
          Gerar grátis (copia prompt):
        </span>

        {FREE_GENERATORS.map((gen) => (
          <button
            key={gen.id}
            type="button"
            onClick={() =>
              openGeneratorWithPrompt(gen.id, gen.url, activePrompt)
            }
            className="rounded border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-[10px] font-medium text-zinc-200 hover:border-teal-500/50 hover:text-teal-300 inline-flex items-center gap-1 cursor-pointer"
            title={`Copia o prompt ativo e abre ${gen.label}`}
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

        <button
          type="button"
          onClick={handleQuickShuffle}
          className="rounded border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-200 hover:bg-amber-500/20 inline-flex items-center gap-1 cursor-pointer"
          title="Gera outra combinação de cenário, câmera e luz e copia"
        >
          {copiedTool === "shuffle" ? (
            <>
              <Check className="h-2.5 w-2.5 text-emerald-400" />
              Variado!
            </>
          ) : (
            <>
              <Shuffle className="h-2.5 w-2.5" />
              Variar Cena
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => setCustomizerOpen((v) => !v)}
          className={`rounded border px-2 py-0.5 text-[10px] font-medium inline-flex items-center gap-1 cursor-pointer ${
            customizerOpen
              ? "border-indigo-500/60 bg-indigo-500/20 text-indigo-200"
              : "border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-indigo-500/50"
          }`}
          title="Abrir construtor modular de prompt para Bing IA"
        >
          <SlidersHorizontal className="h-2.5 w-2.5" />
          Personalizar Prompt
        </button>
      </div>

      {customizerOpen && (
        <PromptCustomizerPanel
          basePrompt={prompt}
          aspectRatio={aspectRatio}
          defaultMode={defaultSubjectMode}
          onPromptChange={(next) => setCustomPrompt(next)}
          onOpenBing={(finalPrompt) =>
            openGeneratorWithPrompt(
              "bing",
              "https://www.bing.com/images/create",
              finalPrompt
            )
          }
        />
      )}
    </div>
  );
}
