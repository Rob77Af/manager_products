'use client';

import React, { useState, useEffect, useRef, useId, useMemo } from 'react';

export interface StyleConfig {
  spotMode: 'none' | 'teal' | 'crimson' | 'gold' | 'dual-recolor' | 'fullcolor';
  recolorCarHex?: string;
  recolorLampHex?: string;
  recolorCarEnabled?: boolean;
  recolorLampEnabled?: boolean;
  colorPreset?:
    | 'vectorduotone'
    | 'celcartoon'
    | 'moebius'
    | 'cyberpunk'
    | 'risograph'
    | 'thermal'
    | 'mangascreen'
    | 'tealorange'
    | 'blueprint'
    | 'gameboy'
    | 'woodcut'
    | 'ig-clarendon'
    | 'ig-juno'
    | 'ig-gingham'
    | 'ig-lark'
    | 'ig-valencia'
    | 'ig-aden'
    | null;
  duotoneShadow?: string;
  duotoneHighlight?: string;
  exposure?: number;
  slope: number;
  intercept: number;
  posterize: number;
  simplify: number;
  inkOutline: number;
  grain: number;
  freq: number;
  edge: number;
  vignette: number;
  cssContrast: number;
  overlayEffect?: 'none' | 'scanlines' | 'paper' | 'synthwave-beams' | 'screentone';
}

export type OutputAspectRatio = 'original' | '9:16' | '16:9' | '1:1' | '4:5';

export interface CuratedPreset {
  id: string;
  name: string;
  desc: string;
  badgeColor: string;
  config: StyleConfig;
}

export interface GraphicStyleWorkbenchProps {
  /** URL inicial ou DataURI opcional para carregar ao abrir o plugin */
  initialImage?: string;
  /** Nome opcional do preset inicial caso o usuário ainda não tenha salvo um padrão no navegador */
  defaultPresetName?: string;
  /** Callback opcional disparado quando o usuário exporta a imagem processada em PNG */
  onExportImage?: (dataUrl: string, presetName: string) => void;
  /** Rótulo customizado para o botão principal de exportação (ex: "Salvar na Cena") */
  exportButtonLabel?: string;
  /** Quando true, dispara apenas onExportImage sem baixar arquivo PNG no navegador */
  skipDownload?: boolean;
  /** Proporção inicial/sincronizada (ex: '16:9' para Blog, '9:16' para TikTok/Shorts) */
  defaultAspectRatio?: OutputAspectRatio;
  /** Callback opcional para conectar um gerador de imagens por IA no seu projeto Next.js */
  onGeneratePrompt?: (prompt: string, aspectRatio: OutputAspectRatio, activePreset: CuratedPreset | null) => void | Promise<void>;
  /** Classes extras para o container raiz */
  className?: string;
}

export const CURATED_PRESETS: CuratedPreset[] = [
  {
    id: 'ts1-noir-recolor',
    name: 'TS1 Noir Recolor (Carro + Luz)',
    desc: 'Pitwall Noir P&B + troca independente de cor do carro e das lâmpadas',
    badgeColor: '#F5C518',
    config: {
      spotMode: 'dual-recolor',
      recolorCarHex: '#F5C518',
      recolorLampHex: '#DCEEFF',
      recolorCarEnabled: true,
      recolorLampEnabled: true,
      slope: 2.55,
      intercept: -0.42,
      posterize: 1,
      simplify: 0,
      inkOutline: 0,
      grain: 0.12,
      freq: 0.72,
      edge: 0.3,
      vignette: 0.72,
      cssContrast: 124,
      overlayEffect: 'none',
    },
  },
  {
    id: 'fm-teal',
    name: 'Frank Miller (Teal Spot)',
    desc: 'P&B de alto contraste + ciano Petronas isolado',
    badgeColor: '#14b8a6',
    config: {
      spotMode: 'teal',
      slope: 2.6,
      intercept: -0.42,
      posterize: 1,
      simplify: 0,
      inkOutline: 0,
      grain: 0.12,
      freq: 0.72,
      edge: 0.3,
      vignette: 0.72,
      cssContrast: 125,
      overlayEffect: 'none',
    },
  },
  {
    id: 'fm-red',
    name: 'Frank Miller (Red Spot)',
    desc: 'Sin City noir com destaque vermelho (#44)',
    badgeColor: '#f43f5e',
    config: {
      spotMode: 'crimson',
      slope: 2.75,
      intercept: -0.48,
      posterize: 1,
      simplify: 0,
      inkOutline: 0,
      grain: 0.14,
      freq: 0.78,
      edge: 0.4,
      vignette: 0.78,
      cssContrast: 130,
      overlayEffect: 'none',
    },
  },
  {
    id: 'fm-noir-pure',
    name: 'Frank Miller (Noir Puro)',
    desc: 'Chiaroscuro radical apenas em preto e branco',
    badgeColor: '#e4e4e7',
    config: {
      spotMode: 'none',
      slope: 3.1,
      intercept: -0.58,
      posterize: 1,
      simplify: 0,
      inkOutline: 0,
      grain: 0.16,
      freq: 0.82,
      edge: 0.5,
      vignette: 0.82,
      cssContrast: 135,
      overlayEffect: 'none',
    },
  },
  {
    id: 'cel-cartoon',
    name: 'Cel-Shaded Angular Cartoon',
    desc: 'Blocos planos facetados, sombras duras e traço HQ',
    badgeColor: '#ef4444',
    config: {
      spotMode: 'fullcolor',
      slope: 1.55,
      intercept: -0.14,
      posterize: 5,
      simplify: 1.5,
      inkOutline: 45,
      grain: 0.02,
      freq: 0.5,
      edge: 1.4,
      vignette: 0.42,
      cssContrast: 120,
      colorPreset: 'celcartoon',
      overlayEffect: 'none',
    },
  },
  {
    id: 'synthwave-duotone',
    name: 'Synthwave Vector Duotone',
    desc: 'Duas cores: sombras violeta escuro (#140826) e luz rosa neon (#F7A8C4)',
    badgeColor: '#f48fb1',
    config: {
      spotMode: 'fullcolor',
      slope: 1.5,
      intercept: -0.12,
      posterize: 4,
      simplify: 1.0,
      inkOutline: 40,
      grain: 0.02,
      freq: 0.5,
      edge: 1.3,
      vignette: 0.36,
      cssContrast: 118,
      colorPreset: 'vectorduotone',
      duotoneShadow: '#140826',
      duotoneHighlight: '#f7a8c4',
      overlayEffect: 'synthwave-beams',
    },
  },
  {
    id: 'moebius',
    name: 'Moebius / Ligne Claire',
    desc: 'Faixas pastel posterizadas e traço nítido',
    badgeColor: '#38bdf8',
    config: {
      spotMode: 'fullcolor',
      slope: 1.35,
      intercept: -0.05,
      posterize: 5,
      simplify: 0.5,
      inkOutline: 35,
      grain: 0.05,
      freq: 0.55,
      edge: 1.2,
      vignette: 0.24,
      cssContrast: 110,
      colorPreset: 'moebius',
      overlayEffect: 'none',
    },
  },
  {
    id: 'cyberpunk',
    name: 'Cyberpunk / Neon Duotone',
    desc: 'Sombras índigo/magenta e luzes ciano neon',
    badgeColor: '#e879f9',
    config: {
      spotMode: 'fullcolor',
      slope: 1.85,
      intercept: -0.22,
      posterize: 1,
      simplify: 0,
      inkOutline: 0,
      grain: 0.08,
      freq: 0.85,
      edge: 0.5,
      vignette: 0.65,
      cssContrast: 135,
      colorPreset: 'cyberpunk',
      overlayEffect: 'scanlines',
    },
  },
  {
    id: 'risograph',
    name: 'Vintage Print / Risograph',
    desc: 'Papel creme, nanquim granulado e contraste retrô',
    badgeColor: '#fbbf24',
    config: {
      spotMode: 'fullcolor',
      slope: 1.75,
      intercept: -0.18,
      posterize: 4,
      simplify: 0,
      inkOutline: 15,
      grain: 0.24,
      freq: 0.95,
      edge: 0.2,
      vignette: 0.55,
      cssContrast: 115,
      colorPreset: 'risograph',
      overlayEffect: 'paper',
    },
  },
  {
    id: 'thermal',
    name: 'Thermal / Speed Poster',
    desc: 'Mapa térmico posterizado (preto → fogo → ouro)',
    badgeColor: '#f97316',
    config: {
      spotMode: 'fullcolor',
      slope: 1.95,
      intercept: -0.25,
      posterize: 6,
      simplify: 0,
      inkOutline: 20,
      grain: 0.1,
      freq: 0.65,
      edge: 0.6,
      vignette: 0.6,
      cssContrast: 125,
      colorPreset: 'thermal',
      overlayEffect: 'none',
    },
  },
  {
    id: 'manga-screentone',
    name: 'Manga / Screentone HQ',
    desc: 'Alto contraste nanquim com retícula de meio-tom',
    badgeColor: '#f8fafc',
    config: {
      spotMode: 'none',
      slope: 2.85,
      intercept: -0.46,
      posterize: 3,
      simplify: 0.4,
      inkOutline: 55,
      grain: 0.08,
      freq: 0.75,
      edge: 1.1,
      vignette: 0.35,
      cssContrast: 130,
      colorPreset: 'mangascreen',
      overlayEffect: 'screentone',
    },
  },
  {
    id: 'cine-teal-orange',
    name: 'Cine Teal & Orange',
    desc: 'Contraste cinematográfico para Reels e YouTube',
    badgeColor: '#fb923c',
    config: {
      spotMode: 'fullcolor',
      slope: 1.55,
      intercept: -0.14,
      posterize: 1,
      simplify: 0,
      inkOutline: 0,
      grain: 0.06,
      freq: 0.85,
      edge: 0.6,
      vignette: 0.52,
      cssContrast: 122,
      colorPreset: 'tealorange',
      overlayEffect: 'none',
    },
  },
  {
    id: 'blueprint-tech',
    name: 'Blueprint / Esboço Técnico',
    desc: 'Traços ciano brilhantes sobre fundo azul-engenheiro',
    badgeColor: '#38bdf8',
    config: {
      spotMode: 'fullcolor',
      slope: 1.9,
      intercept: -0.22,
      posterize: 3,
      simplify: 0.6,
      inkOutline: 65,
      grain: 0.05,
      freq: 0.65,
      edge: 1.6,
      vignette: 0.45,
      cssContrast: 128,
      colorPreset: 'blueprint',
      overlayEffect: 'none',
    },
  },
  {
    id: 'gameboy-4tone',
    name: 'Game Boy / 4-Tone Retro',
    desc: 'Paleta verde-oliva retrô de 4 níveis sólidos',
    badgeColor: '#84cc16',
    config: {
      spotMode: 'fullcolor',
      slope: 1.65,
      intercept: -0.15,
      posterize: 4,
      simplify: 1.2,
      inkOutline: 25,
      grain: 0.09,
      freq: 0.9,
      edge: 0.9,
      vignette: 0.4,
      cssContrast: 120,
      colorPreset: 'gameboy',
      overlayEffect: 'scanlines',
    },
  },
  {
    id: 'woodcut-linocut',
    name: 'Xilogravura / Linocut',
    desc: 'Entalhe rústico de alto contraste com textura orgânica',
    badgeColor: '#d97706',
    config: {
      spotMode: 'fullcolor',
      slope: 2.65,
      intercept: -0.44,
      posterize: 2,
      simplify: 0.8,
      inkOutline: 40,
      grain: 0.28,
      freq: 0.42,
      edge: 1.3,
      vignette: 0.62,
      cssContrast: 132,
      colorPreset: 'woodcut',
      overlayEffect: 'paper',
    },
  },
  {
    id: 'ig-clarendon',
    name: 'IG Clarendon',
    desc: 'Instagram: realce frio nos brancos, sombras marcadas e ciano sutil',
    badgeColor: '#38bdf8',
    config: {
      spotMode: 'fullcolor',
      slope: 1.24,
      intercept: -0.06,
      posterize: 1,
      simplify: 0,
      inkOutline: 0,
      grain: 0.02,
      freq: 0.65,
      edge: 0.15,
      vignette: 0.22,
      cssContrast: 118,
      colorPreset: 'ig-clarendon',
      overlayEffect: 'none',
    },
  },
  {
    id: 'ig-juno',
    name: 'IG Juno',
    desc: 'Instagram: tons quentes vibrantes e contraste editorial para ação',
    badgeColor: '#f59e0b',
    config: {
      spotMode: 'fullcolor',
      slope: 1.2,
      intercept: -0.05,
      posterize: 1,
      simplify: 0,
      inkOutline: 0,
      grain: 0.02,
      freq: 0.6,
      edge: 0.2,
      vignette: 0.25,
      cssContrast: 115,
      colorPreset: 'ig-juno',
      overlayEffect: 'none',
    },
  },
  {
    id: 'ig-gingham',
    name: 'IG Gingham',
    desc: 'Instagram: filme lavado suave com névoa quente retrô',
    badgeColor: '#e2e8f0',
    config: {
      spotMode: 'fullcolor',
      slope: 0.92,
      intercept: 0.07,
      posterize: 1,
      simplify: 0,
      inkOutline: 0,
      grain: 0.05,
      freq: 0.72,
      edge: 0,
      vignette: 0.18,
      cssContrast: 96,
      colorPreset: 'ig-gingham',
      overlayEffect: 'none',
    },
  },
  {
    id: 'ig-lark',
    name: 'IG Lark',
    desc: 'Instagram: exposição aberta, verdes/azuis limpos e vermelhos suavizados',
    badgeColor: '#22c55e',
    config: {
      spotMode: 'fullcolor',
      slope: 1.08,
      intercept: 0.04,
      posterize: 1,
      simplify: 0,
      inkOutline: 0,
      grain: 0.02,
      freq: 0.6,
      edge: 0.1,
      vignette: 0.14,
      cssContrast: 106,
      colorPreset: 'ig-lark',
      overlayEffect: 'none',
    },
  },
  {
    id: 'ig-valencia',
    name: 'IG Valencia',
    desc: 'Instagram: dourado quente de fim de tarde e contraste amaciado',
    badgeColor: '#fbbf24',
    config: {
      spotMode: 'fullcolor',
      slope: 1.06,
      intercept: 0.02,
      posterize: 1,
      simplify: 0,
      inkOutline: 0,
      grain: 0.04,
      freq: 0.68,
      edge: 0.05,
      vignette: 0.3,
      cssContrast: 108,
      colorPreset: 'ig-valencia',
      overlayEffect: 'none',
    },
  },
  {
    id: 'ig-aden',
    name: 'IG Aden',
    desc: 'Instagram: pastel analógico discreto com sombras frias e baixíssimo grão',
    badgeColor: '#a78bfa',
    config: {
      spotMode: 'fullcolor',
      slope: 0.94,
      intercept: 0.05,
      posterize: 1,
      simplify: 0,
      inkOutline: 0,
      grain: 0.04,
      freq: 0.7,
      edge: 0,
      vignette: 0.2,
      cssContrast: 94,
      colorPreset: 'ig-aden',
      overlayEffect: 'none',
    },
  },
];

const ASPECT_PRESETS: Array<{
  id: OutputAspectRatio;
  label: string;
  platform: string;
  width: number;
  height: number;
}> = [
  { id: 'original', label: 'Original', platform: 'Livre', width: 0, height: 0 },
  { id: '9:16', label: '9:16', platform: 'Reels / TikTok / Shorts', width: 1080, height: 1920 },
  { id: '16:9', label: '16:9', platform: 'YouTube / Thumb', width: 1920, height: 1080 },
  { id: '1:1', label: '1:1', platform: 'Avatar / Feed', width: 1080, height: 1080 },
  { id: '4:5', label: '4:5', platform: 'Instagram Portrait', width: 1080, height: 1350 },
];

const STORAGE_KEY = 'graphic_style_workbench_custom_presets_v1';
const DEFAULT_PRESET_STORAGE_KEY = 'graphic_style_workbench_default_preset_v1';

function hexToRgbNorm(hex: string) {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full || '000000', 16);
  return {
    r: ((num >> 16) & 255) / 255,
    g: ((num >> 8) & 255) / 255,
    b: (num & 255) / 255,
  };
}

function buildDuotoneRampTables(shadowHex: string, highlightHex: string) {
  const s = hexToRgbNorm(shadowHex);
  const h = hexToRgbNorm(highlightHex);
  const stops = [0.0, 0.34, 0.72, 1.0];
  return {
    rVals: stops.map((t) => (s.r + (h.r - s.r) * Math.pow(t, 0.92)).toFixed(3)).join(' '),
    gVals: stops.map((t) => (s.g + (h.g - s.g) * Math.pow(t, 1.05)).toFixed(3)).join(' '),
    bVals: stops.map((t) => (s.b + (h.b - s.b) * Math.pow(t, 0.96)).toFixed(3)).join(' '),
  };
}

function buildDiscreteTable(steps: number) {
  if (steps <= 1) return '0 1';
  const arr: string[] = [];
  for (let i = 0; i < steps; i++) {
    arr.push((i / (steps - 1)).toFixed(3));
  }
  return arr.join(' ');
}

function getEdgeKernel(strength: number) {
  if (strength <= 0.01) return '0 0 0  0 1 0  0 0 0';
  const center = (1 + 4 * strength).toFixed(2);
  const side = (-strength).toFixed(2);
  return `0 ${side} 0  ${side} ${center} ${side}  0 ${side} 0`;
}

const DUAL_CAR_ALPHA_ROW = '2.90 -1.45 -1.45 -0.20 0';
const DUAL_LAMP_ALPHA_ROW = '-2.90 1.45 1.45 -0.20 0';
const ZERO_ALPHA_ROW = '0 0 0 0 0';

function buildChannelTintMatrix(hex: string, sourceChannel: 'red' | 'cyan'): string {
  const { r, g, b } = hexToRgbNorm(hex);
  const [w0, w1, w2] = sourceChannel === 'red' ? [0.55, 0.30, 0.15] : [0.15, 0.45, 0.40];
  const boost = 1.38;
  const row = (target: number) =>
    `${(w0 * target * boost).toFixed(3)} ${(w1 * target * boost).toFixed(3)} ${(w2 * target * boost).toFixed(3)} 0 0`;
  return `${row(r)}  ${row(g)}  ${row(b)}  0 0 0 1 0`;
}

function getSpotAlphaRow(mode: StyleConfig['spotMode']) {
  switch (mode) {
    case 'teal':
      return '-2.30 1.55 1.75 -0.32 0';
    case 'crimson':
      return '2.55 -1.45 -1.45 -0.32 0';
    case 'gold':
      return '1.45 1.35 -2.20 -0.35 0';
    default:
      return '0 0 0 0 0';
  }
}

function generateF1SampleDataURI(): string {
  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 720;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const roadGrad = ctx.createLinearGradient(0, 0, 960, 720);
  roadGrad.addColorStop(0, '#2a2c30');
  roadGrad.addColorStop(0.5, '#191a1d');
  roadGrad.addColorStop(1, '#101113');
  ctx.fillStyle = roadGrad;
  ctx.fillRect(0, 0, 960, 720);

  ctx.strokeStyle = 'rgba(8, 8, 10, 0.65)';
  ctx.lineWidth = 36;
  ctx.beginPath();
  ctx.arc(440, 410, 290, 0.2, Math.PI * 1.35);
  ctx.stroke();

  const smokeClouds = [
    { x: 180, y: 120, r: 170, a: 0.85 },
    { x: 310, y: 150, r: 190, a: 0.82 },
    { x: 240, y: 260, r: 165, a: 0.78 },
    { x: 360, y: 310, r: 150, a: 0.75 },
    { x: 660, y: 320, r: 95, a: 0.72 },
  ];
  smokeClouds.forEach((c) => {
    const g = ctx.createRadialGradient(c.x, c.y, c.r * 0.12, c.x, c.y, c.r);
    g.addColorStop(0, `rgba(242, 245, 248, ${c.a})`);
    g.addColorStop(0.55, `rgba(205, 212, 220, ${c.a * 0.65})`);
    g.addColorStop(1, 'rgba(180, 188, 196, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
    ctx.fill();
  });

  // Rear Wing & Petronas Teal
  ctx.fillStyle = '#0f1114';
  ctx.fillRect(425, 245, 185, 62);
  ctx.fillStyle = '#00d2be';
  ctx.fillRect(432, 254, 171, 24);
  ctx.fillStyle = '#090a0c';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText('PETRONAS', 470, 272);

  // Tires
  ctx.fillStyle = '#141518';
  ctx.beginPath();
  ctx.roundRect(320, 325, 86, 128, 18);
  ctx.roundRect(625, 325, 86, 128, 18);
  ctx.roundRect(285, 475, 84, 145, 20);
  ctx.roundRect(658, 475, 84, 145, 20);
  ctx.fill();

  // Chassis
  const bodyGrad = ctx.createLinearGradient(370, 370, 650, 560);
  bodyGrad.addColorStop(0, '#d4d8de');
  bodyGrad.addColorStop(0.45, '#7c828d');
  bodyGrad.addColorStop(1, '#1b1d21');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(445, 345);
  ctx.lineTo(585, 345);
  ctx.lineTo(645, 455);
  ctx.lineTo(548, 625);
  ctx.lineTo(478, 625);
  ctx.lineTo(382, 455);
  ctx.closePath();
  ctx.fill();

  // Teal Sidepods
  ctx.fillStyle = '#00d2be';
  ctx.beginPath();
  ctx.moveTo(395, 445);
  ctx.quadraticCurveTo(445, 430, 472, 495);
  ctx.lineTo(452, 505);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(632, 445);
  ctx.quadraticCurveTo(582, 430, 555, 495);
  ctx.lineTo(575, 505);
  ctx.closePath();
  ctx.fill();

  // Nose Cone + Crimson #44
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.moveTo(492, 415);
  ctx.lineTo(536, 415);
  ctx.lineTo(546, 635);
  ctx.lineTo(482, 635);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#e11d48';
  ctx.font = '900 28px sans-serif';
  ctx.fillText('44', 496, 488);

  // Helmet
  const helmGrad = ctx.createRadialGradient(508, 368, 6, 514, 376, 30);
  helmGrad.addColorStop(0, '#fef08a');
  helmGrad.addColorStop(0.55, '#eab308');
  helmGrad.addColorStop(1, '#b45309');
  ctx.fillStyle = helmGrad;
  ctx.beginPath();
  ctx.arc(514, 378, 26, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#18181b';
  ctx.beginPath();
  ctx.roundRect(496, 372, 36, 12, 5);
  ctx.fill();

  return canvas.toDataURL('image/png');
}

export default function GraphicStyleWorkbench({
  initialImage,
  defaultPresetName,
  onExportImage,
  exportButtonLabel,
  skipDownload = false,
  defaultAspectRatio,
  onGeneratePrompt,
  className = '',
}: GraphicStyleWorkbenchProps) {
  const reactId = useId().replace(/:/g, '');
  const filterId = `graphic-style-filter-${reactId}`;

  const [imageSrc, setImageSrc] = useState<string>(initialImage || '');
  const [imageLabel, setImageLabel] = useState<string>(
    initialImage
      ? 'Imagem personalizada carregada • Arraste ou cole (Ctrl+V) para trocar'
      : 'Cena vetorial F1 carregada • Arraste, clique ou cole (Ctrl+V) uma imagem'
  );
  const [defaultPreset, setDefaultPreset] = useState<string>(defaultPresetName || CURATED_PRESETS[0].name);
  const [activePresetName, setActivePresetName] = useState<string>(defaultPresetName || CURATED_PRESETS[0].name);
  const [config, setConfig] = useState<StyleConfig>(() => {
    const initialPreset =
      CURATED_PRESETS.find((p) => p.name === defaultPresetName) || CURATED_PRESETS[0];
    return {
      duotoneShadow: '#140826',
      duotoneHighlight: '#f7a8c4',
      exposure: 100,
      ...initialPreset.config,
    };
  });

  // Image framing (pan X/Y in % & zoom)
  const [panX, setPanX] = useState<number>(50);
  const [panY, setPanY] = useState<number>(50);
  const [zoom, setZoom] = useState<number>(1);
  const isPanningImgRef = useRef<boolean>(false);
  const panStartRef = useRef<{ x: number; y: number; startPanX: number; startPanY: number }>({
    x: 0,
    y: 0,
    startPanX: 50,
    startPanY: 50,
  });

  // Prompt textarea state for future AI generation integration
  const [promptText, setPromptText] = useState<string>('');
  const [isGeneratingPrompt, setIsGeneratingPrompt] = useState<boolean>(false);

  const [history, setHistory] = useState<StyleConfig[]>([]);
  const [viewMode, setViewMode] = useState<'side' | 'split'>('side');
  const [fitMode, setFitMode] = useState<'cover' | 'contain'>('cover');
  const [aspectRatio, setAspectRatio] = useState<OutputAspectRatio>(defaultAspectRatio || '9:16');

  useEffect(() => {
    if (defaultAspectRatio) {
      setAspectRatio(defaultAspectRatio);
    }
  }, [defaultAspectRatio]);
  const [showSafeZone, setShowSafeZone] = useState<boolean>(true);
  const [codeTab, setCodeTab] = useState<'full' | 'css' | 'json'>('full');
  const [centerView, setCenterView] = useState<'stage' | 'gallery' | 'code'>('stage');
  const [mobileSheetTab, setMobileSheetTab] = useState<'presets' | 'adjust' | 'frame' | 'prompt'>('presets');
  const [splitPct, setSplitPct] = useState<number>(50);
  const [isDraggingOver, setIsDraggingOver] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [copiedImg, setCopiedImg] = useState<boolean>(false);
  const [exportingPng, setExportingPng] = useState<boolean>(false);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);

  const [customPresets, setCustomPresets] = useState<Array<{ name: string; config: StyleConfig }>>([]);
  const [newPresetName, setNewPresetName] = useState<string>('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const splitContainerRef = useRef<HTMLDivElement | null>(null);
  const isDraggingSplitRef = useRef<boolean>(false);

  // Converte URL externa (copiada de um site) em DataURI seguro para evitar bloqueio de CORS ao baixar PNG
  const loadExternalImageUrl = async (url: string, sourceLabel: string) => {
    const cleanUrl = url.trim();
    if (!cleanUrl) return;
    setImageLabel(`Carregando imagem colada...`);
    setPanX(50);
    setPanY(50);
    setZoom(1);

    try {
      const response = await fetch(cleanUrl);
      const blob = await response.blob();
      if (blob.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (ev) => {
          if (typeof ev.target?.result === 'string') {
            setImageSrc(ev.target.result);
            setImageLabel(sourceLabel);
          }
        };
        reader.readAsDataURL(blob);
        return;
      }
    } catch {
      // Fallback direto para URL caso o servidor remoto bloqueie fetch CORS
    }

    setImageSrc(cleanUrl);
    setImageLabel(`${sourceLabel} (URL externa)`);
  };

  // Inicializa cena padrão, carrega presets + preset padrão salvo e ativa Ctrl+V global (arquivos, HTML <img> ou URLs)
  useEffect(() => {
    if (!initialImage) {
      setImageSrc(generateF1SampleDataURI());
    } else {
      setImageSrc(initialImage);
    }

    let loadedCustom: Array<{ name: string; config: StyleConfig }> = [];
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        loadedCustom = JSON.parse(raw);
        setCustomPresets(loadedCustom);
      }
    } catch {
      // Ignora erro de localStorage
    }

    try {
      const savedDefault = localStorage.getItem(DEFAULT_PRESET_STORAGE_KEY) || defaultPresetName;
      if (savedDefault) {
        const curatedMatch = CURATED_PRESETS.find((p) => p.name === savedDefault);
        const customMatch = loadedCustom.find((p) => p.name === savedDefault);
        const target = curatedMatch || customMatch;
        if (target) {
          setDefaultPreset(target.name);
          setActivePresetName(target.name);
          setConfig((prev) => ({
            ...prev,
            colorPreset: null,
            overlayEffect: 'none',
            exposure: 100,
            ...target.config,
          }));
        }
      }
    } catch {
      // Ignora erro de localStorage
    }

    const handlePaste = (e: ClipboardEvent) => {
      const activeTag = document.activeElement?.tagName.toLowerCase();
      if (activeTag === 'textarea' || activeTag === 'input') return;

      const clipboardData = e.clipboardData;
      if (!clipboardData) return;

      // 1. Imagem copiada diretamente (Botão direito -> "Copiar imagem" ou print)
      const items = clipboardData.items;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image/')) {
          const blob = items[i].getAsFile();
          if (blob) {
            e.preventDefault();
            const reader = new FileReader();
            reader.onload = (ev) => {
              if (typeof ev.target?.result === 'string') {
                setImageSrc(ev.target.result);
                setPanX(50);
                setPanY(50);
                setZoom(1);
                setImageLabel('Imagem colada da área de transferência (Ctrl+V)');
              }
            };
            reader.readAsDataURL(blob);
            return;
          }
        }
      }

      // 2. HTML copiado de uma página contendo <img src="...">
      const htmlData = clipboardData.getData('text/html');
      if (htmlData) {
        const match = htmlData.match(/<img[^>]+src=["']([^"']+)["']/i);
        if (match?.[1]) {
          e.preventDefault();
          void loadExternalImageUrl(match[1], 'Imagem copiada de página web (Ctrl+V)');
          return;
        }
      }

      // 3. URL direta de imagem ou data:image colada como texto
      const textData = clipboardData.getData('text/plain')?.trim();
      if (
        textData &&
        (textData.startsWith('data:image/') ||
          /^https?:\/\/.+\.(png|jpe?g|webp|gif|avif|svg)(\?.*)?$/i.test(textData))
      ) {
        e.preventDefault();
        void loadExternalImageUrl(textData, 'Imagem carregada via link colado (Ctrl+V)');
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [initialImage, defaultPresetName]);

  // Fecha menu de contexto customizado ao clicar fora
  useEffect(() => {
    if (!contextMenu) return;
    const closeMenu = () => setContextMenu(null);
    window.addEventListener('click', closeMenu);
    window.addEventListener('scroll', closeMenu, true);
    return () => {
      window.removeEventListener('click', closeMenu);
      window.removeEventListener('scroll', closeMenu, true);
    };
  }, [contextMenu]);

  const handlePasteFromClipboardButton = async () => {
    try {
      if (navigator.clipboard?.read) {
        const clipboardItems = await navigator.clipboard.read();
        for (const item of clipboardItems) {
          const imgType = item.types.find((t) => t.startsWith('image/'));
          if (imgType) {
            const blob = await item.getType(imgType);
            const reader = new FileReader();
            reader.onload = (ev) => {
              if (typeof ev.target?.result === 'string') {
                setImageSrc(ev.target.result);
                setPanX(50);
                setPanY(50);
                setZoom(1);
                setImageLabel('Imagem colada da área de transferência');
              }
            };
            reader.readAsDataURL(blob);
            return;
          }
        }
      }
      if (navigator.clipboard?.readText) {
        const text = (await navigator.clipboard.readText()).trim();
        if (text.startsWith('http://') || text.startsWith('https://') || text.startsWith('data:image/')) {
          await loadExternalImageUrl(text, 'Imagem carregada da área de transferência');
          return;
        }
      }
      setImageLabel('Use Ctrl+V (ou Cmd+V) na página após clicar com botão direito → "Copiar imagem"');
    } catch {
      setImageLabel('Permissão bloqueada pelo navegador — pressione Ctrl+V diretamente na tela!');
    }
  };

  const handleSetDefaultPreset = (presetName: string) => {
    const cleanName = presetName.replace(/\*$/, '');
    setDefaultPreset(cleanName);
    try {
      localStorage.setItem(DEFAULT_PRESET_STORAGE_KEY, cleanName);
    } catch {
      // Ignora erro
    }
  };

  const updateConfig = (patch: Partial<StyleConfig>) => {
    setConfig((prev) => {
      setHistory((h) => [...h.slice(-19), prev]);
      return { ...prev, ...patch };
    });
    setActivePresetName((prev) => (prev.endsWith('*') ? prev : `${prev}*`));
  };

  const handleUndo = () => {
    setHistory((h) => {
      if (h.length === 0) return h;
      const previous = h[h.length - 1];
      setConfig(previous);
      return h.slice(0, -1);
    });
  };

  const applyPreset = (name: string, presetConfig: StyleConfig) => {
    setHistory((h) => [...h.slice(-19), config]);
    setActivePresetName(name);
    setConfig((prev) => ({
      ...prev,
      colorPreset: null,
      overlayEffect: 'none',
      exposure: 100,
      ...presetConfig,
      duotoneShadow: presetConfig.duotoneShadow || prev.duotoneShadow || '#140826',
      duotoneHighlight: presetConfig.duotoneHighlight || prev.duotoneHighlight || '#f7a8c4',
    }));
  };

  const handleFile = (file?: File | null) => {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (typeof ev.target?.result === 'string') {
        setImageSrc(ev.target.result);
        setPanX(50);
        setPanY(50);
        setZoom(1);
        setImageLabel(`Imagem ativa: ${file.name} (${Math.round(file.size / 1024)} KB)`);
      }
    };
    reader.readAsDataURL(file);
  };

  // Matriz de cores dinâmica para o modo fullcolor
  const colorShiftMatrix = useMemo(() => {
    const cp = config.colorPreset;
    if (
      cp === 'vectorduotone' ||
      cp === 'thermal' ||
      cp === 'blueprint' ||
      cp === 'gameboy' ||
      cp === 'woodcut'
    ) {
      return '0.30 0.59 0.11 0 0  0.30 0.59 0.11 0 0  0.30 0.59 0.11 0 0  0 0 0 1 0';
    }
    if (cp === 'tealorange') {
      return '1.22 0.12 -0.14 0 0.02  0.04 1.04 0.04 0 0  -0.16 0.14 1.24 0 0.03  0 0 0 1 0';
    }
    if (cp === 'celcartoon') {
      return '1.28 0.08 -0.06 0 0.02  0.04 1.12 -0.04 0 0  -0.06 -0.04 0.96 0 -0.02  0 0 0 1 0';
    }
    if (cp === 'moebius') {
      return '1.08 0.12 -0.05 0 0.04  0.04 1.02 0.08 0 0.03  -0.06 0.14 1.15 0 0.06  0 0 0 1 0';
    }
    if (cp === 'cyberpunk') {
      return '1.15 -0.20 0.35 0 0.02  -0.15 1.10 0.35 0 0  0.35 0.25 1.30 0 0.08  0 0 0 1 0';
    }
    if (cp === 'risograph') {
      return '1.12 0.22 0.05 0 0.05  0.15 0.98 0.04 0 0.03  0.02 0.12 0.78 0 0.01  0 0 0 1 0';
    }
    if (cp === 'ig-clarendon') {
      return '1.08 -0.02 0.02 0 0  0.02 1.10 0.04 0 0.01  0.02 0.06 1.18 0 0.03  0 0 0 1 0';
    }
    if (cp === 'ig-juno') {
      return '1.18 0.06 -0.04 0 0.02  0.06 1.10 -0.02 0 0.01  -0.06 0.02 0.98 0 0  0 0 0 1 0';
    }
    if (cp === 'ig-gingham') {
      return '0.96 0.06 0.04 0 0.04  0.04 0.96 0.04 0 0.04  0.04 0.04 0.92 0 0.05  0 0 0 1 0';
    }
    if (cp === 'ig-lark') {
      return '0.98 0.04 0.02 0 0.03  0.02 1.10 0.04 0 0.02  0.02 0.06 1.12 0 0.02  0 0 0 1 0';
    }
    if (cp === 'ig-valencia') {
      return '1.14 0.08 -0.02 0 0.03  0.04 1.06 0.02 0 0.02  -0.04 0.02 0.88 0 0.01  0 0 0 1 0';
    }
    if (cp === 'ig-aden') {
      return '0.95 0.08 0.04 0 0.03  0.04 0.96 0.06 0 0.03  0.06 0.08 1.02 0 0.05  0 0 0 1 0';
    }
    return '1.15 0 0 0 0  0 1.15 0 0 0  0 0 1.15 0 0  0 0 0 1 0';
  }, [config.colorPreset]);

  const duotoneRamp = useMemo(
    () =>
      buildDuotoneRampTables(
        config.duotoneShadow || '#140826',
        config.duotoneHighlight || '#f7a8c4'
      ),
    [config.duotoneShadow, config.duotoneHighlight]
  );

  // Exportação de código pronto para copiar
  const exportCodeString = useMemo(() => {
    if (codeTab === 'json') {
      return JSON.stringify({ name: activePresetName, ...config }, null, 2);
    }

    const cssSnippet = `.styled-graphic-card {
  position: relative;
  display: inline-block;
  overflow: hidden;
  background: #09090b;
}

.styled-graphic-card img {
  display: block;
  width: 100%;
  height: auto;
  filter: url(#graphic-style-filter) contrast(${config.cssContrast}%);
}

.styled-graphic-card::after {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: radial-gradient(circle at 50% 48%, transparent 42%, rgba(0, 0, 0, ${config.vignette.toFixed(2)}) 100%);
}`;

    if (codeTab === 'css') return cssSnippet;

    const edgeKernel = getEdgeKernel(config.edge);
    const spotRow = getSpotAlphaRow(config.spotMode);
    const morphRad = (config.simplify * 0.65).toFixed(2);
    const blurStd = (config.simplify * 0.55).toFixed(2);
    const inkSlope = ((config.inkOutline / 100) * 2.4).toFixed(2);

    return `<!-- Preset: ${activePresetName} -->
<div class="styled-graphic-card">
  <img src="/sua-imagem.jpg" alt="${activePresetName}" />
</div>

<svg width="0" height="0" style="position: absolute;" aria-hidden="true">
  <defs>
    <filter id="graphic-style-filter" color-interpolation-filters="sRGB">
      <feMorphology operator="dilate" radius="${morphRad}" in="SourceGraphic" result="morphed" />
      <feGaussianBlur stdDeviation="${blurStd}" in="morphed" result="smoothed" />
      <feConvolveMatrix order="3" kernelMatrix="${edgeKernel}" preserveAlpha="true" in="smoothed" result="edged" />
      ${
        config.spotMode === 'fullcolor'
          ? `<feColorMatrix type="matrix" in="edged" result="shifted" values="${colorShiftMatrix}" />`
          : `<feColorMatrix type="saturate" values="0" in="edged" result="gray" />
      <feComponentTransfer in="gray" result="base-tone">
        <feFuncR type="linear" slope="${config.slope.toFixed(2)}" intercept="${config.intercept.toFixed(2)}" />
        <feFuncG type="linear" slope="${config.slope.toFixed(2)}" intercept="${config.intercept.toFixed(2)}" />
        <feFuncB type="linear" slope="${config.slope.toFixed(2)}" intercept="${config.intercept.toFixed(2)}" />
      </feComponentTransfer>`
      }
      ${
        config.posterize > 1
          ? `<feComponentTransfer in="${config.spotMode === 'fullcolor' ? 'shifted' : 'base-tone'}" result="posterized">
        <feFuncR type="discrete" tableValues="${buildDiscreteTable(config.posterize)}" />
        <feFuncG type="discrete" tableValues="${buildDiscreteTable(config.posterize)}" />
        <feFuncB type="discrete" tableValues="${buildDiscreteTable(config.posterize)}" />
      </feComponentTransfer>`
          : ''
      }
      <feTurbulence type="fractalNoise" baseFrequency="${config.freq.toFixed(2)}" numOctaves="2" seed="14" result="noise" />
      <feColorMatrix type="matrix" in="noise" result="soft-noise" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 ${config.grain.toFixed(2)} 0" />
      <feBlend mode="multiply" in="${config.posterize > 1 ? 'posterized' : config.spotMode === 'fullcolor' ? 'shifted' : 'base-tone'}" in2="soft-noise" result="textured" />
      ${
        config.spotMode === 'dual-recolor'
          ? `<feColorMatrix type="matrix" in="edged" result="dual-car-mask" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ${config.recolorCarEnabled !== false ? DUAL_CAR_ALPHA_ROW : ZERO_ALPHA_ROW}" />
      <feColorMatrix type="matrix" in="edged" result="dual-car-tinted" values="${buildChannelTintMatrix(config.recolorCarHex || '#F5C518', 'red')}" />
      <feComposite operator="in" in="dual-car-tinted" in2="dual-car-mask" result="dual-car-layer" />
      <feBlend mode="normal" in="dual-car-layer" in2="textured" result="dual-car-composited" />
      <feColorMatrix type="matrix" in="edged" result="dual-lamp-mask" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ${config.recolorLampEnabled !== false ? DUAL_LAMP_ALPHA_ROW : ZERO_ALPHA_ROW}" />
      <feColorMatrix type="matrix" in="edged" result="dual-lamp-tinted" values="${buildChannelTintMatrix(config.recolorLampHex || '#DCEEFF', 'cyan')}" />
      <feComposite operator="in" in="dual-lamp-tinted" in2="dual-lamp-mask" result="dual-lamp-layer" />
      <feBlend mode="normal" in="dual-lamp-layer" in2="dual-car-composited" result="composited" />`
          : config.spotMode !== 'none' && config.spotMode !== 'fullcolor'
            ? `<feColorMatrix type="matrix" in="edged" result="spot-mask" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ${spotRow}" />
      <feColorMatrix type="saturate" values="1.45" in="edged" result="vivid" />
      <feComposite operator="in" in="vivid" in2="spot-mask" result="spot-color" />
      <feBlend mode="normal" in="spot-color" in2="textured" result="composited" />`
            : ''
      }
      ${
        config.inkOutline > 0
          ? `<feConvolveMatrix order="3" kernelMatrix="-1 -1 -1  -1 8 -1  -1 -1 -1" preserveAlpha="true" in="smoothed" result="raw-edges" />
      <feColorMatrix type="luminanceToAlpha" in="raw-edges" result="edge-lum" />
      <feComponentTransfer in="edge-lum" result="ink-mask">
        <feFuncA type="linear" slope="${inkSlope}" intercept="-0.06" />
      </feComponentTransfer>
      <feFlood flood-color="#08080a" flood-opacity="1" result="ink-color" />
      <feComposite operator="in" in="ink-color" in2="ink-mask" result="ink-lines" />
      <feBlend mode="multiply" in="ink-lines" in2="${
        config.spotMode !== 'none' && config.spotMode !== 'fullcolor' ? 'composited' : 'textured'
      }" />`
          : ''
      }
    </filter>
  </defs>
</svg>

<style>
${cssSnippet}
</style>`;
  }, [activePresetName, codeTab, colorShiftMatrix, config]);

  const handleCopyCode = () => {
    const ta = document.createElement('textarea');
    ta.value = exportCodeString;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } finally {
      document.body.removeChild(ta);
    }
  };

  // Renderiza a imagem estilizada em um Canvas offscreen respeitando filtro, proporção, zoom, pan e vinheta
  const renderStyledCanvas = (): Promise<HTMLCanvasElement | null> => {
    return new Promise((resolve) => {
      if (!imageSrc) {
        resolve(null);
        return;
      }
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const srcW = img.naturalWidth || 960;
        const srcH = img.naturalHeight || 720;
        const targetPreset = ASPECT_PRESETS.find((a) => a.id === aspectRatio) || ASPECT_PRESETS[0];

        const canvas = document.createElement('canvas');
        canvas.width = targetPreset.width || srcW;
        canvas.height = targetPreset.height || srcH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }

        const isOriginalMode = activePresetName === 'Original';
        const exposureVal = config.exposure ?? 100;
        const baseFilter = isOriginalMode
          ? 'none'
          : `brightness(${exposureVal}%) url(#${filterId}) contrast(${config.cssContrast}%)`;
        const normX = panX / 100;
        const normY = panY / 100;

        if (targetPreset.id === 'original') {
          const drawW = canvas.width * zoom;
          const drawH = canvas.height * zoom;
          const offsetX = (canvas.width - drawW) * normX;
          const offsetY = (canvas.height - drawH) * normY;
          ctx.filter = baseFilter;
          ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
          ctx.filter = 'none';
        } else if (fitMode === 'cover') {
          const scale = Math.max(canvas.width / srcW, canvas.height / srcH) * zoom;
          const drawW = srcW * scale;
          const drawH = srcH * scale;
          const offsetX = (canvas.width - drawW) * normX;
          const offsetY = (canvas.height - drawH) * normY;

          ctx.filter = baseFilter;
          ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
          ctx.filter = 'none';
        } else {
          const bgScale = Math.max(canvas.width / srcW, canvas.height / srcH) * 1.1;
          const bgW = srcW * bgScale;
          const bgH = srcH * bgScale;
          ctx.filter = `blur(28px) brightness(35%) url(#${filterId})`;
          ctx.drawImage(img, (canvas.width - bgW) / 2, (canvas.height - bgH) / 2, bgW, bgH);

          const fgScale = Math.min(canvas.width / srcW, canvas.height / srcH) * zoom;
          const fgW = srcW * fgScale;
          const fgH = srcH * fgScale;
          const offsetX = (canvas.width - fgW) * normX;
          const offsetY = (canvas.height - fgH) * normY;
          ctx.filter = baseFilter;
          ctx.drawImage(img, offsetX, offsetY, fgW, fgH);
          ctx.filter = 'none';
        }

        if (!isOriginalMode && config.vignette > 0) {
          const cx = canvas.width * 0.5;
          const cy = canvas.height * 0.48;
          const maxR = Math.hypot(cx, cy);
          const grad = ctx.createRadialGradient(cx, cy, maxR * 0.42, cx, cy, maxR);
          grad.addColorStop(0, 'rgba(0,0,0,0)');
          grad.addColorStop(1, `rgba(0,0,0,${config.vignette.toFixed(2)})`);
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }

        resolve(canvas);
      };
      img.onerror = () => resolve(null);
      img.src = imageSrc;
    });
  };

  // Salva o estado atual como um preset personalizado no localStorage
  const handleSaveCustomPreset = () => {
    const rawName = newPresetName.trim();
    const presetName = rawName || `Custom #${customPresets.length + 1}`;
    const snapshot: StyleConfig = {
      ...config,
      duotoneShadow: config.duotoneShadow || '#140826',
      duotoneHighlight: config.duotoneHighlight || '#f7a8c4',
      recolorCarHex: config.recolorCarHex || '#F5C518',
      recolorLampHex: config.recolorLampHex || '#DCEEFF',
      recolorCarEnabled: config.recolorCarEnabled ?? true,
      recolorLampEnabled: config.recolorLampEnabled ?? true,
    };

    const existingIdx = customPresets.findIndex(
      (p) => p.name.toLowerCase() === presetName.toLowerCase()
    );
    const updated = [...customPresets];
    if (existingIdx >= 0) {
      updated[existingIdx] = { name: presetName, config: snapshot };
    } else {
      updated.push({ name: presetName, config: snapshot });
    }

    setCustomPresets(updated);
    setActivePresetName(presetName);
    setNewPresetName('');
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignora erro de quota
    }
  };

  // Copia a imagem já renderizada/estilizada para a área de transferência do sistema (ClipboardItem PNG)
  const handleCopyRenderedImage = async () => {
    if (!imageSrc) return;
    setExportingPng(true);
    try {
      const canvas = await renderStyledCanvas();
      if (!canvas) {
        setExportingPng(false);
        return;
      }

      if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
        const blobPromise = new Promise<Blob>((resolve, reject) => {
          canvas.toBlob((blob) => {
            if (blob) resolve(blob);
            else reject(new Error('Falha ao gerar PNG'));
          }, 'image/png');
        });
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blobPromise })]);
        setCopiedImg(true);
        setImageLabel('Imagem renderizada copiada! Cole (Ctrl+V) em qualquer editor, WhatsApp ou site');
        setTimeout(() => setCopiedImg(false), 2200);
      } else {
        setImageLabel('Seu navegador não suporta copiar imagem direta — use o botão PNG para baixar');
      }
    } catch {
      setImageLabel('Não foi possível copiar direto (permissão/HTTPS) — use o botão PNG para baixar');
    } finally {
      setExportingPng(false);
      setContextMenu(null);
    }
  };

  // Exporta a imagem estilizada como PNG real via Canvas respeitando a proporção (9:16, 16:9, 1:1, 4:5 ou Original)
  const handleDownloadPng = async () => {
    if (!imageSrc) return;
    setExportingPng(true);
    try {
      const canvas = await renderStyledCanvas();
      if (!canvas) return;

      const dataUrl = canvas.toDataURL('image/png');
      if (onExportImage) {
        onExportImage(dataUrl, activePresetName);
      }

      if (!skipDownload) {
        const ratioSlug = aspectRatio === 'original' ? 'orig' : aspectRatio.replace(':', 'x');
        const link = document.createElement('a');
        link.download = `${activePresetName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${ratioSlug}.png`;
        link.href = dataUrl;
        link.click();
      }
    } finally {
      setExportingPng(false);
      setContextMenu(null);
    }
  };

  const handleDeleteCustomPreset = (idx: number) => {
    const updated = customPresets.filter((_, i) => i !== idx);
    setCustomPresets(updated);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignora erro
    }
  };

  const updateSplitFromClientX = (clientX: number) => {
    if (!splitContainerRef.current) return;
    const rect = splitContainerRef.current.getBoundingClientRect();
    const relX = Math.max(0, Math.min(clientX - rect.left, rect.width));
    setSplitPct((relX / rect.width) * 100);
  };

  const isOriginalPreset = activePresetName === 'Original';

  const filteredImgStyle: React.CSSProperties = isOriginalPreset
    ? {}
    : {
        filter: `brightness(${config.exposure ?? 100}%) url(#${filterId}) contrast(${config.cssContrast}%)`,
      };

  const framingImgStyle: React.CSSProperties = {
    objectPosition: `${panX}% ${panY}%`,
    transform: `scale(${zoom})`,
    transformOrigin: `${panX}% ${panY}%`,
  };

  const handleStartImagePan = (clientX: number, clientY: number) => {
    isPanningImgRef.current = true;
    panStartRef.current = { x: clientX, y: clientY, startPanX: panX, startPanY: panY };
  };

  const handleMoveImagePan = (clientX: number, clientY: number) => {
    if (!isPanningImgRef.current) return;
    const dx = clientX - panStartRef.current.x;
    const dy = clientY - panStartRef.current.y;
    const nextX = Math.max(0, Math.min(100, Math.round(panStartRef.current.startPanX - dx * 0.25)));
    const nextY = Math.max(0, Math.min(100, Math.round(panStartRef.current.startPanY - dy * 0.25)));
    setPanX(nextX);
    setPanY(nextY);
  };

  const handleEndImagePan = () => {
    isPanningImgRef.current = false;
  };

  const handleInjectPresetIntoPrompt = () => {
    const matched = CURATED_PRESETS.find((p) => p.name === activePresetName.replace(/\*$/, ''));
    const styleDesc = matched
      ? `${matched.name} (${matched.desc})`
      : `estilo gráfico ${activePresetName.replace(/\*$/, '')}`;
    setPromptText((prev) => {
      const base = prev.trim();
      return base ? `${base}, no estilo ${styleDesc}` : `Retrato dramático em ${styleDesc}, enquadramento ${aspectRatio}`;
    });
  };

  const handleTriggerPromptAction = async () => {
    if (!promptText.trim() || !onGeneratePrompt) return;
    setIsGeneratingPrompt(true);
    try {
      const matched = CURATED_PRESETS.find((p) => p.name === activePresetName.replace(/\*$/, '')) || null;
      await onGeneratePrompt(promptText.trim(), aspectRatio, matched);
    } finally {
      setIsGeneratingPrompt(false);
    }
  };

  const vignetteStyle: React.CSSProperties = isOriginalPreset
    ? {}
    : {
        background: `radial-gradient(circle at 50% 48%, transparent 42%, rgba(0, 0, 0, ${config.vignette.toFixed(2)}) 100%)`,
      };

  const extraOverlayStyle: React.CSSProperties = useMemo(() => {
    if (config.overlayEffect === 'scanlines') {
      return {
        backgroundImage:
          'repeating-linear-gradient(to bottom, rgba(0,0,0,0) 0px, rgba(0,0,0,0) 2px, rgba(0,0,0,0.28) 3px, rgba(0,0,0,0.28) 4px)',
      };
    }
    if (config.overlayEffect === 'screentone') {
      return {
        backgroundImage: 'radial-gradient(rgba(0,0,0,0.34) 1px, transparent 1px)',
        backgroundSize: '4px 4px',
      };
    }
    if (config.overlayEffect === 'paper') {
      return {
        backgroundColor: 'rgba(245, 224, 185, 0.14)',
        mixBlendMode: 'multiply',
      };
    }
    if (config.overlayEffect === 'synthwave-beams') {
      return {
        backgroundImage:
          'repeating-linear-gradient(-32deg, transparent 0px, transparent 44px, rgba(244,143,177,0.16) 46px, rgba(255,255,255,0.52) 52px, rgba(244,143,177,0.16) 58px, transparent 60px, transparent 118px)',
        mixBlendMode: 'screen',
      };
    }
    return {};
  }, [config.overlayEffect]);

  const imgFitClass = fitMode === 'contain' ? 'object-contain' : 'object-cover';

  const stageAspectStyle: React.CSSProperties = useMemo(() => {
    switch (aspectRatio) {
      case '9:16':
        return { aspectRatio: '9 / 16' };
      case '16:9':
        return { aspectRatio: '16 / 9' };
      case '1:1':
        return { aspectRatio: '1 / 1' };
      case '4:5':
        return { aspectRatio: '4 / 5' };
      default:
        return {};
    }
  }, [aspectRatio]);

  return (
    <div
      className={`min-h-screen lg:h-screen lg:overflow-hidden flex flex-col bg-[#09090b] text-zinc-100 antialiased selection:bg-teal-500/30 selection:text-teal-200 ${className}`}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />

      {/* Motor SVG Filter oculto com ID único por instância */}
      <svg width="0" height="0" style={{ position: 'absolute', pointerEvents: 'none' }} aria-hidden="true">
        <defs>
          <filter id={filterId} colorInterpolationFilters="sRGB" x="-5%" y="-5%" width="110%" height="110%">
            <feMorphology operator="dilate" radius={(config.simplify * 0.65).toFixed(2)} in="SourceGraphic" result="morphed" />
            <feGaussianBlur stdDeviation={(config.simplify * 0.55).toFixed(2)} in="morphed" result="smoothed" />
            <feConvolveMatrix
              order={3}
              kernelMatrix={getEdgeKernel(config.edge)}
              preserveAlpha="true"
              in="smoothed"
              result="edged"
            />

            {/* Pipeline A: P&B Alto Contraste */}
            <feColorMatrix type="saturate" values="0" in="edged" result="gray" />
            <feComponentTransfer in="gray" result="bw-contrast">
              <feFuncR type="linear" slope={config.slope} intercept={config.intercept} />
              <feFuncG type="linear" slope={config.slope} intercept={config.intercept} />
              <feFuncB type="linear" slope={config.slope} intercept={config.intercept} />
            </feComponentTransfer>

            {/* Pipeline B: Paleta Estilizada / Duotone */}
            <feColorMatrix type="matrix" in="edged" result="shifted-color" values={colorShiftMatrix} />
            <feComponentTransfer in="shifted-color" result="mapped-color">
              {config.colorPreset === 'vectorduotone' ? (
                <>
                  <feFuncR type="table" tableValues={duotoneRamp.rVals} />
                  <feFuncG type="table" tableValues={duotoneRamp.gVals} />
                  <feFuncB type="table" tableValues={duotoneRamp.bVals} />
                </>
              ) : config.colorPreset === 'blueprint' ? (
                <>
                  <feFuncR type="table" tableValues="0.03 0.06 0.14 0.72 0.96" />
                  <feFuncG type="table" tableValues="0.11 0.24 0.52 0.88 0.99" />
                  <feFuncB type="table" tableValues="0.28 0.54 0.86 0.98 1.00" />
                </>
              ) : config.colorPreset === 'gameboy' ? (
                <>
                  <feFuncR type="table" tableValues="0.06 0.19 0.55 0.61" />
                  <feFuncG type="table" tableValues="0.22 0.38 0.67 0.74" />
                  <feFuncB type="table" tableValues="0.06 0.19 0.06 0.06" />
                </>
              ) : config.colorPreset === 'woodcut' ? (
                <>
                  <feFuncR type="table" tableValues="0.07 0.14 0.88 0.97" />
                  <feFuncG type="table" tableValues="0.04 0.08 0.78 0.92" />
                  <feFuncB type="table" tableValues="0.03 0.05 0.62 0.82" />
                </>
              ) : config.colorPreset === 'cyberpunk' ? (
                <>
                  <feFuncR type="table" tableValues="0.08 0.35 0.95 1.0" />
                  <feFuncG type="table" tableValues="0.02 0.18 0.85 1.0" />
                  <feFuncB type="table" tableValues="0.22 0.65 0.98 1.0" />
                </>
              ) : config.colorPreset === 'thermal' ? (
                <>
                  <feFuncR type="table" tableValues="0.04 0.55 0.96 1.0 1.0" />
                  <feFuncG type="table" tableValues="0.01 0.06 0.42 0.88 1.0" />
                  <feFuncB type="table" tableValues="0.06 0.18 0.04 0.12 0.75" />
                </>
              ) : (
                <>
                  <feFuncR type="linear" slope={config.slope} intercept={config.intercept} />
                  <feFuncG type="linear" slope={config.slope} intercept={config.intercept} />
                  <feFuncB type="linear" slope={config.slope} intercept={config.intercept} />
                </>
              )}
            </feComponentTransfer>

            <feComponentTransfer in="mapped-color" result="gated-color">
              <feFuncA type="linear" slope={0} intercept={config.spotMode === 'fullcolor' ? 1 : 0} />
            </feComponentTransfer>
            <feComposite operator="over" in="gated-color" in2="bw-contrast" result="style-base" />

            {/* Posterização Cel-Shade */}
            <feComponentTransfer in="style-base" result="posterized">
              {config.posterize > 1 ? (
                <>
                  <feFuncR type="discrete" tableValues={buildDiscreteTable(config.posterize)} />
                  <feFuncG type="discrete" tableValues={buildDiscreteTable(config.posterize)} />
                  <feFuncB type="discrete" tableValues={buildDiscreteTable(config.posterize)} />
                </>
              ) : (
                <>
                  <feFuncR type="identity" />
                  <feFuncG type="identity" />
                  <feFuncB type="identity" />
                </>
              )}
            </feComponentTransfer>

            {/* Grão Papel / Nanquim */}
            <feTurbulence type="fractalNoise" baseFrequency={config.freq} numOctaves={2} seed={14} result="raw-noise" />
            <feColorMatrix
              type="matrix"
              in="raw-noise"
              result="soft-noise"
              values={`0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 ${config.grain.toFixed(2)} 0`}
            />
            <feBlend mode="multiply" in="posterized" in2="soft-noise" result="textured-base" />

            {/* Spot Color Seletivo */}
            <feColorMatrix
              type="matrix"
              in="edged"
              result="spot-alpha-mask"
              values={`0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ${getSpotAlphaRow(config.spotMode)}`}
            />
            <feColorMatrix type="saturate" values="1.45" in="edged" result="vivid-src" />
            <feComposite operator="in" in="vivid-src" in2="spot-alpha-mask" result="isolated-spot" />
            <feBlend mode="normal" in="isolated-spot" in2="textured-base" result="composited-output" />

            {/* Recolor Dual-Channel (Canal A: Carro Vermelho / Canal B: Lâmpadas Ciano) */}
            <feColorMatrix
              type="matrix"
              in="edged"
              result="dual-car-mask"
              values={`0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ${
                config.spotMode === 'dual-recolor' && config.recolorCarEnabled !== false
                  ? DUAL_CAR_ALPHA_ROW
                  : ZERO_ALPHA_ROW
              }`}
            />
            <feColorMatrix
              type="matrix"
              in="edged"
              result="dual-car-tinted"
              values={buildChannelTintMatrix(config.recolorCarHex || '#F5C518', 'red')}
            />
            <feComposite operator="in" in="dual-car-tinted" in2="dual-car-mask" result="dual-car-layer" />
            <feBlend mode="normal" in="dual-car-layer" in2="composited-output" result="dual-car-composited" />

            <feColorMatrix
              type="matrix"
              in="edged"
              result="dual-lamp-mask"
              values={`0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ${
                config.spotMode === 'dual-recolor' && config.recolorLampEnabled !== false
                  ? DUAL_LAMP_ALPHA_ROW
                  : ZERO_ALPHA_ROW
              }`}
            />
            <feColorMatrix
              type="matrix"
              in="edged"
              result="dual-lamp-tinted"
              values={buildChannelTintMatrix(config.recolorLampHex || '#DCEEFF', 'cyan')}
            />
            <feComposite operator="in" in="dual-lamp-tinted" in2="dual-lamp-mask" result="dual-lamp-layer" />
            <feBlend mode="normal" in="dual-lamp-layer" in2="dual-car-composited" result="dual-composited-output" />

            {/* Passe de Contorno Cartoon */}
            <feConvolveMatrix
              order={3}
              kernelMatrix="-1 -1 -1  -1 8 -1  -1 -1 -1"
              preserveAlpha={true}
              in="smoothed"
              result="raw-ink-edges"
            />
            <feColorMatrix type="luminanceToAlpha" in="raw-ink-edges" result="ink-edge-lum" />
            <feComponentTransfer in="ink-edge-lum" result="ink-mask">
              <feFuncA type="linear" slope={(config.inkOutline / 100) * 2.4} intercept={-0.06} />
            </feComponentTransfer>
            <feFlood floodColor="#08080a" floodOpacity={1} result="ink-black" />
            <feComposite operator="in" in="ink-black" in2="ink-mask" result="ink-lines" />
            <feBlend mode="multiply" in="ink-lines" in2="dual-composited-output" />
          </filter>
        </defs>
      </svg>

      {/* Compact Top Studio Toolbar */}
      <header className="shrink-0 bg-[#121215] border-b border-[#27272a] px-3 sm:px-4 py-2 sm:py-2.5">
        <div className="max-w-[1800px] mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-teal-500/15 text-teal-300 border border-teal-500/30 shrink-0">
              NEXT.JS
            </span>
            <h1 className="text-xs sm:text-base font-bold tracking-tight text-white truncate">
              Graphic Style Workbench
            </h1>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDraggingOver(true);
              }}
              onDragLeave={() => setIsDraggingOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDraggingOver(false);
                handleFile(e.dataTransfer.files?.[0]);
              }}
              className="hidden 2xl:inline-flex items-center gap-2 px-3 py-1 rounded-lg border border-dashed border-zinc-700 hover:border-teal-400/70 bg-[#09090b] text-[11px] text-zinc-400 truncate max-w-sm transition"
              title={imageLabel}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-teal-400 shrink-0" />
              <span className="truncate">{imageLabel}</span>
            </button>
          </div>

          {/* Format / Aspect Ratio Selector for Reels, TikTok, YouTube */}
          <div className="flex items-center gap-1.5 w-full sm:w-auto justify-between sm:justify-end overflow-x-auto pb-0.5 sm:pb-0">
            <div className="inline-flex items-center rounded-lg bg-[#09090b] p-0.5 border border-[#27272a] shrink-0">
              {ASPECT_PRESETS.map((fmt) => (
                <button
                  key={fmt.id}
                  type="button"
                  onClick={() => setAspectRatio(fmt.id)}
                  title={fmt.platform}
                  className={`px-2 py-1.5 sm:py-1 rounded-md text-[11px] font-mono transition ${
                    aspectRatio === fmt.id
                      ? 'font-bold bg-teal-500/20 text-teal-300 border border-teal-500/40'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {fmt.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-lg bg-teal-500 hover:bg-teal-400 active:scale-95 text-zinc-950 font-semibold text-xs transition"
              >
                <span>Upload</span>
              </button>

              <button
                type="button"
                onClick={handlePasteFromClipboardButton}
                title="Colar imagem copiada de qualquer site (Ctrl+V)"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#18181c] hover:bg-zinc-800 border border-[#27272a] text-xs font-medium text-zinc-200 transition"
              >
                <span>Colar</span>
              </button>

              {aspectRatio === '9:16' && (
                <button
                  type="button"
                  onClick={() => setShowSafeZone((s) => !s)}
                  title="Exibe limites de interface do Reels, TikTok e YouTube Shorts"
                  className={`px-2 py-1.5 rounded-lg border text-[11px] font-medium transition ${
                    showSafeZone
                      ? 'border-amber-500/50 bg-amber-500/10 text-amber-300'
                      : 'border-[#27272a] bg-[#18181c] text-zinc-400 hover:text-white'
                  }`}
                >
                  Safe
                </button>
              )}

              <button
                type="button"
                onClick={handleCopyRenderedImage}
                disabled={exportingPng}
                title="Copiar a imagem já renderizada com o filtro para colar (Ctrl+V) em outro app ou site"
                className={`inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-lg border text-xs font-semibold transition active:scale-95 disabled:opacity-50 ${
                  copiedImg
                    ? 'bg-teal-500/20 border-teal-400 text-teal-200'
                    : 'bg-zinc-800 hover:bg-zinc-700 border-zinc-700 text-teal-300'
                }`}
              >
                <span>{copiedImg ? 'Copiada!' : 'Copiar Img'}</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadPng}
                disabled={exportingPng}
                className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 active:scale-95 border border-zinc-700 text-xs font-semibold text-white transition disabled:opacity-50"
              >
                <span>
                  {exportingPng
                    ? '...'
                    : exportButtonLabel || `PNG${aspectRatio === 'original' ? '' : ` ${aspectRatio}`}`}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setImageSrc(generateF1SampleDataURI());
                  setPanX(50);
                  setPanY(50);
                  setZoom(1);
                  setImageLabel('Cena vetorial F1 padrão carregada');
                }}
                className="px-2.5 py-1.5 rounded-lg bg-[#18181c] hover:bg-zinc-800 border border-[#27272a] text-xs font-medium text-zinc-300 transition"
              >
                F1
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main 3-Column Desktop Cockpit / Sticky-Stage Mobile Studio */}
      <div className="flex-1 min-h-0 max-w-[1800px] w-full mx-auto p-2 sm:p-3 pb-20 lg:pb-3 flex flex-col lg:grid lg:grid-cols-12 gap-2.5 sm:gap-3">
        {/* COLUMN 1 (3 cols on Desktop; toggled via bottom tab bar on Mobile): Curated & Custom Presets + AI Prompt Box */}
        <aside
          className={`order-2 lg:order-1 lg:col-span-3 min-h-0 flex-col gap-2.5 ${
            mobileSheetTab === 'presets' || mobileSheetTab === 'prompt' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {/* Curated Presets */}
          <div
            className={`shrink-0 bg-[#121215] border border-[#27272a] rounded-xl p-2.5 flex-col gap-2 ${
              mobileSheetTab === 'presets' ? 'flex' : 'hidden lg:flex'
            }`}
          >
            <div className="flex items-center justify-between shrink-0">
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-300">
                Presets Curados
              </h2>
              <span className="text-[10px] font-mono text-zinc-500">
                {CURATED_PRESETS.length + 1} opções
              </span>
            </div>

            {(() => {
              const cleanActive = activePresetName.replace(/\*$/, '');
              const matchedPreset = CURATED_PRESETS.find((p) => p.name === cleanActive);
              const selectValue =
                cleanActive === 'Original'
                  ? 'Original'
                  : matchedPreset
                    ? matchedPreset.name
                    : '';
              const isDefault = defaultPreset === cleanActive;

              return (
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5">
                    <select
                      aria-label="Selecionar preset curado"
                      value={selectValue}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === 'Original') {
                          setHistory((h) => [...h.slice(-19), config]);
                          setActivePresetName('Original');
                          setConfig((prev) => ({
                            ...prev,
                            overlayEffect: 'none',
                            vignette: 0,
                          }));
                          return;
                        }
                        const chosen = CURATED_PRESETS.find((p) => p.name === val);
                        if (chosen) {
                          applyPreset(chosen.name, chosen.config);
                        }
                      }}
                      className="flex-1 min-w-0 rounded-lg border border-[#27272a] bg-[#09090b] focus:border-teal-500 px-2.5 py-2 text-xs font-semibold text-white outline-none cursor-pointer"
                    >
                      <option value="Original">Original (Sem filtro)</option>
                      {CURATED_PRESETS.map((preset) => (
                        <option key={preset.id} value={preset.name}>
                          {preset.name}
                        </option>
                      ))}
                      {!selectValue && (
                        <option value="" disabled>
                          {activePresetName}
                        </option>
                      )}
                    </select>

                    {matchedPreset && (
                      <button
                        type="button"
                        onClick={() => {
                          handleSetDefaultPreset(matchedPreset.name);
                          applyPreset(matchedPreset.name, matchedPreset.config);
                        }}
                        title={
                          isDefault
                            ? 'Preset padrão ativo'
                            : 'Definir como preset padrão ao abrir'
                        }
                        className={`shrink-0 px-2 py-2 rounded-lg text-xs transition ${
                          isDefault
                            ? 'text-amber-400 bg-amber-500/15 border border-amber-500/30'
                            : 'text-zinc-400 bg-[#09090b] border border-[#27272a] hover:text-amber-300'
                        }`}
                      >
                        {isDefault ? '★' : '☆'}
                      </button>
                    )}
                  </div>

                  <p className="text-[10px] text-zinc-400 leading-snug">
                    {cleanActive === 'Original'
                      ? 'Imagem sem filtros ou vinheta — apenas recorte, zoom e enquadramento.'
                      : matchedPreset?.desc || 'Ajuste personalizado ativo.'}
                  </p>
                </div>
              );
            })()}
          </div>

          {/* Custom Presets */}
          <div
            className={`shrink-0 bg-[#121215] border border-[#27272a] rounded-xl p-2.5 space-y-1.5 ${
              mobileSheetTab === 'presets' ? 'block' : 'hidden lg:block'
            }`}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-300">
                Meus Presets
              </h2>
              <button
                type="button"
                onClick={() => {
                  setCodeTab('json');
                  setCenterView('code');
                }}
                className="text-[10px] font-mono text-teal-400 hover:text-teal-300 transition"
              >
                JSON
              </button>
            </div>

            <div className="flex gap-1.5">
              <input
                type="text"
                maxLength={28}
                value={newPresetName}
                onChange={(e) => setNewPresetName(e.target.value)}
                placeholder="Nome do preset..."
                className="flex-1 min-w-0 bg-[#09090b] border border-[#27272a] focus:border-teal-500 rounded-lg px-2.5 py-2 lg:py-1 text-xs text-white placeholder-zinc-500 outline-none"
              />
              <button
                type="button"
                onClick={handleSaveCustomPreset}
                className="px-3 py-2 lg:px-2.5 lg:py-1 rounded-lg bg-teal-500 hover:bg-teal-400 text-zinc-950 font-semibold text-xs whitespace-nowrap transition"
              >
                Salvar
              </button>
            </div>

            {customPresets.length > 0 && (
              <div className="flex flex-wrap gap-1 max-h-16 overflow-y-auto pt-0.5">
                {customPresets.map((item, idx) => {
                  const isActive = activePresetName === item.name;
                  const isDefault = defaultPreset === item.name;
                  return (
                    <div
                      key={`${item.name}-${idx}`}
                      className={`inline-flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-md border text-[10px] transition ${
                        isActive
                          ? 'bg-teal-950/50 border-teal-500 text-teal-200'
                          : 'bg-[#18181c] border-[#27272a] text-zinc-200 hover:border-zinc-600'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => applyPreset(item.name, item.config)}
                        className="font-medium truncate max-w-[90px]"
                      >
                        {item.name}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          handleSetDefaultPreset(item.name);
                          applyPreset(item.name, item.config);
                        }}
                        title={isDefault ? 'Preset padrão ativo' : 'Definir como preset padrão'}
                        className={`w-3.5 h-3.5 rounded flex items-center justify-center ${
                          isDefault ? 'text-amber-400' : 'text-zinc-500 hover:text-amber-300'
                        }`}
                      >
                        {isDefault ? '★' : '☆'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCustomPreset(idx)}
                        title="Excluir preset"
                        className="w-3.5 h-3.5 rounded hover:bg-rose-500/20 text-zinc-400 hover:text-rose-300 flex items-center justify-center"
                      >
                        &times;
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Prompt Textarea for Future AI Generation */}
          <div
            className={`shrink-0 bg-[#121215] border border-[#27272a] rounded-xl p-2.5 space-y-1.5 ${
              mobileSheetTab === 'prompt' ? 'block' : 'hidden lg:block'
            }`}
          >
            <div className="flex items-center justify-between">
              <label htmlFor={`prompt-textarea-${reactId}`} className="text-[11px] font-semibold uppercase tracking-wider text-zinc-300">
                Prompt de Geração (IA)
              </label>
              <button
                type="button"
                onClick={handleInjectPresetIntoPrompt}
                className="px-2 py-1 rounded bg-teal-500/10 text-[11px] font-mono text-teal-400 hover:text-teal-300 transition"
                title="Adiciona a descrição do estilo atual ao prompt"
              >
                + Estilo Atual
              </button>
            </div>
            <textarea
              id={`prompt-textarea-${reactId}`}
              rows={3}
              value={promptText}
              onChange={(e) => setPromptText(e.target.value)}
              placeholder="Cole ou escreva aqui o prompt para gerar a imagem futuramente..."
              className="w-full resize-none bg-[#09090b] border border-[#27272a] focus:border-teal-500 rounded-lg p-2.5 text-xs text-zinc-100 placeholder-zinc-500 outline-none leading-relaxed"
            />
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono text-zinc-500 truncate">
                {onGeneratePrompt ? 'Gerador conectado' : 'Pronto para conectar API'}
              </span>
              <button
                type="button"
                onClick={handleTriggerPromptAction}
                disabled={!promptText.trim() || !onGeneratePrompt || isGeneratingPrompt}
                title={
                  onGeneratePrompt
                    ? 'Dispara o callback onGeneratePrompt'
                    : 'Passe a prop onGeneratePrompt no Next.js para ativar a geração'
                }
                className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 disabled:cursor-not-allowed border border-zinc-700 text-xs font-semibold text-teal-300 transition"
              >
                {isGeneratingPrompt ? 'Gerando...' : 'Gerar Imagem'}
              </button>
            </div>
          </div>
        </aside>

        {/* COLUMN 2 (5 cols on Desktop; Sticky Top Preview on Mobile): Visual Stage, 14-Preset Gallery & Exportable Code Switcher */}
        <main
          onDragOver={(e) => {
            e.preventDefault();
            setIsDraggingOver(true);
          }}
          onDragLeave={() => setIsDraggingOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDraggingOver(false);
            handleFile(e.dataTransfer.files?.[0]);
          }}
          className="order-1 lg:order-2 sticky top-[57px] md:top-0 z-20 lg:static lg:col-span-5 min-h-0 bg-[#121215]/95 backdrop-blur-md lg:bg-[#121215] border border-[#27272a] rounded-xl p-2.5 sm:p-3 flex flex-col shadow-2xl lg:shadow-none"
        >
          {/* Stage Top Toolbar */}
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-1.5 mb-2">
            <div className="inline-flex rounded-lg bg-[#09090b] p-0.5 border border-[#27272a]">
              <button
                type="button"
                onClick={() => setCenterView('stage')}
                className={`px-2.5 py-1.5 sm:py-1 rounded-md text-xs transition ${
                  centerView === 'stage'
                    ? 'font-semibold bg-zinc-800 text-white'
                    : 'font-medium text-zinc-400 hover:text-white'
                }`}
              >
                Palco
              </button>
              <button
                type="button"
                onClick={() => setCenterView('gallery')}
                className={`px-2.5 py-1.5 sm:py-1 rounded-md text-xs transition ${
                  centerView === 'gallery'
                    ? 'font-semibold bg-zinc-800 text-amber-300'
                    : 'font-medium text-zinc-400 hover:text-white'
                }`}
              >
                Grade ({CURATED_PRESETS.length})
              </button>
              <button
                type="button"
                onClick={() => setCenterView('code')}
                className={`px-2.5 py-1.5 sm:py-1 rounded-md text-xs transition ${
                  centerView === 'code'
                    ? 'font-semibold bg-zinc-800 text-teal-300'
                    : 'font-medium text-zinc-400 hover:text-white'
                }`}
              >
                Código
              </button>
            </div>

            {centerView === 'stage' ? (
              <div className="flex items-center gap-1.5">
                <div className="inline-flex rounded-lg bg-[#09090b] p-0.5 border border-[#27272a]">
                  <button
                    type="button"
                    onClick={() => setFitMode('cover')}
                    className={`px-2 py-1.5 sm:py-1 rounded-md text-[11px] transition ${
                      fitMode === 'cover' ? 'font-semibold bg-zinc-800 text-white' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Preencher
                  </button>
                  <button
                    type="button"
                    onClick={() => setFitMode('contain')}
                    className={`px-2 py-1.5 sm:py-1 rounded-md text-[11px] transition ${
                      fitMode === 'contain' ? 'font-semibold bg-zinc-800 text-white' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Inteira
                  </button>
                </div>

                <div className="inline-flex rounded-lg bg-[#09090b] p-0.5 border border-[#27272a]">
                  <button
                    type="button"
                    onClick={() => setViewMode('side')}
                    className={`px-2 py-1.5 sm:py-1 rounded-md text-[11px] transition ${
                      viewMode === 'side' ? 'font-semibold bg-zinc-800 text-white' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Lado
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('split')}
                    className={`px-2 py-1.5 sm:py-1 rounded-md text-[11px] transition ${
                      viewMode === 'split' ? 'font-semibold bg-zinc-800 text-white' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Split
                  </button>
                </div>
              </div>
            ) : centerView === 'gallery' ? (
              <span className="text-[11px] font-mono text-zinc-400">
                Clique em qualquer miniatura para aplicar
              </span>
            ) : (
              <div className="flex items-center gap-1.5">
                <div className="inline-flex rounded-lg bg-[#09090b] p-0.5 border border-[#27272a]">
                  {(['full', 'css', 'json'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setCodeTab(tab)}
                      className={`px-2 py-1 rounded-md text-[11px] transition ${
                        codeTab === tab
                          ? 'font-semibold bg-zinc-800 text-white'
                          : 'font-medium text-zinc-400 hover:text-white'
                      }`}
                    >
                      {tab === 'full' ? 'SVG+CSS' : tab === 'css' ? 'CSS' : 'JSON'}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className={`px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 border text-[11px] font-semibold transition ${
                    copied ? 'border-teal-500 text-teal-300' : 'border-zinc-700 text-white'
                  }`}
                >
                  {copied ? 'Copiado!' : 'Copiar'}
                </button>
              </div>
            )}
          </div>

          {/* Center Content Area */}
          {centerView === 'stage' ? (
            <div className="flex-1 min-h-0 flex flex-col">
              {viewMode === 'side' ? (
                <div className="flex-1 min-h-0 grid grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-2 sm:gap-2.5">
                  <div className="min-h-0 flex flex-col">
                    <div className="flex items-center justify-between px-1 mb-1 shrink-0">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">Original</span>
                      <span className="text-[10px] font-mono text-zinc-500">
                        {aspectRatio === 'original' ? 'RAW' : aspectRatio}
                      </span>
                    </div>
                    <div className="h-[220px] sm:h-[260px] lg:h-auto lg:flex-1 lg:min-h-[180px] flex items-center justify-center rounded-lg overflow-hidden bg-[#09090b] border border-[#27272a] p-1">
                      <div
                        style={stageAspectStyle}
                        onMouseDown={(e) => handleStartImagePan(e.clientX, e.clientY)}
                        onMouseMove={(e) => handleMoveImagePan(e.clientX, e.clientY)}
                        onMouseUp={handleEndImagePan}
                        onMouseLeave={handleEndImagePan}
                        onTouchStart={(e) => {
                          if (e.touches[0]) handleStartImagePan(e.touches[0].clientX, e.touches[0].clientY);
                        }}
                        onTouchMove={(e) => {
                          if (e.touches[0]) handleMoveImagePan(e.touches[0].clientX, e.touches[0].clientY);
                        }}
                        onTouchEnd={handleEndImagePan}
                        title="Arraste para reposicionar o enquadramento"
                        className={`relative overflow-hidden rounded bg-black cursor-move touch-none ${
                          aspectRatio === 'original' ? 'w-full h-full' : 'max-w-full max-h-full h-full'
                        }`}
                      >
                        {imageSrc && (
                          <img
                            src={imageSrc}
                            alt="Original"
                            style={framingImgStyle}
                            className={`w-full h-full ${imgFitClass} block select-none pointer-events-none`}
                          />
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="min-h-0 flex flex-col">
                    <div className="flex items-center justify-between px-1 mb-1 shrink-0">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-teal-400 truncate">
                        {activePresetName}
                      </span>
                      <span className="hidden sm:inline text-[10px] font-mono text-zinc-400 shrink-0">
                        {ASPECT_PRESETS.find((a) => a.id === aspectRatio)?.platform}
                      </span>
                    </div>
                    <div className="h-[220px] sm:h-[260px] lg:h-auto lg:flex-1 lg:min-h-[180px] flex items-center justify-center rounded-lg overflow-hidden bg-[#09090b] border border-zinc-700/80 shadow-xl p-1">
                      <div
                        style={stageAspectStyle}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          setContextMenu({ x: e.clientX, y: e.clientY });
                        }}
                        onMouseDown={(e) => {
                          if (e.button === 0) handleStartImagePan(e.clientX, e.clientY);
                        }}
                        onMouseMove={(e) => handleMoveImagePan(e.clientX, e.clientY)}
                        onMouseUp={handleEndImagePan}
                        onMouseLeave={handleEndImagePan}
                        onTouchStart={(e) => {
                          if (e.touches[0]) handleStartImagePan(e.touches[0].clientX, e.touches[0].clientY);
                        }}
                        onTouchMove={(e) => {
                          if (e.touches[0]) handleMoveImagePan(e.touches[0].clientX, e.touches[0].clientY);
                        }}
                        onTouchEnd={handleEndImagePan}
                        title="Arraste para reposicionar • Botão direito para copiar imagem renderizada"
                        className={`relative overflow-hidden rounded bg-black cursor-move touch-none ${
                          aspectRatio === 'original' ? 'w-full h-full' : 'max-w-full max-h-full h-full'
                        }`}
                      >
                        {imageSrc && (
                          <img
                            src={imageSrc}
                            alt="Estilizada"
                            style={{ ...filteredImgStyle, ...framingImgStyle }}
                            className={`w-full h-full ${imgFitClass} block select-none pointer-events-none`}
                          />
                        )}
                        <div style={extraOverlayStyle} className="absolute inset-0 pointer-events-none" />
                        <div style={vignetteStyle} className="absolute inset-0 pointer-events-none" />

                        {/* Reels / TikTok / Shorts Safe Zone Overlay */}
                        {aspectRatio === '9:16' && showSafeZone && (
                          <div className="absolute inset-0 pointer-events-none flex flex-col justify-between">
                            <div className="h-[12%] border-b border-dashed border-amber-400/50 bg-amber-500/10 flex items-center justify-center">
                              <span className="text-[9px] font-mono text-amber-200/80">TOPO UI</span>
                            </div>
                            <div className="flex-1 flex justify-end pr-1.5 items-end pb-2">
                              <div className="w-[16%] h-[42%] border border-dashed border-amber-400/50 bg-amber-500/10 rounded flex items-center justify-center">
                                <span className="text-[8px] font-mono text-amber-200/80 [writing-mode:vertical-rl]">
                                  ICONES
                                </span>
                              </div>
                            </div>
                            <div className="h-[22%] border-t border-dashed border-amber-400/50 bg-amber-500/10 flex items-center justify-center">
                              <span className="text-[9px] font-mono text-amber-200/80">LEGENDA / ÁUDIO</span>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex-1 min-h-0 flex flex-col">
                  <div className="flex items-center justify-between px-1 mb-1 text-[10px] font-mono text-zinc-400 shrink-0">
                    <span>← ORIGINAL</span>
                    <span>ARRASTE A BARRA</span>
                    <span className="text-teal-400 truncate max-w-[130px]">{activePresetName} →</span>
                  </div>
                  <div
                    ref={splitContainerRef}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      setContextMenu({ x: e.clientX, y: e.clientY });
                    }}
                    onMouseDown={(e) => {
                      if (e.button === 0) {
                        isDraggingSplitRef.current = true;
                        updateSplitFromClientX(e.clientX);
                      }
                    }}
                    onMouseMove={(e) => {
                      if (isDraggingSplitRef.current) updateSplitFromClientX(e.clientX);
                    }}
                    onMouseUp={() => {
                      isDraggingSplitRef.current = false;
                    }}
                    onMouseLeave={() => {
                      isDraggingSplitRef.current = false;
                    }}
                    onTouchStart={(e) => {
                      isDraggingSplitRef.current = true;
                      if (e.touches[0]) updateSplitFromClientX(e.touches[0].clientX);
                    }}
                    onTouchMove={(e) => {
                      if (isDraggingSplitRef.current && e.touches[0]) {
                        updateSplitFromClientX(e.touches[0].clientX);
                      }
                    }}
                    onTouchEnd={() => {
                      isDraggingSplitRef.current = false;
                    }}
                    className="h-[240px] sm:h-[280px] lg:h-auto lg:flex-1 lg:min-h-[260px] relative w-full rounded-lg overflow-hidden bg-[#09090b] border border-zinc-700 select-none cursor-ew-resize touch-none"
                  >
                    {imageSrc && (
                      <img
                        src={imageSrc}
                        alt="Estilo Split"
                        style={{ ...filteredImgStyle, ...framingImgStyle }}
                        className={`absolute inset-0 w-full h-full ${imgFitClass} block pointer-events-none`}
                      />
                    )}
                    <div style={extraOverlayStyle} className="absolute inset-0 pointer-events-none" />
                    <div style={vignetteStyle} className="absolute inset-0 pointer-events-none" />

                    <div
                      className="absolute inset-0 overflow-hidden pointer-events-none"
                      style={{ clipPath: `inset(0 ${(100 - splitPct).toFixed(2)}% 0 0)` }}
                    >
                      {imageSrc && (
                        <img
                          src={imageSrc}
                          alt="Original Split"
                          style={framingImgStyle}
                          className={`absolute inset-0 w-full h-full ${imgFitClass} block`}
                        />
                      )}
                    </div>

                    <div
                      className="absolute top-0 bottom-0 w-0.5 bg-teal-400 shadow-[0_0_12px_rgba(20,184,166,0.9)] pointer-events-none"
                      style={{ left: `${splitPct.toFixed(2)}%` }}
                    >
                      <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 lg:w-7 lg:h-7 rounded-full bg-zinc-950 border-2 border-teal-400 flex items-center justify-center shadow-lg text-teal-300 text-xs font-bold">
                        ↔
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Quick Mobile Horizontal Preset Strip */}
              <div className="mt-2 pt-2 border-t border-[#27272a] flex lg:hidden items-center gap-1.5 overflow-x-auto pb-0.5">
                {CURATED_PRESETS.map((preset) => {
                  const isActive = activePresetName === preset.name;
                  return (
                    <button
                      key={`pill-${preset.id}`}
                      type="button"
                      onClick={() => applyPreset(preset.name, preset.config)}
                      className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] transition ${
                        isActive
                          ? 'bg-teal-950/60 border-teal-400 text-teal-200 font-semibold'
                          : 'bg-[#09090b] border-[#27272a] text-zinc-300'
                      }`}
                    >
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: preset.badgeColor }} />
                      <span>{preset.name.split('(')[0].trim()}</span>
                    </button>
                  );
                })}
              </div>

              {/* Quick Bottom Hint Strip inside Stage */}
              <div className="hidden lg:flex mt-2 pt-2 border-t border-[#27272a] items-center justify-between text-[11px] text-zinc-400 shrink-0">
                <span className="truncate">
                  Arraste a imagem para enquadrar ({panX}%, {panY}% • {zoom.toFixed(2)}x) • Cole com Ctrl+V
                </span>
                <button
                  type="button"
                  onClick={() => setCenterView('gallery')}
                  className="text-amber-300 hover:text-amber-200 font-mono text-[11px] shrink-0 ml-2"
                >
                  Comparar todos →
                </button>
              </div>
            </div>
          ) : centerView === 'gallery' ? (
            <div className="max-h-[300px] lg:max-h-none flex-1 min-h-0 overflow-y-auto pr-1 grid grid-cols-2 sm:grid-cols-3 gap-2">
              {CURATED_PRESETS.map((preset) => {
                const isActive = activePresetName === preset.name;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      applyPreset(preset.name, preset.config);
                      setCenterView('stage');
                    }}
                    className={`group rounded-lg border p-1.5 text-left transition flex flex-col bg-[#09090b] ${
                      isActive ? 'border-teal-400 ring-1 ring-teal-400/50' : 'border-[#27272a] hover:border-zinc-500'
                    }`}
                  >
                    <div className="relative aspect-[4/3] w-full rounded overflow-hidden bg-black mb-1.5">
                      {imageSrc && (
                        <img
                          src={imageSrc}
                          alt={preset.name}
                          style={{
                            ...filteredImgStyle,
                            ...framingImgStyle,
                          }}
                          className={`w-full h-full ${imgFitClass} block`}
                        />
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: preset.badgeColor }}
                      />
                      <span className="text-[11px] font-semibold text-white truncate">
                        {preset.name}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <pre className="max-h-[260px] lg:max-h-none flex-1 min-h-0 bg-[#09090b] border border-[#27272a] rounded-lg p-3 text-xs text-zinc-300 overflow-auto leading-relaxed">
              <code>{exportCodeString}</code>
            </pre>
          )}
        </main>

        {/* COLUMN 3 (4 cols on Desktop; toggled via bottom tab bar on Mobile): Fine-Tuning Controls */}
        <aside
          className={`order-3 lg:col-span-4 min-h-0 bg-[#121215] border border-[#27272a] rounded-xl p-3 flex-col ${
            mobileSheetTab === 'adjust' || mobileSheetTab === 'frame' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          <div className="shrink-0 flex items-center justify-between border-b border-[#27272a] pb-2 mb-2.5">
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-300">
              {mobileSheetTab === 'frame' ? 'Enquadramento & Zoom' : 'Ajuste Fino'}
            </h2>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleUndo}
                disabled={history.length === 0}
                className="py-1 text-xs lg:text-[11px] font-mono text-zinc-400 hover:text-white disabled:opacity-35 transition"
              >
                Desfazer
              </button>
              <button
                type="button"
                onClick={() => {
                  const foundCurated = CURATED_PRESETS.find((p) => p.name === defaultPreset);
                  const foundCustom = customPresets.find((p) => p.name === defaultPreset);
                  const target = foundCurated || foundCustom || CURATED_PRESETS[0];
                  applyPreset(target.name, target.config);
                }}
                className="py-1 text-xs lg:text-[11px] font-mono text-teal-400 hover:text-teal-300 transition"
              >
                Resetar
              </button>
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-3 lg:space-y-2.5">
            {/* Chromatic / Spot Color Mode Selector */}
            <div className={`space-y-1.5 ${mobileSheetTab === 'adjust' ? 'block' : 'hidden lg:block'}`}>
              <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                Modo Cromático
              </label>
              <div className="grid grid-cols-3 gap-1.5 lg:gap-1">
                {(
                  [
                    { id: 'none', label: 'P&B Puro' },
                    { id: 'teal', label: 'Ciano / Teal' },
                    { id: 'crimson', label: 'Vermelho' },
                    { id: 'gold', label: 'Ouro' },
                    { id: 'dual-recolor', label: 'Recolor 2 Canais' },
                    { id: 'fullcolor', label: 'Paleta / Duotone' },
                  ] as const
                ).map((m) => {
                  const active = config.spotMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        updateConfig({
                          spotMode: m.id,
                          colorPreset:
                            m.id === 'fullcolor' && !config.colorPreset
                              ? 'vectorduotone'
                              : config.colorPreset,
                          recolorCarHex: config.recolorCarHex || '#F5C518',
                          recolorLampHex: config.recolorLampHex || '#DCEEFF',
                        })
                      }
                      className={`px-2 py-2 lg:py-1.5 rounded-lg border text-xs lg:text-[11px] transition ${
                        active
                          ? 'border-teal-500 bg-teal-950/40 font-semibold text-teal-300'
                          : 'border-[#27272a] bg-[#09090b] font-medium text-zinc-300 hover:border-zinc-500'
                      }`}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Image Repositioning & Zoom Box */}
            <div
              className={`rounded-lg bg-[#09090b] border border-[#27272a] p-2.5 lg:p-2 space-y-2 lg:space-y-1.5 ${
                mobileSheetTab === 'frame' ? 'block' : 'hidden lg:block'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-300">
                  Enquadramento &amp; Posição
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setPanX(50);
                    setPanY(50);
                    setZoom(1);
                  }}
                  className="px-2 py-1 rounded bg-teal-500/10 text-[11px] lg:text-[10px] font-mono text-teal-400 hover:text-teal-300 transition"
                >
                  Centralizar
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 lg:gap-2">
                <div className="space-y-1 lg:space-y-0.5">
                  <div className="flex justify-between text-xs lg:text-[10px]">
                    <span className="text-zinc-400">Pos. X</span>
                    <span className="font-mono text-teal-400">{panX}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={panX}
                    onChange={(e) => setPanX(parseInt(e.target.value, 10))}
                    className="w-full h-2 lg:h-1.5 accent-teal-400"
                  />
                </div>
                <div className="space-y-1 lg:space-y-0.5">
                  <div className="flex justify-between text-xs lg:text-[10px]">
                    <span className="text-zinc-400">Pos. Y</span>
                    <span className="font-mono text-teal-400">{panY}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={panY}
                    onChange={(e) => setPanY(parseInt(e.target.value, 10))}
                    className="w-full h-2 lg:h-1.5 accent-teal-400"
                  />
                </div>
                <div className="space-y-1 lg:space-y-0.5">
                  <div className="flex justify-between text-xs lg:text-[10px]">
                    <span className="text-zinc-400">Zoom</span>
                    <span className="font-mono text-teal-400">{zoom.toFixed(2)}x</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={2.5}
                    step={0.05}
                    value={zoom}
                    onChange={(e) => setZoom(parseFloat(e.target.value))}
                    className="w-full h-2 lg:h-1.5 accent-teal-400"
                  />
                </div>
              </div>
              <p className="text-[11px] text-zinc-500 lg:hidden">
                Dica: Você também pode arrastar a foto diretamente com o dedo no palco acima.
              </p>
            </div>

            {/* Dual-Channel Noir Recolor Pickers (Canal A: Carro / Canal B: Lâmpadas) */}
            {config.spotMode === 'dual-recolor' && (
              <div
                className={`rounded-lg bg-[#09090b] border border-amber-500/35 p-2.5 lg:p-2 space-y-2.5 ${
                  mobileSheetTab === 'adjust' ? 'block' : 'hidden lg:block'
                }`}
              >
                <div className="space-y-0.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-300 block">
                    Recolorir Noir (Carro + Lâmpadas)
                  </span>
                  <p className="text-[10px] text-zinc-400 leading-snug">
                    Ideal para imagens geradas no modo <strong className="text-zinc-200">Noir Recolorável (2 Canais)</strong>: fundo P&amp;B permanece noir.
                  </p>
                </div>

                {/* Canal A: Carro (Vermelho Chave) */}
                <div className="space-y-1.5 border-t border-zinc-800/80 pt-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-1.5 text-[11px] text-zinc-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={config.recolorCarEnabled !== false}
                        onChange={(e) =>
                          updateConfig({ recolorCarEnabled: e.target.checked })
                        }
                        className="accent-amber-400 w-3.5 h-3.5"
                      />
                      <span>Canal A · Carro</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <span className="text-[10px] font-mono text-zinc-400 uppercase">
                        {config.recolorCarHex || '#F5C518'}
                      </span>
                      <input
                        type="color"
                        value={config.recolorCarHex || '#F5C518'}
                        onChange={(e) =>
                          updateConfig({
                            recolorCarHex: e.target.value,
                            recolorCarEnabled: true,
                          })
                        }
                        className="w-5 h-5 rounded cursor-pointer bg-transparent border-0 p-0"
                      />
                    </label>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {[
                      { label: 'TS1 Gold', hex: '#F5C518' },
                      { label: 'Ferrari', hex: '#E8002D' },
                      { label: 'Mercedes', hex: '#00D2BE' },
                      { label: 'McLaren', hex: '#FF8000' },
                      { label: 'Red Bull', hex: '#3671C6' },
                      { label: 'Aston', hex: '#229971' },
                      { label: 'Alpine', hex: '#FD4BC7' },
                      { label: 'Williams', hex: '#005AFF' },
                      { label: 'Prata', hex: '#D4D4D8' },
                    ].map((sw) => (
                      <button
                        key={sw.label}
                        type="button"
                        onClick={() =>
                          updateConfig({
                            recolorCarHex: sw.hex,
                            recolorCarEnabled: true,
                          })
                        }
                        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[9px] cursor-pointer ${
                          (config.recolorCarHex || '#F5C518').toUpperCase() === sw.hex &&
                          config.recolorCarEnabled !== false
                            ? 'border-amber-400 bg-amber-500/15 text-amber-200'
                            : 'border-zinc-800 bg-[#121215] text-zinc-300 hover:border-zinc-600'
                        }`}
                      >
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: sw.hex }}
                        />
                        {sw.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Canal B: Lâmpadas / Reflexos (Ciano Chave) */}
                <div className="space-y-1.5 border-t border-zinc-800/80 pt-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-1.5 text-[11px] text-zinc-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={config.recolorLampEnabled !== false}
                        onChange={(e) =>
                          updateConfig({ recolorLampEnabled: e.target.checked })
                        }
                        className="accent-teal-400 w-3.5 h-3.5"
                      />
                      <span>Canal B · Lâmpadas</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <span className="text-[10px] font-mono text-zinc-400 uppercase">
                        {config.recolorLampHex || '#DCEEFF'}
                      </span>
                      <input
                        type="color"
                        value={config.recolorLampHex || '#DCEEFF'}
                        onChange={(e) =>
                          updateConfig({
                            recolorLampHex: e.target.value,
                            recolorLampEnabled: true,
                          })
                        }
                        className="w-5 h-5 rounded cursor-pointer bg-transparent border-0 p-0"
                      />
                    </label>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {[
                      { label: 'Fluorescente', hex: '#DCEEFF' },
                      { label: 'TS1 Gold', hex: '#F5C518' },
                      { label: 'Sódio Laranja', hex: '#FF9424' },
                      { label: 'Alerta', hex: '#E10600' },
                      { label: 'Verde', hex: '#00A859' },
                    ].map((sw) => (
                      <button
                        key={sw.label}
                        type="button"
                        onClick={() =>
                          updateConfig({
                            recolorLampHex: sw.hex,
                            recolorLampEnabled: true,
                          })
                        }
                        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[9px] cursor-pointer ${
                          (config.recolorLampHex || '#DCEEFF').toUpperCase() === sw.hex &&
                          config.recolorLampEnabled !== false
                            ? 'border-teal-400 bg-teal-500/15 text-teal-200'
                            : 'border-zinc-800 bg-[#121215] text-zinc-300 hover:border-zinc-600'
                        }`}
                      >
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: sw.hex }}
                        />
                        {sw.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Duotone Color Pickers */}
            {config.spotMode === 'fullcolor' && config.colorPreset === 'vectorduotone' && (
              <div
                className={`rounded-lg bg-[#09090b] border border-pink-500/30 p-2.5 lg:p-2 space-y-2 lg:space-y-1.5 ${
                  mobileSheetTab === 'adjust' ? 'block' : 'hidden lg:block'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-pink-300">
                    Paleta Duotone
                  </span>
                  <label className="inline-flex items-center gap-1.5 text-xs lg:text-[10px] text-zinc-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.overlayEffect === 'synthwave-beams'}
                      onChange={(e) =>
                        updateConfig({ overlayEffect: e.target.checked ? 'synthwave-beams' : 'none' })
                      }
                      className="rounded accent-pink-400 w-4 h-4 lg:w-3.5 lg:h-3.5"
                    />
                    <span>Feixes Neon</span>
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-2 lg:gap-1.5">
                  <label className="flex items-center justify-between gap-1.5 bg-[#121215] border border-[#27272a] rounded-md px-2.5 py-2 lg:px-2 lg:py-1 cursor-pointer">
                    <span className="text-xs lg:text-[10px] text-zinc-300">Sombra</span>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] lg:text-[9px] font-mono text-zinc-400 uppercase">
                        {config.duotoneShadow || '#140826'}
                      </span>
                      <input
                        type="color"
                        value={config.duotoneShadow || '#140826'}
                        onChange={(e) => updateConfig({ duotoneShadow: e.target.value })}
                        className="w-6 h-6 lg:w-5 lg:h-5 rounded cursor-pointer bg-transparent border-0 p-0"
                      />
                    </div>
                  </label>
                  <label className="flex items-center justify-between gap-1.5 bg-[#121215] border border-[#27272a] rounded-md px-2.5 py-2 lg:px-2 lg:py-1 cursor-pointer">
                    <span className="text-xs lg:text-[10px] text-zinc-300">Luz</span>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] lg:text-[9px] font-mono text-zinc-400 uppercase">
                        {config.duotoneHighlight || '#f7a8c4'}
                      </span>
                      <input
                        type="color"
                        value={config.duotoneHighlight || '#f7a8c4'}
                        onChange={(e) => updateConfig({ duotoneHighlight: e.target.value })}
                        className="w-6 h-6 lg:w-5 lg:h-5 rounded cursor-pointer bg-transparent border-0 p-0"
                      />
                    </div>
                  </label>
                </div>
              </div>
            )}

            {/* Compact 2-Column Tactical Sliders */}
            <div
              className={`grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-3 lg:gap-y-2.5 pt-1 ${
                mobileSheetTab === 'adjust' ? 'grid' : 'hidden lg:grid'
              }`}
            >
              <div className="space-y-1">
                <div className="flex justify-between text-xs lg:text-[11px]">
                  <span className="text-zinc-300">1. Bandas Cel</span>
                  <span className="font-mono text-teal-400">
                    {config.posterize > 1 ? `${config.posterize}x` : 'Suave'}
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={8}
                  step={1}
                  value={config.posterize}
                  onChange={(e) => updateConfig({ posterize: parseInt(e.target.value, 10) })}
                  className="w-full h-2 lg:h-1.5 accent-teal-400"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs lg:text-[11px]">
                  <span className="text-zinc-300">2. Simplificar</span>
                  <span className="font-mono text-teal-400">{config.simplify.toFixed(1)}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={4}
                  step={0.2}
                  value={config.simplify}
                  onChange={(e) => updateConfig({ simplify: parseFloat(e.target.value) })}
                  className="w-full h-2 lg:h-1.5 accent-teal-400"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs lg:text-[11px]">
                  <span className="text-zinc-300">3. Contorno HQ</span>
                  <span className="font-mono text-teal-400">{config.inkOutline}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={config.inkOutline}
                  onChange={(e) => updateConfig({ inkOutline: parseInt(e.target.value, 10) })}
                  className="w-full h-2 lg:h-1.5 accent-teal-400"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs lg:text-[11px]">
                  <span className="text-zinc-300">4. Nitidez</span>
                  <span className="font-mono text-teal-400">{config.edge.toFixed(1)}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={2.5}
                  step={0.1}
                  value={config.edge}
                  onChange={(e) => updateConfig({ edge: parseFloat(e.target.value) })}
                  className="w-full h-2 lg:h-1.5 accent-teal-400"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs lg:text-[11px]">
                  <span className="text-zinc-300">5. Contraste</span>
                  <span className="font-mono text-teal-400">{config.slope.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0.8}
                  max={4.5}
                  step={0.05}
                  value={config.slope}
                  onChange={(e) => updateConfig({ slope: parseFloat(e.target.value) })}
                  className="w-full h-2 lg:h-1.5 accent-teal-400"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs lg:text-[11px]">
                  <span className="text-zinc-300">6. Corte Preto</span>
                  <span className="font-mono text-teal-400">{config.intercept.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={-1.0}
                  max={0.5}
                  step={0.02}
                  value={config.intercept}
                  onChange={(e) => updateConfig({ intercept: parseFloat(e.target.value) })}
                  className="w-full h-2 lg:h-1.5 accent-teal-400"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs lg:text-[11px]">
                  <span className="text-zinc-300">7. Grão Papel</span>
                  <span className="font-mono text-teal-400">{config.grain.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={0.4}
                  step={0.01}
                  value={config.grain}
                  onChange={(e) => updateConfig({ grain: parseFloat(e.target.value) })}
                  className="w-full h-2 lg:h-1.5 accent-teal-400"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs lg:text-[11px]">
                  <span className="text-zinc-300">8. Freq. Grão</span>
                  <span className="font-mono text-teal-400">{config.freq.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0.15}
                  max={1.2}
                  step={0.03}
                  value={config.freq}
                  onChange={(e) => updateConfig({ freq: parseFloat(e.target.value) })}
                  className="w-full h-2 lg:h-1.5 accent-teal-400"
                />
              </div>

              <div className="space-y-1 pt-2 border-t border-[#27272a]">
                <div className="flex justify-between text-xs lg:text-[11px]">
                  <span className="text-zinc-300">9. Vinheta CSS</span>
                  <span className="font-mono text-teal-400">{config.vignette.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.04}
                  value={config.vignette}
                  onChange={(e) => updateConfig({ vignette: parseFloat(e.target.value) })}
                  className="w-full h-2 lg:h-1.5 accent-teal-400"
                />
              </div>

              <div className="space-y-1 pt-2 border-t border-[#27272a]">
                <div className="flex justify-between text-xs lg:text-[11px]">
                  <span className="text-zinc-300">10. Contraste CSS</span>
                  <span className="font-mono text-teal-400">{config.cssContrast}%</span>
                </div>
                <input
                  type="range"
                  min={90}
                  max={220}
                  step={5}
                  value={config.cssContrast}
                  onChange={(e) => updateConfig({ cssContrast: parseInt(e.target.value, 10) })}
                  className="w-full h-2 lg:h-1.5 accent-teal-400"
                />
              </div>

              <div className="sm:col-span-2 space-y-1 pt-1">
                <div className="flex justify-between text-xs lg:text-[11px]">
                  <span className="text-zinc-300">11. Exposição Pré-Filtro (Salva fotos escuras/claras)</span>
                  <span className="font-mono text-teal-400">{config.exposure ?? 100}%</span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={160}
                  step={5}
                  value={config.exposure ?? 100}
                  onChange={(e) => updateConfig({ exposure: parseInt(e.target.value, 10) })}
                  className="w-full h-2 lg:h-1.5 accent-teal-400"
                />
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Fixed Bottom Mobile Navigation Bar (Thumb-Zone Studio Tabs) */}
      <nav
        aria-label="Ferramentas mobile"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#121215]/95 backdrop-blur-md border-t border-[#27272a] px-2 py-1.5 grid grid-cols-4 gap-1"
      >
        {(
          [
            { id: 'presets', label: 'Estilos' },
            { id: 'adjust', label: 'Ajustar' },
            { id: 'frame', label: 'Enquadrar' },
            { id: 'prompt', label: 'Prompt IA' },
          ] as const
        ).map((tab) => {
          const active = mobileSheetTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMobileSheetTab(tab.id)}
              className={`py-2 rounded-lg text-xs font-semibold transition active:scale-95 ${
                active
                  ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>

      {/* Context Menu ao clicar com botão direito na imagem estilizada */}
      {contextMenu && (
        <div
          style={{
            top: Math.min(contextMenu.y, typeof window !== 'undefined' ? window.innerHeight - 110 : contextMenu.y),
            left: Math.min(contextMenu.x, typeof window !== 'undefined' ? window.innerWidth - 230 : contextMenu.x),
          }}
          className="fixed z-50 w-56 rounded-xl bg-[#18181c] border border-zinc-700 shadow-2xl p-1.5 text-xs text-zinc-100"
        >
          <button
            type="button"
            onClick={handleCopyRenderedImage}
            className="w-full text-left px-3 py-2 rounded-lg hover:bg-teal-500/15 hover:text-teal-300 font-semibold flex items-center justify-between transition"
          >
            <span>Copiar imagem renderizada</span>
            <span className="text-[10px] font-mono text-zinc-400">PNG</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadPng}
            className="w-full text-left px-3 py-2 rounded-lg hover:bg-zinc-800 text-zinc-300 flex items-center justify-between transition"
          >
            <span>Baixar arquivo .PNG</span>
            <span className="text-[10px] font-mono text-zinc-400">
              {aspectRatio === 'original' ? 'RAW' : aspectRatio}
            </span>
          </button>
        </div>
      )}
    </div>
  );
}