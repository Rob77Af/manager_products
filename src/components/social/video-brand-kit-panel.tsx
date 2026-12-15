"use client";

import { useState, useTransition } from "react";
import { Check, Film, Loader2, Music, Plus, RotateCcw, Sparkles, Trash2, Type } from "lucide-react";
import { saveVideoBrandKitAction } from "@/app/actions/social";
import {
  TARGET_PLATFORM_PROFILES,
  TS1_SOUNDTRACK_PRESETS,
  type BrandSoundtrackTrack,
  type TargetPlatformProfileId,
  type VideoBrandKitConfig,
} from "@/lib/video-production";
import { VideoStudioPreview } from "@/components/social/video-studio-preview";

interface VideoBrandKitPanelProps {
  projectId: string;
  initialBrandKit: VideoBrandKitConfig;
}

/** Project-level defaults for captions, soundtrack library (R2), bumpers and watermarks. */
export function VideoBrandKitPanel({
  projectId,
  initialBrandKit,
}: VideoBrandKitPanelProps) {
  const [kit, setKit] = useState<VideoBrandKitConfig>(initialBrandKit);
  const [newTrackTitle, setNewTrackTitle] = useState("");
  const [newTrackUrl, setNewTrackUrl] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function updateSubtitles(patch: Partial<VideoBrandKitConfig["subtitles"]>) {
    setKit((prev) => ({ ...prev, subtitles: { ...prev.subtitles, ...patch } }));
  }

  function updateSoundtrack(patch: Partial<VideoBrandKitConfig["soundtrack"]>) {
    setKit((prev) => ({ ...prev, soundtrack: { ...prev.soundtrack, ...patch } }));
  }

  function updateBranding(patch: Partial<VideoBrandKitConfig["branding"]>) {
    setKit((prev) => ({ ...prev, branding: { ...prev.branding, ...patch } }));
  }

  function handleAddTrack() {
    const cleanTitle = newTrackTitle.trim();
    const cleanUrl = newTrackUrl.trim();
    if (!cleanTitle || !cleanUrl) {
      setError("Informe título e URL pública (.mp3 / .m4a / .wav) para adicionar a faixa.");
      return;
    }
    setError(null);
    const created: BrandSoundtrackTrack = {
      id: `track-${Date.now()}`,
      title: cleanTitle,
      url: cleanUrl,
    };
    setKit((prev) => ({
      ...prev,
      tracksLibrary: [created, ...prev.tracksLibrary],
      soundtrack: {
        ...prev.soundtrack,
        trackUrl: created.url,
        trackLabel: created.title,
      },
    }));
    setNewTrackTitle("");
    setNewTrackUrl("");
  }

  function handleRemoveTrack(id: string) {
    setKit((prev) => ({
      ...prev,
      tracksLibrary: prev.tracksLibrary.filter((t) => t.id !== id),
    }));
  }

  function handleSave() {
    setError(null);
    setNotice(null);
    startTransition(async () => {
      const res = await saveVideoBrandKitAction(projectId, kit);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setNotice("Brand Kit de Vídeo salvo! Todos os novos Video Kits herdarão esse padrão.");
    });
  }

  return (
    <div className="space-y-6">
      <div className="border border-zinc-800 bg-zinc-900/40 p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-zinc-100 flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-amber-400" />
            Brand Kit de Vídeo &amp; Áudio (Padrão do Projeto)
          </h2>
          <p className="text-xs text-zinc-400 mt-1">
            Configure uma única vez a identidade padrão das legendas, faixas do R2 (`ts1-soundtrack`), vinhetas e marca d&apos;água. Você poderá ajustar por vídeo quando quiser.
          </p>
        </div>
        <button
          type="button"
          disabled={isPending}
          onClick={handleSave}
          className="inline-flex items-center gap-2 bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50 cursor-pointer shrink-0"
        >
          {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
          Salvar Brand Kit
        </button>
      </div>

      {error && (
        <div className="border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200">{error}</div>
      )}
      {notice && (
        <div className="border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-200">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 lg:sticky lg:top-4 border border-zinc-800 bg-zinc-900/30 p-4 space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-300">Rede / Formato Padrão</label>
            <select
              value={kit.defaultProfile}
              onChange={(e) => {
                const nextProfile = e.target.value as TargetPlatformProfileId;
                const recMargin = TARGET_PLATFORM_PROFILES[nextProfile].safeZone.recommendedMarginV;
                setKit((prev) => ({
                  ...prev,
                  defaultProfile: nextProfile,
                  subtitles: { ...prev.subtitles, marginV: recMargin },
                }));
              }}
              className="w-full border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100"
            >
              {Object.values(TARGET_PLATFORM_PROFILES).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label} · {p.width}x{p.height}
                </option>
              ))}
            </select>
          </div>

          <VideoStudioPreview
            profileId={kit.defaultProfile}
            subtitles={kit.subtitles}
            branding={kit.branding}
          />
        </div>

        <div className="lg:col-span-8 space-y-6">
          {/* Subtitles Section */}
          <section className="border border-zinc-800 bg-zinc-900/40 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
                <Type className="h-4 w-4 text-indigo-400" />
                Estilo Padrão de Legendas (ASS 1080p)
              </h3>
              <label className="flex items-center gap-2 text-xs text-zinc-300">
                <input
                  type="checkbox"
                  checked={kit.subtitles.enabled}
                  onChange={(e) => updateSubtitles({ enabled: e.target.checked })}
                />
                Legendas ativas
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="space-y-1">
                <label className="text-zinc-400">Fonte</label>
                <select
                  value={kit.subtitles.fontFamily}
                  onChange={(e) =>
                    updateSubtitles({ fontFamily: e.target.value as "Play" | "DejaVu Sans" })
                  }
                  className="w-full border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-zinc-100"
                >
                  <option value="Play">Play (Editorial TS1)</option>
                  <option value="DejaVu Sans">DejaVu Sans</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-zinc-400">Tamanho ({kit.subtitles.fontSize}px)</label>
                <input
                  type="range"
                  min={28}
                  max={96}
                  value={kit.subtitles.fontSize}
                  onChange={(e) => updateSubtitles({ fontSize: Number(e.target.value) })}
                  className="w-full accent-indigo-500 mt-2"
                />
              </div>

              <div className="space-y-1">
                <label className="text-zinc-400">Posição</label>
                <select
                  value={kit.subtitles.alignment}
                  onChange={(e) =>
                    updateSubtitles({
                      alignment: e.target.value as "bottom" | "middle" | "top",
                    })
                  }
                  className="w-full border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-zinc-100"
                >
                  <option value="bottom">Inferior (acima da UI)</option>
                  <option value="middle">Centralizada</option>
                  <option value="top">Superior</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
              <div className="space-y-1">
                <label className="text-zinc-400">Cor do texto</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={kit.subtitles.primaryColor}
                    onChange={(e) => updateSubtitles({ primaryColor: e.target.value.toUpperCase() })}
                    className="h-8 w-10 bg-zinc-950 border border-zinc-800 cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() => updateSubtitles({ primaryColor: "#F5C518" })}
                    className="border border-amber-500/40 px-2 py-1 text-[10px] text-[#F5C518] hover:bg-amber-500/10 cursor-pointer"
                  >
                    Ouro TS1
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-zinc-400">Caixa de fundo</label>
                <div className="flex items-center gap-2 pt-1.5">
                  <input
                    type="checkbox"
                    checked={kit.subtitles.boxEnabled}
                    onChange={(e) => updateSubtitles({ boxEnabled: e.target.checked })}
                  />
                  <input
                    type="color"
                    value={kit.subtitles.boxColor}
                    onChange={(e) => updateSubtitles({ boxColor: e.target.value.toUpperCase() })}
                    className="h-7 w-9 bg-zinc-950 border border-zinc-800 cursor-pointer"
                  />
                  <span className="text-[11px] text-zinc-400">
                    {Math.round(kit.subtitles.boxOpacity * 100)}%
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-zinc-400">
                  Opacidade fundo ({Math.round(kit.subtitles.boxOpacity * 100)}%)
                </label>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={kit.subtitles.boxOpacity}
                  onChange={(e) => updateSubtitles({ boxOpacity: Number(e.target.value) })}
                  className="w-full accent-indigo-500 mt-2"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-zinc-400">Margem ({kit.subtitles.marginV}px)</label>
                  <button
                    type="button"
                    onClick={() =>
                      updateSubtitles({
                        marginV: TARGET_PLATFORM_PROFILES[kit.defaultProfile].safeZone.recommendedMarginV,
                      })
                    }
                    className="text-[10px] text-amber-300 hover:underline cursor-pointer"
                  >
                    Safe Zone
                  </button>
                </div>
                <input
                  type="range"
                  min={40}
                  max={620}
                  step={10}
                  value={kit.subtitles.marginV}
                  onChange={(e) => updateSubtitles({ marginV: Number(e.target.value) })}
                  className="w-full accent-amber-400 mt-2"
                />
              </div>
            </div>
          </section>

          {/* Soundtrack Library Section */}
          <section className="border border-zinc-800 bg-zinc-900/40 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
                <Music className="h-4 w-4 text-teal-400" />
                Trilha Sonora de Fundo (Cloudflare R2)
              </h3>
              <label className="flex items-center gap-2 text-xs text-zinc-300">
                <input
                  type="checkbox"
                  checked={kit.soundtrack.enabled}
                  onChange={(e) => updateSoundtrack({ enabled: e.target.checked })}
                />
                Incluir música por padrão
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="sm:col-span-2 space-y-1">
                <label className="text-zinc-400">Faixa padrão selecionada</label>
                <select
                  value={kit.soundtrack.trackUrl}
                  onChange={(e) => {
                    const selected = kit.tracksLibrary.find((t) => t.url === e.target.value);
                    updateSoundtrack({
                      trackUrl: e.target.value,
                      trackLabel: selected?.title ?? "Personalizada",
                    });
                  }}
                  className="w-full border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-zinc-100"
                >
                  {kit.tracksLibrary.map((track) => (
                    <option key={track.id} value={track.url}>
                      {track.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-zinc-400">
                  Volume atrás da voz ({Math.round(kit.soundtrack.volume * 100)}%)
                </label>
                <input
                  type="range"
                  min={0.04}
                  max={0.45}
                  step={0.02}
                  value={kit.soundtrack.volume}
                  onChange={(e) => updateSoundtrack({ volume: Number(e.target.value) })}
                  className="w-full accent-teal-400 mt-2"
                />
              </div>
            </div>

            {kit.soundtrack.trackUrl && (
              <audio controls src={kit.soundtrack.trackUrl} className="w-full h-8" />
            )}

            <div className="border-t border-zinc-800 pt-3 space-y-2">
              <div className="flex items-center justify-between text-[11px] text-zinc-400">
                <span>Catálogo de faixas ({kit.tracksLibrary.length})</span>
                <button
                  type="button"
                  onClick={() =>
                    setKit((prev) => ({
                      ...prev,
                      tracksLibrary: TS1_SOUNDTRACK_PRESETS,
                    }))
                  }
                  className="inline-flex items-center gap-1 text-zinc-300 hover:text-white cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  Restaurar presets R2 TS1
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 text-xs">
                <input
                  value={newTrackTitle}
                  onChange={(e) => setNewTrackTitle(e.target.value)}
                  placeholder="Nome da faixa"
                  className="sm:col-span-4 border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-zinc-100"
                />
                <input
                  value={newTrackUrl}
                  onChange={(e) => setNewTrackUrl(e.target.value)}
                  placeholder="https://pub-...r2.dev/minha-trilha.mp3"
                  className="sm:col-span-6 border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-zinc-100"
                />
                <button
                  type="button"
                  onClick={handleAddTrack}
                  className="sm:col-span-2 inline-flex items-center justify-center gap-1 border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-zinc-200 hover:bg-zinc-800 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Adicionar
                </button>
              </div>

              {kit.tracksLibrary.length > 0 && (
                <div className="max-h-36 overflow-y-auto divide-y divide-zinc-800 border border-zinc-800 bg-zinc-950/60">
                  {kit.tracksLibrary.map((track) => (
                    <div
                      key={track.id}
                      className="px-3 py-1.5 flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="truncate text-zinc-300">{track.title}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveTrack(track.id)}
                        className="text-zinc-500 hover:text-red-400 cursor-pointer"
                        title="Remover faixa"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Vinhetas & Watermark Section */}
          <section className="border border-zinc-800 bg-zinc-900/40 p-5 space-y-4">
            <h3 className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
              <Film className="h-4 w-4 text-amber-400" />
              Vinhetas (Intro / Outro) &amp; Marca d&apos;Água
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="border border-zinc-800 bg-zinc-950/60 p-3 space-y-2">
                <label className="flex items-center justify-between font-medium text-zinc-200">
                  <span>Vinheta de Abertura (Intro)</span>
                  <input
                    type="checkbox"
                    checked={kit.branding.useIntro}
                    onChange={(e) => updateBranding({ useIntro: e.target.checked })}
                  />
                </label>
                <input
                  value={kit.branding.introUrl}
                  onChange={(e) => updateBranding({ introUrl: e.target.value })}
                  placeholder="URL pública (.mp4 ou .png/.jpg) da abertura"
                  className="w-full border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-zinc-100"
                />
                <div className="flex items-center justify-between text-[11px] text-zinc-400">
                  <span>Duração (se imagem): {kit.branding.introDurationSec}s</span>
                  <input
                    type="range"
                    min={1}
                    max={6}
                    step={0.5}
                    value={kit.branding.introDurationSec}
                    onChange={(e) =>
                      updateBranding({ introDurationSec: Number(e.target.value) })
                    }
                    className="w-28 accent-amber-400"
                  />
                </div>
              </div>

              <div className="border border-zinc-800 bg-zinc-950/60 p-3 space-y-2">
                <label className="flex items-center justify-between font-medium text-zinc-200">
                  <span>Vinheta de Encerramento (Outro)</span>
                  <input
                    type="checkbox"
                    checked={kit.branding.useOutro}
                    onChange={(e) => updateBranding({ useOutro: e.target.checked })}
                  />
                </label>
                <input
                  value={kit.branding.outroUrl}
                  onChange={(e) => updateBranding({ outroUrl: e.target.value })}
                  placeholder="URL pública (.mp4 ou .png/.jpg) do fechamento"
                  className="w-full border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-zinc-100"
                />
                <div className="flex items-center justify-between text-[11px] text-zinc-400">
                  <span>Duração (se imagem): {kit.branding.outroDurationSec}s</span>
                  <input
                    type="range"
                    min={1}
                    max={6}
                    step={0.5}
                    value={kit.branding.outroDurationSec}
                    onChange={(e) =>
                      updateBranding({ outroDurationSec: Number(e.target.value) })
                    }
                    className="w-28 accent-amber-400"
                  />
                </div>
              </div>
            </div>

            <div className="border border-zinc-800 bg-zinc-950/60 p-3 space-y-3 text-xs">
              <label className="flex items-center justify-between font-medium text-zinc-200">
                <span>Logo Fixo / Marca d&apos;Água sobre o vídeo</span>
                <input
                  type="checkbox"
                  checked={kit.branding.useWatermark}
                  onChange={(e) => updateBranding({ useWatermark: e.target.checked })}
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  value={kit.branding.watermarkUrl}
                  onChange={(e) => updateBranding({ watermarkUrl: e.target.value })}
                  placeholder="URL pública do logo PNG"
                  className="sm:col-span-2 border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-zinc-100"
                />
                <select
                  value={kit.branding.watermarkPosition}
                  onChange={(e) =>
                    updateBranding({
                      watermarkPosition: e.target.value as "top-left" | "top-right" | "bottom-right",
                    })
                  }
                  className="border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-zinc-100"
                >
                  <option value="top-right">Topo direito</option>
                  <option value="top-left">Topo esquerdo</option>
                  <option value="bottom-right">Inferior direito</option>
                </select>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
