"use client";

import { useRef, useState, useTransition } from "react";
import {
  Check,
  Film,
  Loader2,
  Mic,
  Music,
  Plus,
  RefreshCw,
  Trash2,
  Type,
  Upload,
  Wand2,
  X,
} from "lucide-react";
import type { SocialPost } from "@/db/schema";
import {
  resynthesizePostAudioAction,
  savePostVideoStudioAction,
  triggerRenderVideoAction,
} from "@/app/actions/social";
import {
  parseSrtBlocks,
  resyncSrtBlocksToDuration,
  serializeSrtBlocks,
  TARGET_PLATFORM_PROFILES,
  type BrandingOverlayConfig,
  type PostVideoOverrideConfig,
  type SoundtrackSelectionConfig,
  type SrtBlock,
  type SubtitleStyleConfig,
  type TargetPlatformProfileId,
  type VideoBrandKitConfig,
} from "@/lib/video-production";
import { VideoStudioPreview } from "@/components/social/video-studio-preview";

interface VideoStudioModalProps {
  projectId: string;
  post: SocialPost;
  brandKit: VideoBrandKitConfig;
  initialOverride: PostVideoOverrideConfig;
  onClose: () => void;
  onStatusMessage: (msg: string) => void;
}

export function VideoStudioModal({
  projectId,
  post,
  brandKit,
  initialOverride,
  onClose,
  onStatusMessage,
}: VideoStudioModalProps) {
  const initialProfile: TargetPlatformProfileId =
    initialOverride.targetProfile ??
    (post.platform === "instagram"
      ? "reels-9x16"
      : post.platform === "youtube"
        ? "shorts-9x16"
        : brandKit.defaultProfile);

  const [studioTab, setStudioTab] = useState<"subtitles" | "audio" | "branding">("subtitles");
  const [targetProfile, setTargetProfile] = useState<TargetPlatformProfileId>(initialProfile);
  const [subtitles, setSubtitles] = useState<SubtitleStyleConfig>({
    ...brandKit.subtitles,
    ...(initialOverride.subtitles ?? {}),
  });
  const [soundtrack, setSoundtrack] = useState<SoundtrackSelectionConfig>({
    ...brandKit.soundtrack,
    ...(initialOverride.soundtrack ?? {}),
  });
  const [branding, setBranding] = useState<BrandingOverlayConfig>({
    ...brandKit.branding,
    ...(initialOverride.branding ?? {}),
  });

  const [rawSrtMode, setRawSrtMode] = useState(false);
  const [srtText, setSrtText] = useState(post.subtitlesSrt || "");
  const [blocks, setBlocks] = useState<SrtBlock[]>(() => parseSrtBlocks(post.subtitlesSrt || ""));
  const [activeBlockIdx, setActiveBlockIdx] = useState(0);

  const defaultNarrationFromScenes = Array.isArray(post.scenesJson)
    ? post.scenesJson.map((s) => s.narration).filter(Boolean).join(" ")
    : "";
  const [narrationText, setNarrationText] = useState(
    defaultNarrationFromScenes || blocks.map((b) => b.text).join(" ")
  );
  const [reporterGender, setReporterGender] = useState<"male" | "female">(
    post.title.includes("C.MENDES") ? "female" : "male"
  );
  const [audioDataUrl, setAudioDataUrl] = useState(post.audioDataUrl || "");
  const [customAudioDirty, setCustomAudioDirty] = useState(false);
  const [audioDurationSec, setAudioDurationSec] = useState<number>(30);

  const [error, setError] = useState<string | null>(null);
  const [localNotice, setLocalNotice] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [isGeneratingTts, setIsGeneratingTts] = useState(false);
  const [isRendering, setIsRendering] = useState(false);
  const audioInputRef = useRef<HTMLInputElement>(null);

  const sampleSceneImg = Array.isArray(post.scenesJson)
    ? post.scenesJson.find((s) => typeof s.imageDataUrl === "string" && s.imageDataUrl)?.imageDataUrl
    : undefined;

  const activePreviewText =
    blocks[activeBlockIdx]?.text ||
    blocks[0]?.text ||
    "Configure o estilo visual e o texto exato das suas legendas.";

  function syncFromBlocks(nextBlocks: SrtBlock[]) {
    setBlocks(nextBlocks);
    setSrtText(serializeSrtBlocks(nextBlocks));
  }

  function handleToggleRawSrt() {
    if (rawSrtMode) {
      setBlocks(parseSrtBlocks(srtText));
      setRawSrtMode(false);
    } else {
      setSrtText(serializeSrtBlocks(blocks));
      setRawSrtMode(true);
    }
  }

  function handleResyncToAudio() {
    const sourceBlocks = rawSrtMode ? parseSrtBlocks(srtText) : blocks;
    const resynced = resyncSrtBlocksToDuration(sourceBlocks, audioDurationSec);
    syncFromBlocks(resynced);
    setLocalNotice(`Tempos das legendas redistribuídos para ${audioDurationSec.toFixed(1)}s!`);
  }

  function handleUploadAudioFile(file: File) {
    setError(null);
    if (file.size > 4 * 1024 * 1024) {
      setError("O arquivo de áudio excede 4 MB. Comprima para MP3 ou use uma URL na aba Trilha.");
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (typeof ev.target?.result === "string") {
        setAudioDataUrl(ev.target.result);
        setCustomAudioDirty(true);
        setLocalNotice(`Áudio "${file.name}" carregado! Salve para gravar no Video Kit.`);
      }
    };
    reader.onerror = () => setError("Falha ao ler o arquivo de áudio.");
    reader.readAsDataURL(file);
  }

  function handleRegenerateTts() {
    setError(null);
    setLocalNotice(null);
    setIsGeneratingTts(true);
    startTransition(async () => {
      try {
        const res = await resynthesizePostAudioAction({
          projectId,
          postId: post.id,
          narrationText,
          reporterGender,
        });
        if (!res.ok) {
          setError(res.error);
          return;
        }
        setAudioDataUrl(res.audioDataUrl);
        setCustomAudioDirty(false);
        setLocalNotice(`Nova voz gerada com ${res.reporterName}! Ouça no player à esquerda.`);
      } finally {
        setIsGeneratingTts(false);
      }
    });
  }

  function buildPayload(): {
    subtitlesSrt: string;
    videoConfig: PostVideoOverrideConfig;
  } {
    const finalSrt = rawSrtMode ? srtText : serializeSrtBlocks(blocks);
    return {
      subtitlesSrt: finalSrt,
      videoConfig: {
        targetProfile,
        subtitles,
        soundtrack,
        branding,
      },
    };
  }

  function handleSave(alsoRender: boolean) {
    setError(null);
    setLocalNotice(null);
    const { subtitlesSrt, videoConfig } = buildPayload();
    if (alsoRender) setIsRendering(true);

    startTransition(async () => {
      try {
        const saveRes = await savePostVideoStudioAction({
          projectId,
          postId: post.id,
          subtitlesSrt,
          videoConfig,
          customAudioDataUrl: customAudioDirty ? audioDataUrl : undefined,
        });
        if (!saveRes.ok) {
          setError(saveRes.error);
          return;
        }
        setCustomAudioDirty(false);

        if (!alsoRender) {
          onStatusMessage(`Configurações de legenda, áudio e vinheta salvas em "${post.title}".`);
          onClose();
          return;
        }

        const renderRes = await triggerRenderVideoAction(post.id);
        if (!renderRes.ok) {
          setError(renderRes.error);
          return;
        }
        if (renderRes.dispatched) {
          onStatusMessage(
            `Configurações salvas e renderização MP4 iniciada no GitHub Actions para "${post.title}".`
          );
        } else {
          window.open(renderRes.workflowUrl, "_blank", "noopener,noreferrer");
          onStatusMessage(`Configurações salvas! ID ${renderRes.postId} pronto no GitHub Actions.`);
        }
        onClose();
      } finally {
        setIsRendering(false);
      }
    });
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="w-full max-w-6xl bg-zinc-950 border border-zinc-800 shadow-2xl flex flex-col max-h-[94vh]">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-zinc-800 flex items-center justify-between gap-3 bg-zinc-900/60">
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-semibold text-zinc-100 truncate">
              Estúdio de Vídeo · {post.title}
            </h2>
            <p className="text-[11px] text-zinc-400">
              Controle completo de legendas ASS, voz TTS/upload, trilha do R2, vinheta e Safe Zone.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-zinc-400 hover:text-zinc-100 border border-zinc-800 hover:bg-zinc-800 cursor-pointer"
            title="Fechar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {(error || localNotice) && (
          <div className="px-5 pt-3">
            {error && (
              <div className="border border-red-500/40 bg-red-500/10 p-2.5 text-xs text-red-200">
                {error}
              </div>
            )}
            {localNotice && (
              <div className="border border-emerald-500/40 bg-emerald-500/10 p-2.5 text-xs text-emerald-200">
                {localNotice}
              </div>
            )}
          </div>
        )}

        {/* Body */}
        <div className="p-5 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1">
          {/* Left: Preview + Audio Players */}
          <div className="lg:col-span-5 space-y-4">
            <VideoStudioPreview
              profileId={targetProfile}
              subtitles={subtitles}
              branding={branding}
              sampleImageUrl={sampleSceneImg}
              sampleSubtitleText={activePreviewText}
            />

            <div className="border border-zinc-800 bg-zinc-900/40 p-3 space-y-2">
              <div className="flex items-center justify-between text-[11px] text-zinc-400">
                <span>Voz / Áudio principal</span>
                <span>Duração: {audioDurationSec.toFixed(1)}s</span>
              </div>
              {audioDataUrl ? (
                <audio
                  controls
                  src={audioDataUrl}
                  onLoadedMetadata={(e) => {
                    const dur = e.currentTarget.duration;
                    if (Number.isFinite(dur) && dur > 0.5) {
                      setAudioDurationSec(dur);
                    }
                  }}
                  className="w-full h-8"
                />
              ) : (
                <p className="text-xs text-amber-300">Sem áudio carregado.</p>
              )}
            </div>

            {soundtrack.enabled && soundtrack.trackUrl && (
              <div className="border border-zinc-800 bg-zinc-900/40 p-3 space-y-1.5">
                <span className="text-[11px] text-teal-300">
                  Trilha selecionada ({Math.round(soundtrack.volume * 100)}%):{" "}
                  {soundtrack.trackLabel || "Faixa"}
                </span>
                <audio controls src={soundtrack.trackUrl} className="w-full h-8" />
              </div>
            )}
          </div>

          {/* Right: Control Tabs */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap border-b border-zinc-800 gap-1">
              <button
                type="button"
                onClick={() => setStudioTab("subtitles")}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border-b-2 cursor-pointer ${
                  studioTab === "subtitles"
                    ? "border-indigo-500 text-zinc-100"
                    : "border-transparent text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Type className="h-3.5 w-3.5" />
                Legendas &amp; Visual
              </button>
              <button
                type="button"
                onClick={() => setStudioTab("audio")}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border-b-2 cursor-pointer ${
                  studioTab === "audio"
                    ? "border-indigo-500 text-zinc-100"
                    : "border-transparent text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Mic className="h-3.5 w-3.5" />
                Narração &amp; Voz
              </button>
              <button
                type="button"
                onClick={() => setStudioTab("branding")}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border-b-2 cursor-pointer ${
                  studioTab === "branding"
                    ? "border-indigo-500 text-zinc-100"
                    : "border-transparent text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Music className="h-3.5 w-3.5" />
                Trilha R2, Vinheta &amp; Rede
              </button>
            </div>

            {studioTab === "subtitles" && (
              <div className="space-y-4">
                {/* Visual style controls */}
                <div className="border border-zinc-800 bg-zinc-900/40 p-4 space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="flex items-center gap-2 font-medium text-zinc-200">
                      <input
                        type="checkbox"
                        checked={subtitles.enabled}
                        onChange={(e) =>
                          setSubtitles((s) => ({ ...s, enabled: e.target.checked }))
                        }
                      />
                      Exibir legendas no MP4
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setSubtitles((s) => ({
                          ...s,
                          marginV: TARGET_PLATFORM_PROFILES[targetProfile].safeZone.recommendedMarginV,
                        }))
                      }
                      className="border border-amber-500/30 px-2 py-0.5 text-[11px] text-amber-300 hover:bg-amber-500/10 cursor-pointer"
                    >
                      Ajustar à Safe Zone ({TARGET_PLATFORM_PROFILES[targetProfile].aspectLabel})
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="space-y-1">
                      <label className="text-zinc-400">Fonte</label>
                      <select
                        value={subtitles.fontFamily}
                        onChange={(e) =>
                          setSubtitles((s) => ({
                            ...s,
                            fontFamily: e.target.value as "Play" | "DejaVu Sans",
                          }))
                        }
                        className="w-full border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-zinc-100"
                      >
                        <option value="Play">Play</option>
                        <option value="DejaVu Sans">DejaVu Sans</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-zinc-400">Tam. ({subtitles.fontSize}px)</label>
                      <input
                        type="range"
                        min={28}
                        max={96}
                        value={subtitles.fontSize}
                        onChange={(e) =>
                          setSubtitles((s) => ({ ...s, fontSize: Number(e.target.value) }))
                        }
                        className="w-full accent-indigo-500 mt-1.5"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-zinc-400">Cor / Ouro</label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          value={subtitles.primaryColor}
                          onChange={(e) =>
                            setSubtitles((s) => ({
                              ...s,
                              primaryColor: e.target.value.toUpperCase(),
                            }))
                          }
                          className="h-7 w-8 bg-zinc-950 border border-zinc-800"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setSubtitles((s) => ({ ...s, primaryColor: "#F5C518" }))
                          }
                          className="border border-amber-500/40 px-1.5 py-0.5 text-[10px] text-[#F5C518] cursor-pointer"
                        >
                          #F5C518
                        </button>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <label className="text-zinc-400">Altura ({subtitles.marginV}px)</label>
                      <input
                        type="range"
                        min={40}
                        max={620}
                        step={10}
                        value={subtitles.marginV}
                        onChange={(e) =>
                          setSubtitles((s) => ({ ...s, marginV: Number(e.target.value) }))
                        }
                        className="w-full accent-amber-400 mt-1.5"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 pt-1">
                    <label className="flex items-center gap-1.5 text-zinc-300">
                      <input
                        type="checkbox"
                        checked={subtitles.boxEnabled}
                        onChange={(e) =>
                          setSubtitles((s) => ({ ...s, boxEnabled: e.target.checked }))
                        }
                      />
                      Caixa de fundo opaca
                    </label>
                    <select
                      value={subtitles.alignment}
                      onChange={(e) =>
                        setSubtitles((s) => ({
                          ...s,
                          alignment: e.target.value as "bottom" | "middle" | "top",
                        }))
                      }
                      className="border border-zinc-800 bg-zinc-950 px-2 py-1 text-zinc-200"
                    >
                      <option value="bottom">Base</option>
                      <option value="middle">Centro</option>
                      <option value="top">Topo</option>
                    </select>
                  </div>
                </div>

                {/* Subtitle blocks editor */}
                <div className="border border-zinc-800 bg-zinc-900/30 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-zinc-200">
                      Blocos de Legenda ({blocks.length})
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleResyncToAudio}
                        className="inline-flex items-center gap-1 border border-teal-500/40 bg-teal-500/10 px-2.5 py-1 text-[11px] text-teal-200 hover:bg-teal-500/20 cursor-pointer"
                        title="Redistribui os timestamps das legendas proporcionalmente pela duração real do áudio"
                      >
                        <RefreshCw className="h-3 w-3" />
                        Re-sincronizar c/ áudio ({audioDurationSec.toFixed(1)}s)
                      </button>
                      <button
                        type="button"
                        onClick={handleToggleRawSrt}
                        className="border border-zinc-700 px-2.5 py-1 text-[11px] text-zinc-300 hover:bg-zinc-800 cursor-pointer"
                      >
                        {rawSrtMode ? "Editar por Blocos" : "Editar SRT bruto"}
                      </button>
                    </div>
                  </div>

                  {rawSrtMode ? (
                    <textarea
                      value={srtText}
                      onChange={(e) => setSrtText(e.target.value)}
                      rows={11}
                      className="w-full border border-zinc-800 bg-zinc-950 p-3 font-mono text-xs text-zinc-200"
                    />
                  ) : (
                    <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                      {blocks.map((block, idx) => (
                        <div
                          key={`${idx}-${block.index}`}
                          onClick={() => setActiveBlockIdx(idx)}
                          className={`border p-2.5 space-y-1.5 transition-colors ${
                            activeBlockIdx === idx
                              ? "border-indigo-500/60 bg-indigo-950/20"
                              : "border-zinc-800 bg-zinc-950/60"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <div className="flex items-center gap-2">
                              <span className="text-zinc-500 font-semibold">#{idx + 1}</span>
                              <input
                                type="number"
                                step="0.2"
                                min={0}
                                value={block.startSec}
                                onChange={(e) => {
                                  const next = [...blocks];
                                  next[idx] = { ...block, startSec: Number(e.target.value) || 0 };
                                  syncFromBlocks(next);
                                }}
                                className="w-16 border border-zinc-800 bg-zinc-900 px-1.5 py-0.5 text-zinc-200"
                              />
                              <span className="text-zinc-500">→</span>
                              <input
                                type="number"
                                step="0.2"
                                min={0}
                                value={block.endSec}
                                onChange={(e) => {
                                  const next = [...blocks];
                                  next[idx] = { ...block, endSec: Number(e.target.value) || 0 };
                                  syncFromBlocks(next);
                                }}
                                className="w-16 border border-zinc-800 bg-zinc-900 px-1.5 py-0.5 text-zinc-200"
                              />
                              <span className="text-zinc-500">seg</span>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                syncFromBlocks(blocks.filter((_, i) => i !== idx));
                              }}
                              className="text-zinc-500 hover:text-red-400 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <textarea
                            rows={2}
                            value={block.text}
                            onChange={(e) => {
                              const next = [...blocks];
                              next[idx] = { ...block, text: e.target.value };
                              syncFromBlocks(next);
                            }}
                            className="w-full border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100"
                          />
                        </div>
                      ))}

                      <button
                        type="button"
                        onClick={() => {
                          const lastEnd = blocks[blocks.length - 1]?.endSec ?? 0;
                          syncFromBlocks([
                            ...blocks,
                            {
                              index: blocks.length + 1,
                              startSec: Number(lastEnd.toFixed(1)),
                              endSec: Number((lastEnd + 4).toFixed(1)),
                              text: "Novo trecho de legenda",
                            },
                          ]);
                        }}
                        className="inline-flex items-center gap-1 border border-zinc-700 px-2.5 py-1 text-[11px] text-zinc-300 hover:bg-zinc-800 cursor-pointer"
                      >
                        <Plus className="h-3 w-3" />
                        Adicionar bloco de legenda
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {studioTab === "audio" && (
              <div className="space-y-4 text-xs">
                <div className="border border-zinc-800 bg-zinc-900/40 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-zinc-200">
                      Re-sintetizar Narração TTS (PT-BR)
                    </span>
                    <div className="flex items-center gap-2">
                      <select
                        value={reporterGender}
                        onChange={(e) =>
                          setReporterGender(e.target.value as "male" | "female")
                        }
                        className="border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-zinc-100"
                      >
                        <option value="male">R.VALENTE (Masculino · Charon)</option>
                        <option value="female">C.MENDES (Feminino · Aoede)</option>
                      </select>
                      <button
                        type="button"
                        disabled={isGeneratingTts || isPending}
                        onClick={handleRegenerateTts}
                        className="inline-flex items-center gap-1.5 bg-indigo-600 px-3 py-1.5 font-medium text-white hover:bg-indigo-500 disabled:opacity-50 cursor-pointer"
                      >
                        {isGeneratingTts ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Wand2 className="h-3.5 w-3.5" />
                        )}
                        Re-gerar Voz TTS
                      </button>
                    </div>
                  </div>
                  <textarea
                    rows={7}
                    value={narrationText}
                    onChange={(e) => setNarrationText(e.target.value)}
                    placeholder="Texto exato que o repórter deve narrar..."
                    className="w-full border border-zinc-800 bg-zinc-950 p-3 text-zinc-100 leading-relaxed"
                  />
                  <p className="text-[11px] text-zinc-400">
                    Ao gerar uma nova voz, lembre-se de clicar em{" "}
                    <strong>Re-sincronizar c/ áudio</strong> na aba de Legendas caso a duração mude.
                  </p>
                </div>

                <div className="border border-zinc-800 bg-zinc-900/40 p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-zinc-200">Ou enviar locução própria</p>
                      <p className="text-[11px] text-zinc-400">
                        Substitui a voz TTS por um arquivo .mp3 ou .wav gravado por você (até 4 MB).
                      </p>
                    </div>
                    <input
                      ref={audioInputRef}
                      type="file"
                      accept="audio/wav,audio/mpeg,audio/mp3,audio/mp4,audio/x-m4a"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleUploadAudioFile(file);
                        e.target.value = "";
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => audioInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-zinc-200 hover:bg-zinc-800 cursor-pointer"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      Subir Áudio
                    </button>
                  </div>
                </div>
              </div>
            )}

            {studioTab === "branding" && (
              <div className="space-y-4 text-xs">
                <div className="border border-zinc-800 bg-zinc-900/40 p-4 space-y-2">
                  <label className="font-semibold text-zinc-200">
                    Perfil / Safe Zone de Destino
                  </label>
                  <select
                    value={targetProfile}
                    onChange={(e) =>
                      setTargetProfile(e.target.value as TargetPlatformProfileId)
                    }
                    className="w-full border border-zinc-800 bg-zinc-950 px-3 py-2 text-zinc-100"
                  >
                    {Object.values(TARGET_PLATFORM_PROFILES).map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label} · {p.width}x{p.height}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="border border-zinc-800 bg-zinc-900/40 p-4 space-y-3">
                  <label className="flex items-center justify-between font-semibold text-zinc-200">
                    <span>Trilha Sonora de Fundo (Cloudflare R2)</span>
                    <input
                      type="checkbox"
                      checked={soundtrack.enabled}
                      onChange={(e) =>
                        setSoundtrack((s) => ({ ...s, enabled: e.target.checked }))
                      }
                    />
                  </label>

                  <select
                    value={soundtrack.trackUrl}
                    onChange={(e) => {
                      const found = brandKit.tracksLibrary.find((t) => t.url === e.target.value);
                      setSoundtrack((s) => ({
                        ...s,
                        trackUrl: e.target.value,
                        trackLabel: found?.title ?? "Personalizada",
                      }));
                    }}
                    className="w-full border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-zinc-100"
                  >
                    {brandKit.tracksLibrary.map((t) => (
                      <option key={t.id} value={t.url}>
                        {t.title}
                      </option>
                    ))}
                  </select>

                  <input
                    value={soundtrack.trackUrl}
                    onChange={(e) =>
                      setSoundtrack((s) => ({
                        ...s,
                        trackUrl: e.target.value,
                        trackLabel: "Personalizada",
                      }))
                    }
                    placeholder="Ou cole outra URL pública .mp3 / .m4a"
                    className="w-full border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-zinc-200"
                  />

                  <div className="flex items-center justify-between">
                    <span className="text-zinc-400">
                      Volume música ({Math.round(soundtrack.volume * 100)}%)
                    </span>
                    <input
                      type="range"
                      min={0.04}
                      max={0.45}
                      step={0.02}
                      value={soundtrack.volume}
                      onChange={(e) =>
                        setSoundtrack((s) => ({ ...s, volume: Number(e.target.value) }))
                      }
                      className="w-44 accent-teal-400"
                    />
                  </div>
                </div>

                <div className="border border-zinc-800 bg-zinc-900/40 p-4 space-y-2.5">
                  <span className="font-semibold text-zinc-200 block">
                    Vinhetas &amp; Marca d&apos;Água (Herdado do Brand Kit ou URL personalizada)
                  </span>

                  <label className="flex items-center justify-between text-zinc-300">
                    <span>Vinheta Abertura (Intro)</span>
                    <input
                      type="checkbox"
                      checked={branding.useIntro}
                      onChange={(e) =>
                        setBranding((b) => ({ ...b, useIntro: e.target.checked }))
                      }
                    />
                  </label>
                  {branding.useIntro && (
                    <input
                      value={branding.introUrl}
                      onChange={(e) => setBranding((b) => ({ ...b, introUrl: e.target.value }))}
                      placeholder="URL .mp4 / .png da vinheta intro"
                      className="w-full border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-zinc-100"
                    />
                  )}

                  <label className="flex items-center justify-between text-zinc-300 pt-1">
                    <span>Vinheta Encerramento (Outro)</span>
                    <input
                      type="checkbox"
                      checked={branding.useOutro}
                      onChange={(e) =>
                        setBranding((b) => ({ ...b, useOutro: e.target.checked }))
                      }
                    />
                  </label>
                  {branding.useOutro && (
                    <input
                      value={branding.outroUrl}
                      onChange={(e) => setBranding((b) => ({ ...b, outroUrl: e.target.value }))}
                      placeholder="URL .mp4 / .png da vinheta outro"
                      className="w-full border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-zinc-100"
                    />
                  )}

                  <label className="flex items-center justify-between text-zinc-300 pt-1">
                    <span>Logo / Marca d&apos;Água fixa</span>
                    <input
                      type="checkbox"
                      checked={branding.useWatermark}
                      onChange={(e) =>
                        setBranding((b) => ({ ...b, useWatermark: e.target.checked }))
                      }
                    />
                  </label>
                  {branding.useWatermark && (
                    <input
                      value={branding.watermarkUrl}
                      onChange={(e) =>
                        setBranding((b) => ({ ...b, watermarkUrl: e.target.value }))
                      }
                      placeholder="URL .png do logo"
                      className="w-full border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-zinc-100"
                    />
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-zinc-800 bg-zinc-900/60 flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="border border-zinc-700 px-3.5 py-2 text-xs text-zinc-300 hover:bg-zinc-800 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={() => handleSave(false)}
            className="inline-flex items-center gap-1.5 border border-indigo-500/40 bg-indigo-500/15 px-3.5 py-2 text-xs font-medium text-indigo-200 hover:bg-indigo-500/25 disabled:opacity-50 cursor-pointer"
          >
            {isPending && !isRendering ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Check className="h-3.5 w-3.5" />
            )}
            Salvar Ajustes
          </button>
          <button
            type="button"
            disabled={isPending || !audioDataUrl}
            onClick={() => handleSave(true)}
            className="inline-flex items-center gap-1.5 bg-amber-500 px-4 py-2 text-xs font-semibold text-black hover:bg-amber-400 disabled:opacity-50 cursor-pointer"
          >
            {isRendering ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Film className="h-3.5 w-3.5" />
            )}
            Salvar e Renderizar MP4
          </button>
        </div>
      </div>
    </div>
  );
}
