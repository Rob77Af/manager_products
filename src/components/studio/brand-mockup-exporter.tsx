"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Camera, Download, Frame, Monitor, Sparkles, Upload } from "lucide-react";
import type { ProjectGalleryItem } from "@/lib/project-gallery";

export type MockupTemplateId = "tv-broadcast" | "ig-square" | "ig-portrait" | "card-frame";

interface MockupTemplate {
  id: MockupTemplateId;
  label: string;
  subtitle: string;
  width: number;
  height: number;
  aspectLabel: string;
  defaultBadge: string;
}

const MOCKUP_TEMPLATES: MockupTemplate[] = [
  {
    id: "tv-broadcast",
    label: "Tela de TV / Broadcast",
    subtitle: "Enquadramento 16:9 com barra inferior de transmissão",
    width: 1920,
    height: 1080,
    aspectLabel: "16:9 · 1920×1080",
    defaultBadge: "TS1 BROADCAST · LIVE",
  },
  {
    id: "ig-square",
    label: "Instagram Feed 1:1",
    subtitle: "Post quadrado com cabeçalho editorial e tarja",
    width: 1080,
    height: 1080,
    aspectLabel: "1:1 · 1080×1080",
    defaultBadge: "STRATEGIC DAILY",
  },
  {
    id: "ig-portrait",
    label: "Instagram Retrato 4:5",
    subtitle: "Formato vertical otimizado para alcance no feed",
    width: 1080,
    height: 1350,
    aspectLabel: "4:5 · 1080×1350",
    defaultBadge: "PADDOCK BRIEFING",
  },
  {
    id: "card-frame",
    label: "Moldura de Card 3:4",
    subtitle: "Card colecionável com moldura dupla e placa inferior",
    width: 1080,
    height: 1440,
    aspectLabel: "3:4 · 1080×1440",
    defaultBadge: "EDITION 2026 · TS1",
  },
];

const ACCENT_PRESETS = [
  { label: "TS1 Gold", value: "#F5C518" },
  { label: "F1 Red", value: "#E10600" },
  { label: "Pitwall Green", value: "#00A859" },
  { label: "Pure White", value: "#FFFFFF" },
];

interface BrandMockupExporterProps {
  projectName?: string;
  stageImage?: string | null;
  galleryItems: ProjectGalleryItem[];
}

function resolveCanvasImageSrc(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("data:") || trimmed.startsWith("blob:") || trimmed.startsWith("/")) {
    return trimmed;
  }
  return `/api/media/proxy?url=${encodeURIComponent(trimmed)}`;
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number
) {
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const boxRatio = dw / Math.max(1, dh);

  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;

  if (imgRatio > boxRatio) {
    sw = img.naturalHeight * boxRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / boxRatio;
    sy = (img.naturalHeight - sh) / 2;
  }

  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  return lines;
}

function renderMockupCanvas(
  canvas: HTMLCanvasElement,
  template: MockupTemplate,
  img: HTMLImageElement | null,
  opts: {
    badge: string;
    headline: string;
    subtitle: string;
    brandFooter: string;
    accentColor: string;
    showOverlay: boolean;
  }
) {
  canvas.width = template.width;
  canvas.height = template.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const { width: w, height: h } = template;
  const { badge, headline, subtitle, brandFooter, accentColor, showOverlay } = opts;

  // Base noir canvas
  ctx.fillStyle = "#050505";
  ctx.fillRect(0, 0, w, h);

  if (template.id === "tv-broadcast") {
    // TV bezel frame
    const padX = 76;
    const padTop = 58;
    const padBottom = 112;
    const screenW = w - padX * 2;
    const screenH = h - padTop - padBottom;

    // Subtle studio wall backdrop
    const wallGrad = ctx.createLinearGradient(0, 0, 0, h);
    wallGrad.addColorStop(0, "#121214");
    wallGrad.addColorStop(1, "#050506");
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, w, h);

    // Outer TV housing
    ctx.fillStyle = "#18181b";
    ctx.fillRect(padX - 18, padTop - 18, screenW + 36, screenH + 36);
    ctx.strokeStyle = "#3f3f46";
    ctx.lineWidth = 3;
    ctx.strokeRect(padX - 18, padTop - 18, screenW + 36, screenH + 36);

    // TV stand base
    ctx.fillStyle = "#27272a";
    ctx.fillRect(w / 2 - 44, padTop + screenH + 18, 88, 42);
    ctx.fillRect(w / 2 - 220, padTop + screenH + 54, 440, 14);

    // Screen content
    ctx.save();
    ctx.beginPath();
    ctx.rect(padX, padTop, screenW, screenH);
    ctx.clip();

    if (img) {
      drawCoverImage(ctx, img, padX, padTop, screenW, screenH);
    } else {
      ctx.fillStyle = "#0a0a0c";
      ctx.fillRect(padX, padTop, screenW, screenH);
    }

    if (showOverlay) {
      // Bottom broadcast chyron
      const grad = ctx.createLinearGradient(0, padTop + screenH - 340, 0, padTop + screenH);
      grad.addColorStop(0, "rgba(0,0,0,0)");
      grad.addColorStop(0.55, "rgba(0,0,0,0.78)");
      grad.addColorStop(1, "rgba(0,0,0,0.96)");
      ctx.fillStyle = grad;
      ctx.fillRect(padX, padTop + screenH - 340, screenW, 340);

      // Top-left live tag
      ctx.fillStyle = accentColor;
      ctx.fillRect(padX + 44, padTop + 38, 12, 42);
      ctx.fillStyle = "rgba(0,0,0,0.82)";
      ctx.fillRect(padX + 56, padTop + 38, 390, 42);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "700 22px system-ui, -apple-system, sans-serif";
      ctx.fillText(badge.toUpperCase(), padX + 74, padTop + 67);

      // Chyron accent bar + text
      ctx.fillStyle = accentColor;
      ctx.fillRect(padX + 44, padTop + screenH - 185, 10, 132);

      ctx.fillStyle = "#FFFFFF";
      ctx.font = "800 54px system-ui, -apple-system, sans-serif";
      const lines = wrapLines(ctx, headline.toUpperCase(), screenW - 140, 2);
      lines.forEach((line, i) => {
        ctx.fillText(line, padX + 76, padTop + screenH - 132 + i * 62);
      });

      ctx.fillStyle = "#D4D4D8";
      ctx.font = "500 26px system-ui, -apple-system, sans-serif";
      ctx.fillText(subtitle, padX + 76, padTop + screenH - 34);
    }
    ctx.restore();
    return;
  }

  if (template.id === "card-frame") {
    // Collectible Card Frame 3:4
    const inset = 44;
    if (img) {
      drawCoverImage(ctx, img, 0, 0, w, h);
    }

    if (showOverlay) {
      // Dark top & bottom vignette
      const topGrad = ctx.createLinearGradient(0, 0, 0, 260);
      topGrad.addColorStop(0, "rgba(0,0,0,0.86)");
      topGrad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = topGrad;
      ctx.fillRect(0, 0, w, 260);

      const botGrad = ctx.createLinearGradient(0, h - 460, 0, h);
      botGrad.addColorStop(0, "rgba(0,0,0,0)");
      botGrad.addColorStop(0.45, "rgba(0,0,0,0.84)");
      botGrad.addColorStop(1, "rgba(0,0,0,0.98)");
      ctx.fillStyle = botGrad;
      ctx.fillRect(0, h - 460, w, 460);

      // Double metallic/brand border
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 8;
      ctx.strokeRect(inset, inset, w - inset * 2, h - inset * 2);

      ctx.strokeStyle = "rgba(255,255,255,0.28)";
      ctx.lineWidth = 2;
      ctx.strokeRect(inset + 16, inset + 16, w - (inset + 16) * 2, h - (inset + 16) * 2);

      // Top badge plate
      ctx.fillStyle = accentColor;
      ctx.fillRect(inset + 34, inset + 34, 340, 48);
      ctx.fillStyle = "#000000";
      ctx.font = "800 22px system-ui, -apple-system, sans-serif";
      ctx.fillText(badge.toUpperCase(), inset + 52, inset + 66);

      // Bottom nameplate
      ctx.fillStyle = accentColor;
      ctx.fillRect(inset + 34, h - inset - 210, 96, 6);

      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 62px system-ui, -apple-system, sans-serif";
      const lines = wrapLines(ctx, headline.toUpperCase(), w - inset * 2 - 72, 2);
      lines.forEach((line, i) => {
        ctx.fillText(line, inset + 34, h - inset - 135 + i * 68);
      });

      ctx.fillStyle = "#D4D4D8";
      ctx.font = "600 26px system-ui, -apple-system, sans-serif";
      ctx.fillText(subtitle, inset + 34, h - inset - 36);

      ctx.fillStyle = accentColor;
      ctx.font = "700 22px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(brandFooter.toUpperCase(), w - inset - 34, h - inset - 36);
      ctx.textAlign = "left";
    }
    return;
  }

  // Instagram 1:1 & 4:5 editorial templates
  if (img) {
    drawCoverImage(ctx, img, 0, 0, w, h);
  }

  if (showOverlay) {
    // Top editorial strip
    ctx.fillStyle = "rgba(0,0,0,0.78)";
    ctx.fillRect(0, 0, w, 92);
    ctx.fillStyle = accentColor;
    ctx.fillRect(0, 88, w, 4);

    ctx.fillStyle = accentColor;
    ctx.font = "800 24px system-ui, -apple-system, sans-serif";
    ctx.fillText(badge.toUpperCase(), 48, 56);

    ctx.fillStyle = "#E4E4E7";
    ctx.font = "600 22px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(brandFooter.toUpperCase(), w - 48, 56);
    ctx.textAlign = "left";

    // Bottom gradient + typography
    const botH = template.id === "ig-portrait" ? 440 : 380;
    const grad = ctx.createLinearGradient(0, h - botH, 0, h);
    grad.addColorStop(0, "rgba(0,0,0,0)");
    grad.addColorStop(0.42, "rgba(0,0,0,0.82)");
    grad.addColorStop(1, "rgba(0,0,0,0.96)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, h - botH, w, botH);

    ctx.fillStyle = accentColor;
    ctx.fillRect(48, h - 220, 84, 7);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 56px system-ui, -apple-system, sans-serif";
    const lines = wrapLines(ctx, headline.toUpperCase(), w - 96, 2);
    lines.forEach((line, i) => {
      ctx.fillText(line, 48, h - 148 + i * 64);
    });

    ctx.fillStyle = "#D4D4D8";
    ctx.font = "500 26px system-ui, -apple-system, sans-serif";
    ctx.fillText(subtitle, 48, h - 44);
  }
}

export function BrandMockupExporter({
  projectName = "TS1",
  stageImage,
  galleryItems,
}: BrandMockupExporterProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [templateId, setTemplateId] = useState<MockupTemplateId>("tv-broadcast");
  const [selectedImageUrl, setSelectedImageUrl] = useState<string>(
    stageImage || galleryItems[0]?.imageUrl || ""
  );
  const [badge, setBadge] = useState<string>(MOCKUP_TEMPLATES[0].defaultBadge);
  const [headline, setHeadline] = useState<string>("DOMÍNIO NO PITWALL · EDIÇÃO OFICIAL");
  const [subtitle, setSubtitle] = useState<string>(
    "Estratégia, telemetria e bastidores em tempo real."
  );
  const [brandFooter, setBrandFooter] = useState<string>(`${projectName} · @ts1_broadcast`);
  const [accentColor, setAccentColor] = useState<string>("#F5C518");
  const [showOverlay, setShowOverlay] = useState<boolean>(true);
  const [exportFormat, setExportFormat] = useState<"png" | "jpeg">("png");
  const [imageError, setImageError] = useState<string | null>(null);
  const [loadedImage, setLoadedImage] = useState<HTMLImageElement | null>(null);

  const activeTemplate = useMemo(
    () => MOCKUP_TEMPLATES.find((t) => t.id === templateId) ?? MOCKUP_TEMPLATES[0],
    [templateId]
  );

  useEffect(() => {
    if (stageImage && !selectedImageUrl) {
      setSelectedImageUrl(stageImage);
    }
  }, [stageImage, selectedImageUrl]);

  useEffect(() => {
    const src = resolveCanvasImageSrc(selectedImageUrl);
    if (!src) {
      setLoadedImage(null);
      setImageError(null);
      return;
    }

    let cancelled = false;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (!cancelled) {
        setLoadedImage(img);
        setImageError(null);
      }
    };
    img.onerror = () => {
      if (!cancelled) {
        setLoadedImage(null);
        setImageError("Não foi possível carregar a imagem selecionada no canvas.");
      }
    };
    img.src = src;

    return () => {
      cancelled = true;
    };
  }, [selectedImageUrl]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderMockupCanvas(canvas, activeTemplate, loadedImage, {
      badge,
      headline,
      subtitle,
      brandFooter,
      accentColor,
      showOverlay,
    });
  }, [activeTemplate, loadedImage, badge, headline, subtitle, brandFooter, accentColor, showOverlay]);

  const handleTemplateSelect = (tpl: MockupTemplate) => {
    setTemplateId(tpl.id);
    setBadge(tpl.defaultBadge);
  };

  const handleLocalUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setSelectedImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const mime = exportFormat === "png" ? "image/png" : "image/jpeg";
    const quality = exportFormat === "jpeg" ? 0.92 : undefined;
    const dataUrl = canvas.toDataURL(mime, quality);
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = `mockup-${activeTemplate.id}-${activeTemplate.width}x${activeTemplate.height}.${
      exportFormat === "png" ? "png" : "jpg"
    }`;
    link.click();
  };

  return (
    <section className="border border-zinc-800 bg-zinc-900/40 p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-3">
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-200 flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-amber-400" />
            Mockups &amp; Molduras de Marca (Exportação PNG / JPG)
          </h2>
          <p className="text-[11px] text-zinc-400 mt-0.5">
            Componha telas de TV, posts de Instagram e molduras de cards com overlays da marca e baixe em alta resolução.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Formato de exportação"
            value={exportFormat}
            onChange={(e) => setExportFormat(e.target.value as "png" | "jpeg")}
            className="border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-200 outline-none focus:border-amber-400"
          >
            <option value="png">PNG (sem perda)</option>
            <option value="jpeg">JPG (leve 92%)</option>
          </select>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 bg-amber-400 px-3.5 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-amber-300 transition-colors cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Exportar {exportFormat.toUpperCase()} ({activeTemplate.width}×{activeTemplate.height})
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
        {MOCKUP_TEMPLATES.map((tpl) => {
          const active = tpl.id === templateId;
          const Icon =
            tpl.id === "tv-broadcast"
              ? Monitor
              : tpl.id === "card-frame"
                ? Frame
                : Camera;
          return (
            <button
              key={tpl.id}
              type="button"
              onClick={() => handleTemplateSelect(tpl)}
              className={`border p-3 text-left transition-colors cursor-pointer ${
                active
                  ? "border-amber-400 bg-amber-400/10 text-zinc-100"
                  : "border-zinc-800 bg-zinc-950/60 text-zinc-300 hover:border-zinc-600"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold">{tpl.label}</span>
                <Icon className={`h-3.5 w-3.5 ${active ? "text-amber-400" : "text-zinc-500"}`} />
              </div>
              <p className="text-[10px] text-zinc-400 mt-1">{tpl.aspectLabel}</p>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-5 space-y-3 border border-zinc-800 bg-zinc-950/60 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-300">
              Imagem Base &amp; Camada de Marca
            </span>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1 border border-zinc-700 bg-zinc-900 px-2 py-1 text-[11px] text-zinc-200 hover:border-amber-400 cursor-pointer"
            >
              <Upload className="h-3 w-3" />
              Upload local
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleLocalUpload}
              className="hidden"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] uppercase tracking-wider text-zinc-400">
              URL da imagem ou seleção da galeria
            </label>
            <input
              type="text"
              value={selectedImageUrl.startsWith("data:") ? "(Imagem local carregada)" : selectedImageUrl}
              onChange={(e) => setSelectedImageUrl(e.target.value)}
              placeholder="https://... ou selecione abaixo"
              className="w-full border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-200 outline-none focus:border-amber-400"
            />
          </div>

          {(stageImage || galleryItems.length > 0) && (
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {stageImage && (
                <button
                  type="button"
                  onClick={() => setSelectedImageUrl(stageImage)}
                  className="shrink-0 border border-zinc-700 px-2 py-1 text-[10px] text-amber-300 hover:border-amber-400 cursor-pointer"
                >
                  Usar imagem do Palco
                </button>
              )}
              {galleryItems.slice(0, 8).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedImageUrl(item.imageUrl)}
                  className="shrink-0 w-12 h-9 border border-zinc-800 hover:border-amber-400 overflow-hidden cursor-pointer"
                  title={item.label}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.imageUrl}
                    alt={item.label}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 gap-2.5 pt-1 border-t border-zinc-800">
            <div className="space-y-1">
              <label className="text-[10px] uppercase tracking-wider text-zinc-400">
                Etiqueta / Selo Superior
              </label>
              <input
                type="text"
                value={badge}
                onChange={(e) => setBadge(e.target.value)}
                className="w-full border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-200 outline-none focus:border-amber-400"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] uppercase tracking-wider text-zinc-400">
                Título Principal
              </label>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                className="w-full border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-200 outline-none focus:border-amber-400"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] uppercase tracking-wider text-zinc-400">
                Subtítulo / Legenda
              </label>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                className="w-full border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-200 outline-none focus:border-amber-400"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] uppercase tracking-wider text-zinc-400">
                Assinatura / Rodapé de Marca
              </label>
              <input
                type="text"
                value={brandFooter}
                onChange={(e) => setBrandFooter(e.target.value)}
                className="w-full border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-200 outline-none focus:border-amber-400"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] uppercase tracking-wider text-zinc-400 mr-1">
                  Cor:
                </span>
                {ACCENT_PRESETS.map((preset) => (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => setAccentColor(preset.value)}
                    title={preset.label}
                    className={`h-5 w-5 border cursor-pointer ${
                      accentColor === preset.value ? "border-white scale-110" : "border-zinc-700"
                    }`}
                    style={{ backgroundColor: preset.value }}
                  />
                ))}
              </div>

              <label className="inline-flex items-center gap-1.5 text-xs text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showOverlay}
                  onChange={(e) => setShowOverlay(e.target.checked)}
                  className="accent-amber-400"
                />
                <span>Overlay de marca</span>
              </label>
            </div>
          </div>

          {imageError && <p className="text-[11px] text-amber-300">{imageError}</p>}
        </div>

        <div className="lg:col-span-7 border border-zinc-800 bg-zinc-950 p-3 flex flex-col items-center justify-center gap-2">
          <canvas
            ref={canvasRef}
            className="max-w-full max-h-[520px] w-auto h-auto border border-zinc-800 shadow-lg"
          />
          <p className="text-[10px] text-zinc-500">
            Pré-visualização proporcional · Exportação nativa em {activeTemplate.width}×
            {activeTemplate.height}px ({exportFormat.toUpperCase()})
          </p>
        </div>
      </div>
    </section>
  );
}
