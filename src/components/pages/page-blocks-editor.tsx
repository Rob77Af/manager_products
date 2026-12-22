"use client";

import {
  ArrowDown,
  ArrowUp,
  Columns2,
  Copy,
  Image as ImageIcon,
  Minus,
  MousePointerClick,
  Trash2,
  Type,
} from "lucide-react";
import type { ProjectGalleryItem } from "@/lib/project-gallery";
import {
  PAGE_FONT_OPTIONS,
  type ManagedPageBlock,
  type ManagedPageBlockType,
} from "@/lib/site-pages";
import { ImageAssetPicker } from "./image-asset-picker";

interface PageBlocksEditorProps {
  blocks: ManagedPageBlock[];
  onChange: (nextBlocks: ManagedPageBlock[]) => void;
  galleryItems: ProjectGalleryItem[];
  accentColor: string;
}

const BLOCK_CATALOG: Array<{
  type: Exclude<ManagedPageBlockType, "component">;
  label: string;
  icon: typeof Type;
}> = [
  { type: "text", label: "Texto", icon: Type },
  { type: "image", label: "Imagem", icon: ImageIcon },
  { type: "cta", label: "Botão CTA", icon: MousePointerClick },
  { type: "split", label: "Split Img+Texto", icon: Columns2 },
  { type: "spacer", label: "Divisor", icon: Minus },
];

function createDefaultBlock(
  type: Exclude<ManagedPageBlockType, "component">,
  accentColor: string
): ManagedPageBlock {
  const id = `blk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  switch (type) {
    case "text":
      return {
        id,
        type: "text",
        data: {
          eyebrow: "DESTAQUE EDITORIAL",
          heading: "Título da Seção",
          body: "Escreva aqui o texto da sua página com controle de cor, alinhamento e fonte.",
          align: "left",
          textColor: "#FFFFFF",
          backgroundColor: "#0A0A0A",
          fontFamily: "",
        },
      };
    case "image":
      return {
        id,
        type: "image",
        data: {
          imageUrl: "",
          alt: "Imagem em destaque",
          caption: "",
          aspectRatio: "16:9",
          width: "wide",
        },
      };
    case "cta":
      return {
        id,
        type: "cta",
        data: {
          label: "ACESSAR AGORA",
          href: "/invite",
          style: "primary",
          bgColor: accentColor || "#F5C518",
          textColor: "#000000",
          align: "center",
          openInNewTab: false,
        },
      };
    case "split":
      return {
        id,
        type: "split",
        data: {
          imageUrl: "",
          imagePosition: "left",
          eyebrow: "SEÇÃO DESTAQUE",
          heading: "Narrativa Visual",
          body: "Combine fotografia de impacto com texto editorial e um botão de ação.",
          ctaLabel: "SAIBA MAIS",
          ctaHref: "/lore",
          backgroundColor: "#0A0A0A",
        },
      };
    case "spacer":
      return {
        id,
        type: "spacer",
        data: {
          height: "md",
          showLine: true,
          lineColor: "#27272A",
        },
      };
  }
}

function getBlockTitle(type: ManagedPageBlockType): string {
  switch (type) {
    case "text":
      return "Bloco de Texto";
    case "image":
      return "Bloco de Imagem";
    case "cta":
      return "Botão CTA";
    case "split":
      return "Split (Imagem + Texto)";
    case "spacer":
      return "Divisor / Espaçador";
    default:
      return "Componente";
  }
}

export function PageBlocksEditor({
  blocks,
  onChange,
  galleryItems,
  accentColor,
}: PageBlocksEditorProps) {
  const addBlock = (type: Exclude<ManagedPageBlockType, "component">) => {
    onChange([...blocks, createDefaultBlock(type, accentColor)]);
  };

  const updateBlockData = (id: string, patch: Record<string, unknown>) => {
    onChange(
      blocks.map((b) => (b.id === id ? { ...b, data: { ...b.data, ...patch } } : b))
    );
  };

  const moveBlock = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= blocks.length) return;
    const copy = [...blocks];
    const [removed] = copy.splice(index, 1);
    copy.splice(target, 0, removed);
    onChange(copy);
  };

  const duplicateBlock = (index: number) => {
    const source = blocks[index];
    if (!source) return;
    const clone: ManagedPageBlock = {
      ...source,
      id: `blk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      data: { ...source.data },
    };
    const copy = [...blocks];
    copy.splice(index + 1, 0, clone);
    onChange(copy);
  };

  const removeBlock = (id: string) => {
    onChange(blocks.filter((b) => b.id !== id));
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="text-[10px] uppercase tracking-wider text-zinc-400">
          Adicionar Bloco à Página
        </div>
        <div className="flex flex-wrap gap-1.5">
          {BLOCK_CATALOG.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.type}
                type="button"
                onClick={() => addBlock(item.type)}
                className="inline-flex items-center gap-1.5 border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-[11px] font-medium text-zinc-200 hover:border-amber-400 hover:text-amber-300 transition-colors cursor-pointer"
              >
                <Icon className="h-3.5 w-3.5 text-amber-400" />
                + {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {blocks.length === 0 ? (
        <div className="border border-dashed border-zinc-800 bg-zinc-950/60 p-5 text-center text-xs text-zinc-500">
          Nenhum bloco adicionado ainda. Use os botões acima para compor seções de texto, imagens,
          botões CTA ou splits abaixo do Hero.
        </div>
      ) : (
        <div className="space-y-3">
          {blocks.map((block, index) => {
            const d = block.data || {};
            return (
              <div
                key={block.id}
                className="border border-zinc-800 bg-zinc-950/70 p-3 space-y-3"
              >
                <div className="flex items-center justify-between gap-2 border-b border-zinc-800/80 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold text-amber-400 tabular-nums">
                      #{index + 1}
                    </span>
                    <span className="text-xs font-semibold text-zinc-200">
                      {getBlockTitle(block.type)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => moveBlock(index, -1)}
                      title="Mover para cima"
                      className="p-1 text-zinc-400 hover:text-zinc-100 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={index === blocks.length - 1}
                      onClick={() => moveBlock(index, 1)}
                      title="Mover para baixo"
                      className="p-1 text-zinc-400 hover:text-zinc-100 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => duplicateBlock(index)}
                      title="Duplicar bloco"
                      className="p-1 text-zinc-400 hover:text-amber-300 cursor-pointer"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeBlock(block.id)}
                      title="Remover bloco"
                      className="p-1 text-zinc-400 hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {block.type === "text" && (
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={String(d.eyebrow ?? "")}
                        onChange={(e) => updateBlockData(block.id, { eyebrow: e.target.value })}
                        placeholder="Eyebrow (opcional)"
                        className="border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100 outline-none focus:border-amber-400"
                      />
                      <select
                        aria-label="Alinhamento do texto"
                        value={String(d.align ?? "left")}
                        onChange={(e) => updateBlockData(block.id, { align: e.target.value })}
                        className="border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100 outline-none focus:border-amber-400"
                      >
                        <option value="left">Alinhar à Esquerda</option>
                        <option value="center">Centralizado</option>
                        <option value="right">Alinhar à Direita</option>
                      </select>
                    </div>
                    <input
                      type="text"
                      value={String(d.heading ?? "")}
                      onChange={(e) => updateBlockData(block.id, { heading: e.target.value })}
                      placeholder="Título da seção"
                      className="w-full border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100 outline-none focus:border-amber-400"
                    />
                    <textarea
                      rows={3}
                      value={String(d.body ?? "")}
                      onChange={(e) => updateBlockData(block.id, { body: e.target.value })}
                      placeholder="Texto do bloco..."
                      className="w-full border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100 outline-none focus:border-amber-400"
                    />
                    <div className="grid grid-cols-3 gap-2">
                      <label className="space-y-1 text-[10px] text-zinc-400">
                        <span>Fonte (opcional)</span>
                        <select
                          value={String(d.fontFamily ?? "")}
                          onChange={(e) => updateBlockData(block.id, { fontFamily: e.target.value })}
                          className="w-full border border-zinc-800 bg-zinc-900 px-1.5 py-1 text-[11px] text-zinc-100"
                        >
                          <option value="">Padrão da página</option>
                          {PAGE_FONT_OPTIONS.map((f) => (
                            <option key={f.id} value={f.id}>
                              {f.label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="space-y-1 text-[10px] text-zinc-400">
                        <span>Cor do Texto</span>
                        <input
                          type="color"
                          value={String(d.textColor ?? "#FFFFFF")}
                          onChange={(e) => updateBlockData(block.id, { textColor: e.target.value })}
                          className="h-7 w-full border border-zinc-800 bg-zinc-900 cursor-pointer"
                        />
                      </label>
                      <label className="space-y-1 text-[10px] text-zinc-400">
                        <span>Cor de Fundo</span>
                        <input
                          type="color"
                          value={String(d.backgroundColor ?? "#0A0A0A")}
                          onChange={(e) =>
                            updateBlockData(block.id, { backgroundColor: e.target.value })
                          }
                          className="h-7 w-full border border-zinc-800 bg-zinc-900 cursor-pointer"
                        />
                      </label>
                    </div>
                  </div>
                )}

                {block.type === "image" && (
                  <div className="space-y-2.5">
                    <ImageAssetPicker
                      label="Imagem do Bloco"
                      value={String(d.imageUrl ?? "")}
                      onChange={(url) => updateBlockData(block.id, { imageUrl: url })}
                      galleryItems={galleryItems}
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={String(d.caption ?? "")}
                        onChange={(e) => updateBlockData(block.id, { caption: e.target.value })}
                        placeholder="Legenda (opcional)"
                        className="border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100 outline-none focus:border-amber-400"
                      />
                      <input
                        type="text"
                        value={String(d.alt ?? "")}
                        onChange={(e) => updateBlockData(block.id, { alt: e.target.value })}
                        placeholder="Texto alternativo (alt)"
                        className="border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100 outline-none focus:border-amber-400"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        aria-label="Proporção da imagem"
                        value={String(d.aspectRatio ?? "16:9")}
                        onChange={(e) => updateBlockData(block.id, { aspectRatio: e.target.value })}
                        className="border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100"
                      >
                        <option value="16:9">Proporção 16:9</option>
                        <option value="21:9">Cinema 21:9</option>
                        <option value="4:3">Clássico 4:3</option>
                        <option value="1:1">Quadrado 1:1</option>
                        <option value="auto">Original (Auto)</option>
                      </select>
                      <select
                        aria-label="Largura da imagem"
                        value={String(d.width ?? "wide")}
                        onChange={(e) => updateBlockData(block.id, { width: e.target.value })}
                        className="border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100"
                      >
                        <option value="full">Largura Total (Full Bleed)</option>
                        <option value="wide">Ampla (Container)</option>
                        <option value="medium">Média (Centralizada)</option>
                      </select>
                    </div>
                  </div>
                )}

                {block.type === "cta" && (
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={String(d.label ?? "")}
                        onChange={(e) => updateBlockData(block.id, { label: e.target.value })}
                        placeholder="Texto do botão"
                        className="border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100 outline-none focus:border-amber-400"
                      />
                      <input
                        type="text"
                        value={String(d.href ?? "")}
                        onChange={(e) => updateBlockData(block.id, { href: e.target.value })}
                        placeholder="/invite ou https://..."
                        className="border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100 outline-none focus:border-amber-400"
                      />
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      <select
                        aria-label="Estilo do botão"
                        value={String(d.style ?? "primary")}
                        onChange={(e) => updateBlockData(block.id, { style: e.target.value })}
                        className="border border-zinc-800 bg-zinc-900 px-1.5 py-1 text-[11px] text-zinc-100"
                      >
                        <option value="primary">Sólido</option>
                        <option value="outline">Contorno</option>
                        <option value="ghost">Link Limpo</option>
                      </select>
                      <select
                        aria-label="Alinhamento do botão"
                        value={String(d.align ?? "center")}
                        onChange={(e) => updateBlockData(block.id, { align: e.target.value })}
                        className="border border-zinc-800 bg-zinc-900 px-1.5 py-1 text-[11px] text-zinc-100"
                      >
                        <option value="left">Esquerda</option>
                        <option value="center">Centro</option>
                        <option value="right">Direita</option>
                      </select>
                      <input
                        type="color"
                        title="Cor do botão"
                        value={String(d.bgColor ?? "#F5C518")}
                        onChange={(e) => updateBlockData(block.id, { bgColor: e.target.value })}
                        className="h-7 w-full border border-zinc-800 bg-zinc-900 cursor-pointer"
                      />
                      <input
                        type="color"
                        title="Cor do texto"
                        value={String(d.textColor ?? "#000000")}
                        onChange={(e) => updateBlockData(block.id, { textColor: e.target.value })}
                        className="h-7 w-full border border-zinc-800 bg-zinc-900 cursor-pointer"
                      />
                    </div>
                  </div>
                )}

                {block.type === "split" && (
                  <div className="space-y-2.5">
                    <ImageAssetPicker
                      label="Imagem do Split"
                      value={String(d.imageUrl ?? "")}
                      onChange={(url) => updateBlockData(block.id, { imageUrl: url })}
                      galleryItems={galleryItems}
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        aria-label="Posição da imagem"
                        value={String(d.imagePosition ?? "left")}
                        onChange={(e) =>
                          updateBlockData(block.id, { imagePosition: e.target.value })
                        }
                        className="border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100"
                      >
                        <option value="left">Imagem à Esquerda</option>
                        <option value="right">Imagem à Direita</option>
                      </select>
                      <input
                        type="text"
                        value={String(d.eyebrow ?? "")}
                        onChange={(e) => updateBlockData(block.id, { eyebrow: e.target.value })}
                        placeholder="Eyebrow"
                        className="border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100 outline-none focus:border-amber-400"
                      />
                    </div>
                    <input
                      type="text"
                      value={String(d.heading ?? "")}
                      onChange={(e) => updateBlockData(block.id, { heading: e.target.value })}
                      placeholder="Título"
                      className="w-full border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100 outline-none focus:border-amber-400"
                    />
                    <textarea
                      rows={2}
                      value={String(d.body ?? "")}
                      onChange={(e) => updateBlockData(block.id, { body: e.target.value })}
                      placeholder="Descrição..."
                      className="w-full border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100 outline-none focus:border-amber-400"
                    />
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={String(d.ctaLabel ?? "")}
                        onChange={(e) => updateBlockData(block.id, { ctaLabel: e.target.value })}
                        placeholder="Botão (opcional)"
                        className="border border-zinc-800 bg-zinc-900 px-2 py-1 text-xs text-zinc-100"
                      />
                      <input
                        type="text"
                        value={String(d.ctaHref ?? "")}
                        onChange={(e) => updateBlockData(block.id, { ctaHref: e.target.value })}
                        placeholder="Link (/...)"
                        className="border border-zinc-800 bg-zinc-900 px-2 py-1 text-xs text-zinc-100"
                      />
                      <input
                        type="color"
                        title="Cor de fundo"
                        value={String(d.backgroundColor ?? "#0A0A0A")}
                        onChange={(e) =>
                          updateBlockData(block.id, { backgroundColor: e.target.value })
                        }
                        className="h-7 w-full border border-zinc-800 bg-zinc-900 cursor-pointer"
                      />
                    </div>
                  </div>
                )}

                {block.type === "spacer" && (
                  <div className="grid grid-cols-3 gap-2 items-center">
                    <select
                      aria-label="Altura do espaçador"
                      value={String(d.height ?? "md")}
                      onChange={(e) => updateBlockData(block.id, { height: e.target.value })}
                      className="border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100"
                    >
                      <option value="sm">Pequeno</option>
                      <option value="md">Médio</option>
                      <option value="lg">Grande</option>
                    </select>
                    <label className="flex items-center gap-1.5 text-xs text-zinc-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(d.showLine)}
                        onChange={(e) => updateBlockData(block.id, { showLine: e.target.checked })}
                        className="accent-amber-400"
                      />
                      Linha divisória
                    </label>
                    <input
                      type="color"
                      title="Cor da linha"
                      value={String(d.lineColor ?? "#27272A")}
                      onChange={(e) => updateBlockData(block.id, { lineColor: e.target.value })}
                      className="h-7 w-full border border-zinc-800 bg-zinc-900 cursor-pointer"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
