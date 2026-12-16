"use client";

import { useState } from "react";
import {
  Check,
  Copy,
  ExternalLink,
  Palette,
  RotateCcw,
  ShieldCheck,
  Shuffle,
  SlidersHorizontal,
} from "lucide-react";
import type { OutputAspectRatio } from "@/components/studio/graphic-style-workbench";
import {
  BING_PROMPT_SOFT_LIMIT,
  NOIR_ATMOSPHERE_PRESETS,
  PRIMARY_COLOR_PRESETS,
  PROMPT_CAMERAS,
  PROMPT_LIGHTINGS,
  PROMPT_SCENARIOS,
  SECONDARY_COLOR_PRESETS,
  composeCustomPrompt,
  createInitialPromptState,
  getFixedStylePrompt,
  randomizePromptState,
  type PromptCustomizerState,
  type PromptLanguage,
  type PromptSubjectMode,
} from "@/lib/media/prompt-customizer";

interface PromptCustomizerPanelProps {
  basePrompt: string;
  aspectRatio: OutputAspectRatio;
  defaultMode?: PromptSubjectMode;
  onPromptChange: (finalPrompt: string) => void;
  onOpenBing?: (finalPrompt: string) => void;
}

export function PromptCustomizerPanel({
  basePrompt,
  aspectRatio,
  defaultMode,
  onPromptChange,
  onOpenBing,
}: PromptCustomizerPanelProps) {
  const hasBaseContext = Boolean(basePrompt.trim());
  const resolvedDefaultMode: PromptSubjectMode =
    defaultMode ?? (hasBaseContext ? "item_context" : "noir_recolor");

  const [builderState, setBuilderState] = useState<PromptCustomizerState>(() =>
    createInitialPromptState(aspectRatio, resolvedDefaultMode)
  );
  const [manualText, setManualText] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const composedPrompt = composeCustomPrompt(builderState, basePrompt);
  const finalPrompt = manualText ?? composedPrompt;
  const charCount = finalPrompt.length;
  const overLimit = charCount > BING_PROMPT_SOFT_LIMIT;

  function applyStateUpdate(
    updater: (prev: PromptCustomizerState) => PromptCustomizerState
  ) {
    setBuilderState((prev) => {
      const next = updater(prev);
      const nextComposed = composeCustomPrompt(next, basePrompt);
      setManualText(null);
      onPromptChange(nextComposed);
      return next;
    });
  }

  function handleRandomize() {
    applyStateUpdate((prev) => randomizePromptState(prev));
  }

  function handleManualTextChange(value: string) {
    setManualText(value);
    onPromptChange(value);
  }

  function handleResyncFromBlocks() {
    setManualText(null);
    onPromptChange(composedPrompt);
  }

  function handleCopy() {
    if (!finalPrompt.trim()) return;
    void navigator.clipboard.writeText(finalPrompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  const subjectModes: Array<{
    id: PromptSubjectMode;
    label: string;
    disabled?: boolean;
  }> = [
    {
      id: "item_context",
      label: "Contexto do Item",
      disabled: !hasBaseContext,
    },
    { id: "noir_recolor", label: "Noir Recolorável (2 Canais)" },
    { id: "noir_atmosphere", label: "Atmosfera Sem Marcas" },
    { id: "f1_car_box", label: "Carro F1 no Box" },
    { id: "custom", label: "Sujeito Livre" },
  ];

  const isRecolorMode = builderState.subjectMode === "noir_recolor";

  return (
    <div className="mt-2 border border-zinc-800 bg-zinc-950/90 p-3 space-y-3 text-xs">
      {/* Cabeçalho + Sem Marcas + Idioma + Sortear */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/80 pb-2">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-3.5 w-3.5 text-amber-400" />
          <span className="font-semibold text-zinc-100">
            Construtor de Prompt · Bing IA ({aspectRatio})
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label
            className="inline-flex items-center gap-1.5 border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 text-[10px] font-medium text-emerald-200 cursor-pointer"
            title="Remove nomes de equipes, pilotos e patrocinadores para evitar bloqueios ou logos distorcidos no Bing IA"
          >
            <input
              type="checkbox"
              checked={builderState.brandFree}
              onChange={(e) =>
                applyStateUpdate((prev) => ({
                  ...prev,
                  brandFree: e.target.checked,
                }))
              }
              className="accent-emerald-400 cursor-pointer"
            />
            <ShieldCheck className="h-3 w-3 text-emerald-400" />
            Sem Marcas (Bing Safe)
          </label>

          <div className="inline-flex border border-zinc-800 bg-zinc-900">
            {(
              [
                { id: "en", label: "EN · Bing IA" },
                { id: "pt", label: "PT-BR" },
              ] as Array<{ id: PromptLanguage; label: string }>
            ).map((lang) => (
              <button
                key={lang.id}
                type="button"
                onClick={() =>
                  applyStateUpdate((prev) => ({ ...prev, language: lang.id }))
                }
                className={`px-2 py-1 text-[10px] font-semibold cursor-pointer ${
                  builderState.language === lang.id
                    ? "bg-indigo-600 text-white"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {lang.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleRandomize}
            className="inline-flex items-center gap-1 border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/25 cursor-pointer"
          >
            <Shuffle className="h-3 w-3" />
            Sortear Variação
          </button>
        </div>
      </div>

      {/* Estilo Fixo */}
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-300 cursor-pointer">
            <input
              type="checkbox"
              checked={builderState.includeFixedStyle}
              onChange={(e) =>
                applyStateUpdate((prev) => ({
                  ...prev,
                  includeFixedStyle: e.target.checked,
                }))
              }
              className="accent-amber-400 cursor-pointer"
            />
            Estilo Fixo (Pitwall Broadcast Noir)
          </label>
          <button
            type="button"
            onClick={() =>
              applyStateUpdate((prev) => ({
                ...prev,
                includeFixedStyle: true,
                fixedStyle: getFixedStylePrompt(aspectRatio),
              }))
            }
            className="inline-flex items-center gap-1 text-[10px] text-zinc-400 hover:text-zinc-200 cursor-pointer"
          >
            <RotateCcw className="h-2.5 w-2.5" />
            Restaurar padrão
          </button>
        </div>
        {builderState.includeFixedStyle && (
          <input
            value={builderState.fixedStyle}
            onChange={(e) =>
              applyStateUpdate((prev) => ({ ...prev, fixedStyle: e.target.value }))
            }
            className="w-full border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-[11px] text-zinc-200"
          />
        )}
      </div>

      {/* Sujeito */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mr-1">
            Sujeito:
          </span>
          {subjectModes
            .filter((m) => !m.disabled)
            .map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() =>
                  applyStateUpdate((prev) => ({ ...prev, subjectMode: mode.id }))
                }
                className={`border px-2 py-1 text-[11px] font-medium cursor-pointer ${
                  builderState.subjectMode === mode.id
                    ? "border-teal-500/60 bg-teal-500/20 text-teal-200"
                    : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {mode.label}
              </button>
            ))}
        </div>

        {isRecolorMode && (
          <div className="border border-amber-500/30 bg-amber-500/5 p-2.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-200">
                <Palette className="h-3.5 w-3.5 text-amber-400" />
                Pronto para Recolorir no Estúdio (TS1 Noir Recolor)
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] text-zinc-400">Box Nº:</span>
                <input
                  value={builderState.boxNumber}
                  onChange={(e) =>
                    applyStateUpdate((prev) => ({
                      ...prev,
                      boxNumber: e.target.value,
                    }))
                  }
                  placeholder="14"
                  className="w-16 border border-zinc-700 bg-zinc-950 px-2 py-0.5 text-[11px] text-zinc-100"
                />
              </div>
            </div>
            <p className="text-[10px] text-zinc-300 leading-relaxed">
              O Bing gera a cena em P&amp;B Noir sem marcas com{" "}
              <strong className="text-red-300">Canal A: Carro em Vermelho Chave</strong> e{" "}
              <strong className="text-teal-300">Canal B: Lâmpadas em Ciano-Verde</strong>.
              Depois cole aqui no Estúdio e use o preset{" "}
              <strong className="text-amber-300">TS1 Noir Recolor (Carro + Luz)</strong> para
              pintar carro e luzes livremente.
            </p>
          </div>
        )}

        {builderState.subjectMode === "noir_atmosphere" && (
          <div className="border border-zinc-800 bg-zinc-900/50 p-2.5 space-y-1.5">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
              Cenas Genéricas Sem Marcas (Atmosfera Paddock Noir)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {NOIR_ATMOSPHERE_PRESETS.map((preset) => {
                const active = builderState.atmosphereId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      applyStateUpdate((prev) => ({
                        ...prev,
                        atmosphereId: preset.id,
                      }))
                    }
                    className={`border px-2 py-1 text-[10px] cursor-pointer ${
                      active
                        ? "border-amber-400 bg-amber-500/20 text-amber-200"
                        : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {builderState.subjectMode === "f1_car_box" && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-2 border border-zinc-800/80 bg-zinc-900/50 p-2.5">
            <div className="md:col-span-5 space-y-1">
              <label className="block text-[10px] text-zinc-400">
                Cor Principal
              </label>
              <input
                value={builderState.primaryColor}
                onChange={(e) =>
                  applyStateUpdate((prev) => ({
                    ...prev,
                    primaryColor: e.target.value,
                  }))
                }
                placeholder="Ex: matte black"
                className="w-full border border-zinc-700 bg-zinc-950 px-2 py-1 text-[11px] text-zinc-100"
              />
              <div className="flex flex-wrap gap-1">
                {PRIMARY_COLOR_PRESETS.map((preset) => {
                  const val =
                    builderState.language === "pt" ? preset.pt : preset.en;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        applyStateUpdate((prev) => ({
                          ...prev,
                          primaryColor: val,
                        }))
                      }
                      className={`px-1.5 py-0.5 text-[10px] border cursor-pointer ${
                        builderState.primaryColor === val
                          ? "border-amber-400 bg-amber-500/20 text-amber-200"
                          : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="md:col-span-5 space-y-1">
              <label className="block text-[10px] text-zinc-400">
                Cor Secundária / Detalhes
              </label>
              <input
                value={builderState.secondaryColor}
                onChange={(e) =>
                  applyStateUpdate((prev) => ({
                    ...prev,
                    secondaryColor: e.target.value,
                  }))
                }
                placeholder="Ex: warm gold"
                className="w-full border border-zinc-700 bg-zinc-950 px-2 py-1 text-[11px] text-zinc-100"
              />
              <div className="flex flex-wrap gap-1">
                {SECONDARY_COLOR_PRESETS.map((preset) => {
                  const val =
                    builderState.language === "pt" ? preset.pt : preset.en;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        applyStateUpdate((prev) => ({
                          ...prev,
                          secondaryColor: val,
                        }))
                      }
                      className={`px-1.5 py-0.5 text-[10px] border cursor-pointer ${
                        builderState.secondaryColor === val
                          ? "border-amber-400 bg-amber-500/20 text-amber-200"
                          : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="md:col-span-2 space-y-1">
              <label className="block text-[10px] text-zinc-400">Box Nº</label>
              <input
                value={builderState.boxNumber}
                onChange={(e) =>
                  applyStateUpdate((prev) => ({
                    ...prev,
                    boxNumber: e.target.value,
                  }))
                }
                placeholder="14"
                className="w-full border border-zinc-700 bg-zinc-950 px-2 py-1 text-[11px] text-zinc-100"
              />
            </div>
          </div>
        )}

        {builderState.subjectMode === "custom" && (
          <input
            value={builderState.customSubject}
            onChange={(e) =>
              applyStateUpdate((prev) => ({
                ...prev,
                customSubject: e.target.value,
              }))
            }
            placeholder="Descreva o sujeito ou cena (ex: Two investigative motorsport journalists in dark coats near garage door)"
            className="w-full border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-[11px] text-zinc-100"
          />
        )}
      </div>

      {/* Variáveis: Cenário, Câmera, Luz */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-2.5">
        {builderState.subjectMode !== "noir_atmosphere" && (
          <div className="space-y-1">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
              Cenário
            </span>
            <div className="flex flex-wrap gap-1">
              {PROMPT_SCENARIOS.map((opt) => {
                const active = builderState.scenarioId === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      applyStateUpdate((prev) => ({
                        ...prev,
                        scenarioId: active ? "" : opt.id,
                      }))
                    }
                    className={`border px-2 py-1 text-[10px] cursor-pointer ${
                      active
                        ? "border-indigo-500/70 bg-indigo-500/20 text-indigo-200"
                        : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="space-y-1">
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
            Câmera / Lente
          </span>
          <div className="flex flex-wrap gap-1">
            {PROMPT_CAMERAS.map((opt) => {
              const active = builderState.cameraId === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    applyStateUpdate((prev) => ({
                      ...prev,
                      cameraId: active ? "" : opt.id,
                    }))
                  }
                  className={`border px-2 py-1 text-[10px] cursor-pointer ${
                    active
                      ? "border-teal-500/70 bg-teal-500/20 text-teal-200"
                      : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {!isRecolorMode && (
          <div className="space-y-1">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
              Iluminação
            </span>
            <div className="flex flex-wrap gap-1">
              {PROMPT_LIGHTINGS.map((opt) => {
                const active = builderState.lightingId === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      applyStateUpdate((prev) => ({
                        ...prev,
                        lightingId: active ? "" : opt.id,
                      }))
                    }
                    className={`border px-2 py-1 text-[10px] cursor-pointer ${
                      active
                        ? "border-amber-500/70 bg-amber-500/20 text-amber-200"
                        : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Prompt Final Editável + Ações */}
      <div className="space-y-1.5 pt-1 border-t border-zinc-800/80">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
            Prompt Final para Bing IA (editável)
          </span>
          <div className="flex items-center gap-2">
            {manualText !== null && (
              <button
                type="button"
                onClick={handleResyncFromBlocks}
                className="text-[10px] text-indigo-300 hover:underline cursor-pointer"
              >
                Sincronizar dos blocos
              </button>
            )}
            <span
              className={`text-[10px] tabular-nums ${
                overLimit ? "text-amber-300 font-semibold" : "text-zinc-500"
              }`}
            >
              {charCount} / {BING_PROMPT_SOFT_LIMIT} chars
              {overLimit ? " (encurte para evitar corte no Bing)" : ""}
            </span>
          </div>
        </div>

        <textarea
          rows={3}
          value={finalPrompt}
          onChange={(e) => handleManualTextChange(e.target.value)}
          className="w-full border border-zinc-700 bg-zinc-900 p-2 text-[11px] text-zinc-100 leading-relaxed"
        />

        <div className="flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-[11px] text-zinc-200 hover:bg-zinc-800 cursor-pointer"
          >
            {copied ? (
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

          {onOpenBing && (
            <button
              type="button"
              onClick={() => onOpenBing(finalPrompt)}
              className="inline-flex items-center gap-1 bg-amber-500 px-3 py-1 text-[11px] font-semibold text-black hover:bg-amber-400 cursor-pointer"
            >
              Abrir no Bing IA
              <ExternalLink className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
