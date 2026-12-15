"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import {
  TARGET_PLATFORM_PROFILES,
  type BrandingOverlayConfig,
  type SubtitleStyleConfig,
  type TargetPlatformProfileId,
} from "@/lib/video-production";

interface VideoStudioPreviewProps {
  profileId: TargetPlatformProfileId;
  subtitles: SubtitleStyleConfig;
  branding: BrandingOverlayConfig;
  sampleImageUrl?: string;
  sampleSubtitleText?: string;
}

/** Shared live WYSIWYG frame preview showing subtitles, watermark and social Safe Zones. */
export function VideoStudioPreview({
  profileId,
  subtitles,
  branding,
  sampleImageUrl,
  sampleSubtitleText = "A Ferrari atualiza o assoalho e pressiona a liderança em Melbourne.",
}: VideoStudioPreviewProps) {
  const [showSafeZones, setShowSafeZones] = useState(true);
  const profile = TARGET_PLATFORM_PROFILES[profileId] ?? TARGET_PLATFORM_PROFILES["tiktok-9x16"];

  // Compute CSS percentages relative to real target width/height so preview matches FFmpeg pixels
  const fontScalePx = Math.max(9, Math.round((subtitles.fontSize / profile.height) * 420));
  const marginVPct = (subtitles.marginV / profile.height) * 100;
  const topSafePct = (profile.safeZone.topPx / profile.height) * 100;
  const bottomSafePct = (profile.safeZone.bottomPx / profile.height) * 100;
  const rightSafePct = (profile.safeZone.rightPx / profile.width) * 100;

  const isHorizontal = profile.width > profile.height;
  const isFeed45 = profile.id === "feed-4x5";

  const frameClass = isHorizontal
    ? "w-full aspect-video"
    : isFeed45
      ? "w-[260px] aspect-[4/5]"
      : "w-[240px] aspect-[9/16]";

  const verticalStyle: React.CSSProperties =
    subtitles.alignment === "top"
      ? { top: `${marginVPct}%` }
      : subtitles.alignment === "middle"
        ? { top: "50%", transform: "translateY(-50%)" }
        : { bottom: `${marginVPct}%` };

  const wmPosClass =
    branding.watermarkPosition === "top-left"
      ? "top-[7%] left-[5%]"
      : branding.watermarkPosition === "bottom-right"
        ? "bottom-[20%] right-[5%]"
        : "top-[7%] right-[5%]";

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-400">
        <span>Preview {profile.label}</span>
        <button
          type="button"
          onClick={() => setShowSafeZones((v) => !v)}
          className="inline-flex items-center gap-1 border border-zinc-700 px-2 py-0.5 text-[10px] text-zinc-300 hover:bg-zinc-800 cursor-pointer"
        >
          {showSafeZones ? <Eye className="h-3 w-3 text-amber-400" /> : <EyeOff className="h-3 w-3" />}
          Safe Zone
        </button>
      </div>

      <div className="flex justify-center bg-zinc-950 border border-zinc-800 p-3">
        <div
          className={`relative overflow-hidden bg-zinc-900 border border-zinc-700 select-none ${frameClass}`}
        >
          {sampleImageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={sampleImageUrl}
              alt="Preview da cena"
              className="absolute inset-0 h-full w-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-b from-zinc-900 via-zinc-950 to-black">
              <div className="absolute inset-x-0 top-0 h-1 bg-[#F5C518]" />
              <div className="absolute inset-x-0 bottom-0 h-1 bg-[#F5C518]" />
            </div>
          )}

          {/* Watermark / Logo preview */}
          {branding.useWatermark && (
            <div
              className={`absolute z-10 pointer-events-none ${wmPosClass}`}
              style={{
                opacity: branding.watermarkOpacity,
                width: `${Math.round((branding.watermarkWidthPx / profile.width) * 100)}%`,
              }}
            >
              {branding.watermarkUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={branding.watermarkUrl}
                  alt="Logo"
                  className="w-full h-auto object-contain"
                />
              ) : (
                <div className="border border-amber-400/60 bg-black/70 px-1.5 py-0.5 text-[9px] font-bold text-[#F5C518] text-center">
                  LOGO
                </div>
              )}
            </div>
          )}

          {/* Platform Safe Zone HUD overlays */}
          {showSafeZones && (
            <div className="absolute inset-0 z-20 pointer-events-none">
              <div
                className="absolute inset-x-0 top-0 bg-red-500/15 border-b border-dashed border-red-400/50 flex items-end justify-center pb-0.5"
                style={{ height: `${topSafePct}%` }}
              >
                <span className="text-[8px] uppercase tracking-wider text-red-300/80">
                  Zona superior
                </span>
              </div>
              <div
                className="absolute inset-x-0 bottom-0 bg-red-500/20 border-t border-dashed border-red-400/60 flex items-start justify-center pt-1"
                style={{ height: `${bottomSafePct}%` }}
              >
                <span className="text-[8px] uppercase tracking-wider text-red-200/85">
                  Botões / Descrição da Rede
                </span>
              </div>
              <div
                className="absolute right-0 top-[15%] bottom-[22%] bg-red-500/15 border-l border-dashed border-red-400/50 flex items-center justify-center"
                style={{ width: `${rightSafePct}%` }}
              >
                <span className="text-[7px] uppercase text-red-200/80 -rotate-90 whitespace-nowrap">
                  Ícones
                </span>
              </div>
            </div>
          )}

          {/* Subtitle preview */}
          {subtitles.enabled && (
            <div
              className="absolute inset-x-[6%] z-30 flex justify-center text-center pointer-events-none"
              style={verticalStyle}
            >
              <span
                style={{
                  fontFamily: subtitles.fontFamily === "Play" ? "var(--font-play), sans-serif" : "sans-serif",
                  fontWeight: subtitles.bold ? 700 : 400,
                  fontSize: `${fontScalePx}px`,
                  lineHeight: 1.22,
                  color: subtitles.primaryColor,
                  backgroundColor: subtitles.boxEnabled
                    ? `${subtitles.boxColor}${Math.round(subtitles.boxOpacity * 255)
                        .toString(16)
                        .padStart(2, "0")}`
                    : "transparent",
                  padding: subtitles.boxEnabled ? "3px 7px" : "0px",
                  textShadow:
                    !subtitles.boxEnabled && subtitles.outlineWidth > 0
                      ? `0 0 ${subtitles.outlineWidth}px ${subtitles.outlineColor}, 0 1px ${subtitles.outlineWidth}px ${subtitles.outlineColor}`
                      : undefined,
                }}
              >
                {sampleSubtitleText}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
