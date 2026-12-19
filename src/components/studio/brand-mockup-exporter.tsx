"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Camera, Download, Flag, Frame, Monitor, Sparkles, Trophy, Upload } from "lucide-react";
import type { ProjectGalleryItem } from "@/lib/project-gallery";
import {
  F1_POSITION_OPTIONS,
  F1_TEAM_KITS_2026,
  GP_COUNTRY_COLOR_PRESETS,
  getDefaultPointsForPosition,
  type F1TeamKit,
  type F1TeamKitCode,
} from "@/lib/f1-team-kits";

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
    label: "Card Pitwall Nocturne 3:4",
    subtitle: "Kits das 11 equipes F1 com posição, pontos, PP/FP e cores do GP",
    width: 1080,
    height: 1440,
    aspectLabel: "3:4 · 1080×1440",
    defaultBadge: "PITWALL NOCTURNE · 2026",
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
    secondaryColor: string;
    onPrimaryText: "#000000" | "#FFFFFF";
    showOverlay: boolean;
    teamCode: string;
    teamName: string;
    driverPosition: string;
    cardPoints: string;
    hasPolePosition: boolean;
    hasFastestLap: boolean;
    gpLabel: string;
    gpColorPrimary: string;
    gpColorSecondary: string;
  }
) {
  canvas.width = template.width;
  canvas.height = template.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const { width: w, height: h } = template;
  const {
    badge,
    headline,
    subtitle,
    brandFooter,
    accentColor,
    secondaryColor,
    onPrimaryText,
    showOverlay,
    teamCode,
    teamName,
    driverPosition,
    cardPoints,
    hasPolePosition,
    hasFastestLap,
    gpLabel,
    gpColorPrimary,
    gpColorSecondary,
  } = opts;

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
    // Pitwall Nocturne Collectible Card Frame 3:4 (1080x1440)
    const inset = 40;
    const innerW = w - inset * 2;
    const innerH = h - inset * 2;

    if (img) {
      drawCoverImage(ctx, img, 0, 0, w, h);
    } else {
      const emptyGrad = ctx.createLinearGradient(0, 0, w, h);
      emptyGrad.addColorStop(0, "#141418");
      emptyGrad.addColorStop(1, "#050507");
      ctx.fillStyle = emptyGrad;
      ctx.fillRect(0, 0, w, h);
    }

    if (showOverlay) {
      // Top & bottom noir vignette for high-contrast typography
      const topGrad = ctx.createLinearGradient(0, 0, 0, 320);
      topGrad.addColorStop(0, "rgba(0,0,0,0.90)");
      topGrad.addColorStop(0.65, "rgba(0,0,0,0.45)");
      topGrad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = topGrad;
      ctx.fillRect(0, 0, w, 320);

      const botGrad = ctx.createLinearGradient(0, h - 620, 0, h);
      botGrad.addColorStop(0, "rgba(0,0,0,0)");
      botGrad.addColorStop(0.32, "rgba(0,0,0,0.78)");
      botGrad.addColorStop(0.65, "rgba(0,0,0,0.94)");
      botGrad.addColorStop(1, "rgba(0,0,0,0.99)");
      ctx.fillStyle = botGrad;
      ctx.fillRect(0, h - 620, w, 620);

      // Subtle team-tinted ambient wash at bottom edge
      ctx.save();
      ctx.globalAlpha = 0.16;
      const teamWash = ctx.createLinearGradient(0, h - 380, w, h);
      teamWash.addColorStop(0, accentColor);
      teamWash.addColorStop(1, secondaryColor);
      ctx.fillStyle = teamWash;
      ctx.fillRect(inset, h - 380, innerW, 340);
      ctx.restore();

      // Double frame in team primary & secondary colors
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 10;
      ctx.strokeRect(inset, inset, innerW, innerH);

      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = secondaryColor;
      ctx.lineWidth = 2;
      ctx.strokeRect(inset + 14, inset + 14, innerW - 28, innerH - 28);
      ctx.restore();

      // Corner telemetry brackets in team secondary color
      const cornerLen = 36;
      ctx.strokeStyle = secondaryColor;
      ctx.lineWidth = 5;
      const corners: Array<[number, number, number, number]> = [
        [inset - 2, inset - 2, 1, 1],
        [w - inset + 2, inset - 2, -1, 1],
        [inset - 2, h - inset + 2, 1, -1],
        [w - inset + 2, h - inset + 2, -1, -1],
      ];
      for (const [cx, cy, dx, dy] of corners) {
        ctx.beginPath();
        ctx.moveTo(cx, cy + dy * cornerLen);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx + dx * cornerLen, cy);
        ctx.stroke();
      }

      // Top GP Country Dual-Color Bar (50/50 split across top edge of frame)
      const gpBarY = inset + 5;
      const gpBarH = 14;
      const halfInnerW = (innerW - 10) / 2;
      ctx.fillStyle = gpColorPrimary;
      ctx.fillRect(inset + 5, gpBarY, halfInnerW, gpBarH);
      ctx.fillStyle = gpColorSecondary;
      ctx.fillRect(inset + 5 + halfInnerW, gpBarY, halfInnerW, gpBarH);

      // Top-Left Badge Plate
      const badgeX = inset + 32;
      const badgeY = inset + 42;
      ctx.font = "800 22px system-ui, -apple-system, sans-serif";
      const badgeText = (badge || "PITWALL NOCTURNE").toUpperCase();
      const badgeW = Math.min(480, Math.max(220, ctx.measureText(badgeText).width + 52));
      ctx.fillStyle = "rgba(8, 8, 10, 0.88)";
      ctx.fillRect(badgeX, badgeY, badgeW, 50);
      ctx.fillStyle = accentColor;
      ctx.fillRect(badgeX, badgeY, 10, 50);
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 2;
      ctx.strokeRect(badgeX, badgeY, badgeW, 50);
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText(badgeText, badgeX + 24, badgeY + 33);

      // Top-Right GP Country Dual-Color Pill (2 visual colors + GP label)
      const cleanGpLabel = (gpLabel || "GRANDE PRÊMIO").toUpperCase();
      ctx.font = "800 22px system-ui, -apple-system, sans-serif";
      const gpTextW = ctx.measureText(cleanGpLabel).width;
      const gpSwatchW = 56;
      const gpPillW = Math.min(390, Math.max(190, gpTextW + gpSwatchW + 44));
      const gpPillX = w - inset - 32 - gpPillW;
      const gpPillY = inset + 42;

      ctx.fillStyle = "rgba(8, 8, 10, 0.90)";
      ctx.fillRect(gpPillX, gpPillY, gpPillW, 50);
      ctx.strokeStyle = "rgba(255,255,255,0.28)";
      ctx.lineWidth = 2;
      ctx.strokeRect(gpPillX, gpPillY, gpPillW, 50);

      // Split dual-color country emblem inside GP pill
      const swX = gpPillX + 10;
      const swY = gpPillY + 9;
      const swH = 32;
      ctx.fillStyle = gpColorPrimary;
      ctx.fillRect(swX, swY, gpSwatchW / 2, swH);
      ctx.fillStyle = gpColorSecondary;
      ctx.fillRect(swX + gpSwatchW / 2, swY, gpSwatchW / 2, swH);
      ctx.strokeStyle = "rgba(255,255,255,0.35)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(swX, swY, gpSwatchW, swH);

      ctx.fillStyle = "#FFFFFF";
      ctx.fillText(cleanGpLabel, swX + gpSwatchW + 14, gpPillY + 33);

      // PP (Pole Position) & FP (Fastest Lap) Badges below top-left badge
      let markX = inset + 32;
      const markY = inset + 112;
      if (hasPolePosition && hasFastestLap) {
        // Super combo pill + clear PP and FP markers
        const comboW = 246;
        ctx.fillStyle = "#F5C518";
        ctx.fillRect(markX, markY, comboW, 52);
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 2;
        ctx.strokeRect(markX, markY, comboW, 52);
        ctx.fillStyle = "#000000";
        ctx.font = "900 24px system-ui, -apple-system, sans-serif";
        ctx.fillText("PP + FP · SUPER", markX + 20, markY + 35);
      } else {
        if (hasPolePosition) {
          const ppW = 198;
          ctx.fillStyle = "#F5C518";
          ctx.fillRect(markX, markY, ppW, 50);
          ctx.fillStyle = "#000000";
          ctx.font = "900 24px system-ui, -apple-system, sans-serif";
          ctx.fillText("PP", markX + 18, markY + 34);
          ctx.font = "700 15px system-ui, -apple-system, sans-serif";
          ctx.fillText("POLE POSITION", markX + 62, markY + 31);
          markX += ppW + 14;
        }
        if (hasFastestLap) {
          const fpW = 210;
          ctx.fillStyle = "#9333EA";
          ctx.fillRect(markX, markY, fpW, 50);
          ctx.strokeStyle = "#E9D5FF";
          ctx.lineWidth = 2;
          ctx.strokeRect(markX, markY, fpW, 50);
          ctx.fillStyle = "#FFFFFF";
          ctx.font = "900 24px system-ui, -apple-system, sans-serif";
          ctx.fillText("FP", markX + 18, markY + 34);
          ctx.font = "700 15px system-ui, -apple-system, sans-serif";
          ctx.fillText("VOLTA RÁPIDA", markX + 62, markY + 31);
        }
      }

      // Highlighted Team Name Plate (prominent team banner in team colors)
      const teamPlateX = inset + 32;
      const teamPlateY = h - inset - 396;
      const cleanTeamCode = (teamCode || "TS1").toUpperCase();
      const cleanTeamName = (teamName || "EQUIPE F1").toUpperCase();
      const teamLabel = `${cleanTeamCode} · ${cleanTeamName}`;
      ctx.font = "900 30px system-ui, -apple-system, sans-serif";
      const teamPlateW = Math.min(innerW - 64, Math.max(320, ctx.measureText(teamLabel).width + 72));

      ctx.fillStyle = accentColor;
      ctx.fillRect(teamPlateX, teamPlateY, teamPlateW, 58);
      ctx.fillStyle = secondaryColor;
      ctx.fillRect(teamPlateX, teamPlateY, 14, 58);
      ctx.fillStyle = onPrimaryText;
      ctx.fillText(teamLabel, teamPlateX + 32, teamPlateY + 40);

      // Driver Name (Left column)
      const contentY = h - inset - 306;
      const rightBoxesTotalW = 312;
      const textMaxW = innerW - 64 - rightBoxesTotalW - 28;

      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 58px system-ui, -apple-system, sans-serif";
      const driverLines = wrapLines(ctx, headline.toUpperCase(), textMaxW, 2);
      driverLines.forEach((line, i) => {
        ctx.fillText(line, inset + 32, contentY + 46 + i * 64);
      });

      // Subtitle / pilot metadata below driver name
      const subY = contentY + 46 + Math.max(1, driverLines.length) * 64 + 12;
      ctx.fillStyle = "#D4D4D8";
      ctx.font = "600 24px system-ui, -apple-system, sans-serif";
      ctx.fillText(subtitle, inset + 32, subY);

      // Position & Points Telemetry Blocks (Right column)
      const boxY = h - inset - 310;
      const boxH = 148;
      const posW = 146;
      const ptsW = 152;
      const posX = w - inset - 32 - posW - ptsW - 14;
      const ptsX = posX + posW + 14;

      // Position Box (e.g. P1)
      ctx.fillStyle = "rgba(10, 10, 14, 0.92)";
      ctx.fillRect(posX, boxY, posW, boxH);
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 3;
      ctx.strokeRect(posX, boxY, posW, boxH);
      ctx.fillStyle = accentColor;
      ctx.fillRect(posX, boxY, posW, 10);

      ctx.fillStyle = secondaryColor;
      ctx.font = "800 18px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("POSIÇÃO", posX + posW / 2, boxY + 42);

      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 60px system-ui, -apple-system, sans-serif";
      ctx.fillText((driverPosition || "P1").toUpperCase(), posX + posW / 2, boxY + 118);

      // Points Box (e.g. 25 PTS)
      ctx.fillStyle = accentColor;
      ctx.fillRect(ptsX, boxY, ptsW, boxH);
      ctx.strokeStyle = secondaryColor;
      ctx.lineWidth = 3;
      ctx.strokeRect(ptsX, boxY, ptsW, boxH);

      ctx.fillStyle = onPrimaryText;
      ctx.font = "800 18px system-ui, -apple-system, sans-serif";
      ctx.fillText("PONTOS", ptsX + ptsW / 2, boxY + 42);

      ctx.font = "900 64px system-ui, -apple-system, sans-serif";
      ctx.fillText((cardPoints || "0").trim(), ptsX + ptsW / 2, boxY + 120);
      ctx.textAlign = "left";

      // Bottom divider + dual-color GP accent bar + footer
      const divY = h - inset - 92;
      ctx.save();
      ctx.globalAlpha = 0.45;
      ctx.fillStyle = accentColor;
      ctx.fillRect(inset + 32, divY, innerW - 64, 3);
      ctx.restore();

      // Small dual-color GP marker in footer
      ctx.fillStyle = gpColorPrimary;
      ctx.fillRect(inset + 32, h - inset - 60, 26, 20);
      ctx.fillStyle = gpColorSecondary;
      ctx.fillRect(inset + 58, h - inset - 60, 26, 20);

      ctx.fillStyle = "#E4E4E7";
      ctx.font = "700 21px system-ui, -apple-system, sans-serif";
      const footerLeft = [
        cleanGpLabel,
        hasPolePosition ? "PP" : null,
        hasFastestLap ? "FP" : null,
      ]
        .filter(Boolean)
        .join(" · ");
      ctx.fillText(footerLeft, inset + 98, h - inset - 42);

      ctx.fillStyle = accentColor;
      ctx.font = "800 22px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(brandFooter.toUpperCase(), w - inset - 32, h - inset - 42);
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
  const [secondaryColor, setSecondaryColor] = useState<string>("#FFFFFF");
  const [onPrimaryText, setOnPrimaryText] = useState<"#000000" | "#FFFFFF">("#000000");
  const [showOverlay, setShowOverlay] = useState<boolean>(true);
  const [exportFormat, setExportFormat] = useState<"png" | "jpeg">("png");
  const [imageError, setImageError] = useState<string | null>(null);
  const [loadedImage, setLoadedImage] = useState<HTMLImageElement | null>(null);

  // Pitwall Nocturne / 11 F1 Team Kits state
  const [selectedTeamCode, setSelectedTeamCode] = useState<F1TeamKitCode | "CUSTOM">("FER");
  const [teamName, setTeamName] = useState<string>("Ferrari");
  const [driverPosition, setDriverPosition] = useState<string>("P1");
  const [cardPoints, setCardPoints] = useState<string>("25");
  const [hasPolePosition, setHasPolePosition] = useState<boolean>(false);
  const [hasFastestLap, setHasFastestLap] = useState<boolean>(false);
  const [gpLabel, setGpLabel] = useState<string>("GP BRASIL");
  const [gpColorPrimary, setGpColorPrimary] = useState<string>("#009C3B");
  const [gpColorSecondary, setGpColorSecondary] = useState<string>("#FFDF00");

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
      secondaryColor,
      onPrimaryText,
      showOverlay,
      teamCode: selectedTeamCode === "CUSTOM" ? "TS1" : selectedTeamCode,
      teamName,
      driverPosition,
      cardPoints,
      hasPolePosition,
      hasFastestLap,
      gpLabel,
      gpColorPrimary,
      gpColorSecondary,
    });
  }, [
    activeTemplate,
    loadedImage,
    badge,
    headline,
    subtitle,
    brandFooter,
    accentColor,
    secondaryColor,
    onPrimaryText,
    showOverlay,
    selectedTeamCode,
    teamName,
    driverPosition,
    cardPoints,
    hasPolePosition,
    hasFastestLap,
    gpLabel,
    gpColorPrimary,
    gpColorSecondary,
  ]);

  const handleApplyTeamKit = (kit: F1TeamKit) => {
    setTemplateId("card-frame");
    setSelectedTeamCode(kit.code);
    setTeamName(kit.name);
    setAccentColor(kit.primaryColor);
    setSecondaryColor(kit.secondaryColor);
    setOnPrimaryText(kit.onPrimaryText);
    setBadge(kit.defaultBadge);
  };

  const handlePositionChange = (posValue: string) => {
    setDriverPosition(posValue);
    const parsed = Number.parseInt(posValue.replace(/^P/i, ""), 10);
    if (!Number.isNaN(parsed)) {
      setCardPoints(String(getDefaultPointsForPosition(parsed)));
    }
  };

  const handleTemplateSelect = (tpl: MockupTemplate) => {
    setTemplateId(tpl.id);
    if (tpl.id === "card-frame" && selectedTeamCode !== "CUSTOM") {
      const kit = F1_TEAM_KITS_2026.find((k) => k.code === selectedTeamCode);
      if (kit) {
        setAccentColor(kit.primaryColor);
        setSecondaryColor(kit.secondaryColor);
        setOnPrimaryText(kit.onPrimaryText);
        setBadge(kit.defaultBadge);
        return;
      }
    }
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
    const teamSlug =
      activeTemplate.id === "card-frame" && selectedTeamCode !== "CUSTOM"
        ? `-${selectedTeamCode.toLowerCase()}-${driverPosition.toLowerCase()}`
        : "";
    link.download = `mockup-${activeTemplate.id}${teamSlug}-${activeTemplate.width}x${activeTemplate.height}.${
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

      {/* 11 Kits Prontos de Equipes F1 para Cards Pitwall Nocturne */}
      <div className="border border-zinc-800 bg-zinc-950/70 p-3 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-200 flex items-center gap-1.5">
            <Trophy className="h-3.5 w-3.5 text-amber-400" />
            Kits Prontos das 11 Equipes F1 (Cards Pitwall Nocturne)
          </span>
          <span className="text-[10px] text-zinc-400">
            Clique em uma equipe para aplicar moldura, cores e acessórios do card automaticamente
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-1.5">
          {F1_TEAM_KITS_2026.map((kit) => {
            const isActive = templateId === "card-frame" && selectedTeamCode === kit.code;
            return (
              <button
                key={kit.code}
                type="button"
                onClick={() => handleApplyTeamKit(kit)}
                className={`flex items-center gap-2 border px-2 py-1.5 text-left transition-colors cursor-pointer ${
                  isActive
                    ? "border-white bg-zinc-900 text-white"
                    : "border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-600"
                }`}
              >
                <span
                  className="h-4 w-2.5 shrink-0 border border-white/20"
                  style={{
                    background: `linear-gradient(180deg, ${kit.primaryColor} 65%, ${kit.secondaryColor} 65%)`,
                  }}
                />
                <span className="min-w-0 truncate">
                  <span className="block text-[10px] font-bold leading-tight">{kit.code}</span>
                  <span className="block text-[10px] text-zinc-400 truncate leading-tight">
                    {kit.name}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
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
            {templateId === "card-frame" && (
              <div className="space-y-2.5 border border-zinc-800 bg-zinc-900/50 p-2.5">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-300 block">
                  Telemetria do Card (Pitwall Nocturne)
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase tracking-wider text-zinc-400">
                      Nome da Equipe (Destaque)
                    </label>
                    <input
                      type="text"
                      value={teamName}
                      onChange={(e) => setTeamName(e.target.value)}
                      placeholder="Ex: Ferrari"
                      className="w-full border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-200 outline-none focus:border-amber-400"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase tracking-wider text-zinc-400">
                        Posição
                      </label>
                      <select
                        aria-label="Posição do piloto"
                        value={driverPosition}
                        onChange={(e) => handlePositionChange(e.target.value)}
                        className="w-full border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-xs text-zinc-200 outline-none focus:border-amber-400"
                      >
                        {F1_POSITION_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.value} ({opt.points} pts)
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] uppercase tracking-wider text-zinc-400">
                        Pontos
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={cardPoints}
                        onChange={(e) => setCardPoints(e.target.value)}
                        placeholder="25"
                        className="w-full border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-200 outline-none focus:border-amber-400"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-0.5">
                  <label className="inline-flex items-center gap-1.5 text-xs text-zinc-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hasPolePosition}
                      onChange={(e) => setHasPolePosition(e.target.checked)}
                      className="accent-amber-400"
                    />
                    <span className="font-semibold text-amber-300">PP</span>
                    <span className="text-[11px] text-zinc-400">(Pole Position)</span>
                  </label>

                  <label className="inline-flex items-center gap-1.5 text-xs text-zinc-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hasFastestLap}
                      onChange={(e) => setHasFastestLap(e.target.checked)}
                      className="accent-purple-400"
                    />
                    <span className="font-semibold text-purple-300">FP</span>
                    <span className="text-[11px] text-zinc-400">(Volta mais rápida)</span>
                  </label>
                </div>

                {/* Duas Cores do País do Grande Prêmio */}
                <div className="space-y-2 border-t border-zinc-800 pt-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-300 flex items-center gap-1">
                      <Flag className="h-3 w-3 text-amber-400" />
                      País do GP (2 Cores Visuais)
                    </span>
                    <span
                      className="inline-flex h-3.5 w-10 border border-zinc-700 overflow-hidden"
                      title="Prévia das duas cores do país do GP"
                    >
                      <span className="w-1/2 h-full" style={{ backgroundColor: gpColorPrimary }} />
                      <span className="w-1/2 h-full" style={{ backgroundColor: gpColorSecondary }} />
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div className="sm:col-span-1 space-y-1">
                      <label className="text-[10px] uppercase tracking-wider text-zinc-400">
                        Nome do GP
                      </label>
                      <input
                        type="text"
                        value={gpLabel}
                        onChange={(e) => setGpLabel(e.target.value)}
                        placeholder="GP BRASIL"
                        className="w-full border border-zinc-800 bg-zinc-950 px-2 py-1 text-xs text-zinc-200 outline-none focus:border-amber-400"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase tracking-wider text-zinc-400">
                        Cor 1 (País)
                      </label>
                      <div className="flex items-center gap-1.5 border border-zinc-800 bg-zinc-950 px-1.5 py-1">
                        <input
                          type="color"
                          aria-label="Cor 1 do país do GP"
                          value={gpColorPrimary}
                          onChange={(e) => setGpColorPrimary(e.target.value)}
                          className="h-5 w-6 bg-transparent border-0 cursor-pointer"
                        />
                        <span className="text-[10px] text-zinc-300 uppercase">{gpColorPrimary}</span>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase tracking-wider text-zinc-400">
                        Cor 2 (País)
                      </label>
                      <div className="flex items-center gap-1.5 border border-zinc-800 bg-zinc-950 px-1.5 py-1">
                        <input
                          type="color"
                          aria-label="Cor 2 do país do GP"
                          value={gpColorSecondary}
                          onChange={(e) => setGpColorSecondary(e.target.value)}
                          className="h-5 w-6 bg-transparent border-0 cursor-pointer"
                        />
                        <span className="text-[10px] text-zinc-300 uppercase">
                          {gpColorSecondary}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1">
                    {GP_COUNTRY_COLOR_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          setGpLabel(preset.gpLabel);
                          setGpColorPrimary(preset.primary);
                          setGpColorSecondary(preset.secondary);
                        }}
                        className="inline-flex items-center gap-1 border border-zinc-800 bg-zinc-950 px-1.5 py-0.5 text-[10px] text-zinc-300 hover:border-amber-400 cursor-pointer"
                        title={`${preset.label} (${preset.primary} / ${preset.secondary})`}
                      >
                        <span className="inline-flex h-2.5 w-3.5 overflow-hidden border border-white/20">
                          <span className="w-1/2 h-full" style={{ backgroundColor: preset.primary }} />
                          <span
                            className="w-1/2 h-full"
                            style={{ backgroundColor: preset.secondary }}
                          />
                        </span>
                        <span>{preset.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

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
                {templateId === "card-frame" ? "Nome do Piloto (Título)" : "Título Principal"}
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
                    onClick={() => {
                      setSelectedTeamCode("CUSTOM");
                      setAccentColor(preset.value);
                      setSecondaryColor("#FFFFFF");
                      setOnPrimaryText(preset.value === "#E10600" ? "#FFFFFF" : "#000000");
                    }}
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
