"use client";

import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  BarChart3,
  ChevronDown,
  ChevronRight,
  Columns2,
  Copy,
  GripVertical,
  HelpCircle,
  Image as ImageIcon,
  Images,
  LayoutGrid,
  Megaphone,
  Minus,
  MousePointerClick,
  MoveHorizontal,
  Plus,
  Sparkles,
  Trash2,
  Type,
  Video,
} from "lucide-react";
import type { ProjectGalleryItem } from "@/lib/project-gallery";
import {
  PAGE_ANIMATION_OPTIONS,
  PAGE_EASING_OPTIONS,
  PAGE_FONT_OPTIONS,
  TITLE_SHADOW_OPTIONS,
  type ManagedPageBlock,
  type ManagedPageBlockType,
} from "@/lib/site-pages";
import { ImageAssetPicker } from "./image-asset-picker";

interface PageBlocksEditorProps {
  blocks: ManagedPageBlock[];
  onChange: (nextBlocks: ManagedPageBlock[]) => void;
  galleryItems: ProjectGalleryItem[];
  accentColor: string;
  focusedBlockId?: string | null;
}

type CreatableBlockType = Exclude<ManagedPageBlockType, "component">;

const BLOCK_CATALOG: Array<{
  type: CreatableBlockType;
  label: string;
  icon: typeof Type;
}> = [
  { type: "text", label: "Texto", icon: Type },
  { type: "image", label: "Imagem", icon: ImageIcon },
  { type: "split", label: "Split", icon: Columns2 },
  { type: "bento", label: "Bento Grid", icon: Sparkles },
  { type: "marquee", label: "Marquee", icon: MoveHorizontal },
  { type: "cards", label: "Cards", icon: LayoutGrid },
  { type: "gallery", label: "Galeria", icon: Images },
  { type: "banner", label: "Banner", icon: Megaphone },
  { type: "video", label: "Vídeo", icon: Video },
  { type: "stats", label: "Métricas", icon: BarChart3 },
  { type: "faq", label: "FAQ", icon: HelpCircle },
  { type: "cta", label: "Botão CTA", icon: MousePointerClick },
  { type: "spacer", label: "Divisor", icon: Minus },
];

function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

function createDefaultBlock(type: CreatableBlockType, accentColor: string): ManagedPageBlock {
  const id = uid("blk");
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
    case "bento":
      return {
        id,
        type: "bento",
        data: {
          eyebrow: "DESTAQUES 2027",
          heading: "Grade Bento Assimétrica",
          backgroundColor: "#000000",
          cardBgColor: "#0C0C0E",
          items: [
            {
              id: uid("bento"),
              span: "wide",
              imageUrl: "",
              eyebrow: "DESTAQUE PRINCIPAL",
              title: "Card Amplo (2 Colunas)",
              description: "Layout assimétrico moderno para destacar o principal recurso da página.",
              ctaLabel: "EXPLORAR",
              ctaHref: "/lore",
            },
            {
              id: uid("bento"),
              span: "normal",
              imageUrl: "",
              eyebrow: "CARD 02",
              title: "Bloco Compacto",
              description: "Informação rápida de alto impacto.",
              ctaLabel: "",
              ctaHref: "",
            },
          ],
        },
      };
    case "marquee":
      return {
        id,
        type: "marquee",
        data: {
          items: ["THE STRATEGIST ONE", "TEMPORADA 2026", "PITWALL NOIR", "24 GRANDES PRÊMIOS"],
          speed: "normal",
          backgroundColor: "#0A0A0A",
          textColor: "#FFFFFF",
          uppercase: true,
        },
      };
    case "cards":
      return {
        id,
        type: "cards",
        data: {
          eyebrow: "VITRINE",
          heading: "Destaques em Grade",
          columns: 3,
          backgroundColor: "#000000",
          cardBgColor: "#0E0E10",
          items: [
            {
              id: uid("card"),
              imageUrl: "",
              eyebrow: "ITEM 01",
              title: "Primeiro Card",
              description: "Descrição breve e direta do primeiro destaque.",
              ctaLabel: "VER MAIS",
              ctaHref: "/",
            },
            {
              id: uid("card"),
              imageUrl: "",
              eyebrow: "ITEM 02",
              title: "Segundo Card",
              description: "Descrição breve e direta do segundo destaque.",
              ctaLabel: "VER MAIS",
              ctaHref: "/",
            },
            {
              id: uid("card"),
              imageUrl: "",
              eyebrow: "ITEM 03",
              title: "Terceiro Card",
              description: "Descrição breve e direta do terceiro destaque.",
              ctaLabel: "VER MAIS",
              ctaHref: "/",
            },
          ],
        },
      };
    case "gallery":
      return {
        id,
        type: "gallery",
        data: {
          heading: "Galeria de Imagens",
          columns: 3,
          aspectRatio: "16:9",
          backgroundColor: "#000000",
          items: [
            { id: uid("gal"), imageUrl: "", caption: "Foto 01" },
            { id: uid("gal"), imageUrl: "", caption: "Foto 02" },
            { id: uid("gal"), imageUrl: "", caption: "Foto 03" },
          ],
        },
      };
    case "video":
      return {
        id,
        type: "video",
        data: {
          heading: "Vídeo em Destaque",
          videoUrl: "",
          caption: "Cole um link do YouTube, Vimeo ou arquivo MP4.",
          width: "wide",
          backgroundColor: "#000000",
        },
      };
    case "banner":
      return {
        id,
        type: "banner",
        data: {
          eyebrow: "CHAMADA ESPECIAL",
          heading: "Destaque sua mensagem principal",
          body: "Banner em largura total com cor ou imagem de fundo e botão de ação.",
          ctaLabel: "PARTICIPAR",
          ctaHref: "/invite",
          backgroundImageUrl: "",
          backgroundColor: "#141417",
          textColor: "#FFFFFF",
          overlayOpacity: 45,
          align: "center",
        },
      };
    case "faq":
      return {
        id,
        type: "faq",
        data: {
          eyebrow: "DÚVIDAS",
          heading: "Perguntas Frequentes",
          backgroundColor: "#0A0A0A",
          items: [
            {
              id: uid("faq"),
              question: "Como funciona esta seção?",
              answer: "Clique para expandir ou recolher cada resposta automaticamente na página publicada.",
            },
          ],
        },
      };
    case "stats":
      return {
        id,
        type: "stats",
        data: {
          backgroundColor: "#0A0A0A",
          items: [
            { id: uid("st"), value: "24", label: "ETAPAS" },
            { id: uid("st"), value: "22", label: "PILOTOS" },
            { id: uid("st"), value: "11", label: "EQUIPES" },
            { id: uid("st"), value: "100%", label: "AO VIVO" },
          ],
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
      return "Texto Editorial";
    case "image":
      return "Imagem";
    case "cta":
      return "Botão CTA";
    case "split":
      return "Split (Imagem + Texto)";
    case "cards":
      return "Grade de Cards";
    case "bento":
      return "Bento Grid (2027)";
    case "marquee":
      return "Marquee / Faixa Rolante";
    case "gallery":
      return "Galeria de Imagens";
    case "video":
      return "Vídeo / Embed";
    case "banner":
      return "Banner de Destaque";
    case "faq":
      return "FAQ / Acordeão";
    case "stats":
      return "Barra de Métricas";
    case "spacer":
      return "Divisor / Espaçador";
    default:
      return "Componente";
  }
}

function getBlockSummary(block: ManagedPageBlock): string {
  const d = block.data || {};
  if (typeof d.heading === "string" && d.heading.trim()) return d.heading.trim();
  if (typeof d.label === "string" && d.label.trim()) return d.label.trim();
  if (typeof d.caption === "string" && d.caption.trim()) return d.caption.trim();
  if (Array.isArray(d.items)) return `${d.items.length} itens`;
  return "";
}

export function PageBlocksEditor({
  blocks,
  onChange,
  galleryItems,
  accentColor,
  focusedBlockId,
}: PageBlocksEditorProps) {
  const [collapsedIds, setCollapsedIds] = useState<Record<string, boolean>>({});
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);

  const toggleCollapse = (id: string) => {
    setCollapsedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const addBlock = (type: CreatableBlockType) => {
    const next = createDefaultBlock(type, accentColor);
    onChange([...blocks, next]);
  };

  const updateBlockData = (id: string, patch: Record<string, unknown>) => {
    onChange(
      blocks.map((b) => (b.id === id ? { ...b, data: { ...b.data, ...patch } } : b))
    );
  };

  const moveBlock = (from: number, to: number) => {
    if (to < 0 || to >= blocks.length || from === to) return;
    const copy = [...blocks];
    const [removed] = copy.splice(from, 1);
    copy.splice(to, 0, removed);
    onChange(copy);
  };

  const duplicateBlock = (index: number) => {
    const source = blocks[index];
    if (!source) return;
    const clone: ManagedPageBlock = {
      ...source,
      id: uid("blk"),
      data: JSON.parse(JSON.stringify(source.data || {})),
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
      {/* Add Block Palette */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] uppercase tracking-wider text-zinc-400">
            Adicionar Bloco (Arraste os blocos abaixo para reordenar)
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {BLOCK_CATALOG.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.type}
                type="button"
                onClick={() => addBlock(item.type)}
                className="inline-flex items-center gap-1 border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-[11px] font-medium text-zinc-200 hover:border-amber-400 hover:text-amber-300 transition-colors cursor-pointer"
              >
                <Icon className="h-3.5 w-3.5 text-amber-400" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {blocks.length === 0 ? (
        <div className="border border-dashed border-zinc-800 bg-zinc-950/60 p-5 text-center text-xs text-zinc-500">
          Nenhum bloco adicionado ainda. Escolha qualquer bloco acima para construir sua página
          visualmente.
        </div>
      ) : (
        <div className="space-y-2.5">
          {blocks.map((block, index) => {
            const d = block.data || {};
            const isCollapsed =
              focusedBlockId === block.id ? false : Boolean(collapsedIds[block.id]);
            const isFocused = focusedBlockId === block.id;
            const summary = getBlockSummary(block);
            const isDropTarget = dropIndex === index && dragIndex !== null && dragIndex !== index;

            return (
              <div
                key={block.id}
                draggable
                onDragStart={() => setDragIndex(index)}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dropIndex !== index) setDropIndex(index);
                }}
                onDragLeave={() => {
                  if (dropIndex === index) setDropIndex(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragIndex !== null && dragIndex !== index) {
                    moveBlock(dragIndex, index);
                  }
                  setDragIndex(null);
                  setDropIndex(null);
                }}
                onDragEnd={() => {
                  setDragIndex(null);
                  setDropIndex(null);
                }}
                className={`border bg-zinc-950/80 transition-colors ${
                  isDropTarget || isFocused
                    ? "border-amber-400 ring-1 ring-amber-400"
                    : "border-zinc-800"
                }`}
              >
                {/* Block Header Bar */}
                <div className="flex items-center justify-between gap-2 px-2.5 py-2 border-b border-zinc-800/80 bg-zinc-900/50">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      title="Arrastar para reordenar"
                      className="cursor-grab text-zinc-500 hover:text-zinc-200 shrink-0"
                    >
                      <GripVertical className="h-3.5 w-3.5" />
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleCollapse(block.id)}
                      className="flex items-center gap-1.5 min-w-0 text-left cursor-pointer"
                    >
                      {isCollapsed ? (
                        <ChevronRight className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
                      )}
                      <span className="text-[10px] font-bold text-amber-400 tabular-nums shrink-0">
                        #{index + 1}
                      </span>
                      <span className="text-xs font-semibold text-zinc-200 shrink-0">
                        {getBlockTitle(block.type)}
                      </span>
                      {summary && (
                        <span className="text-[10px] text-zinc-500 truncate">
                          — {summary}
                        </span>
                      )}
                    </button>
                  </div>

                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => moveBlock(index, index - 1)}
                      title="Mover para cima"
                      className="p-1 text-zinc-400 hover:text-zinc-100 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={index === blocks.length - 1}
                      onClick={() => moveBlock(index, index + 1)}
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

                {/* Block Body */}
                {!isCollapsed && (
                  <div className="p-3 space-y-2.5">
                    {block.type === "text" && (
                      <>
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
                            className="border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100"
                          >
                            <option value="left">Esquerda</option>
                            <option value="center">Centralizado</option>
                            <option value="right">Direita</option>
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
                            <span>Fonte</span>
                            <select
                              value={String(d.fontFamily ?? "")}
                              onChange={(e) =>
                                updateBlockData(block.id, { fontFamily: e.target.value })
                              }
                              className="w-full border border-zinc-800 bg-zinc-900 px-1.5 py-1 text-[11px] text-zinc-100"
                            >
                              <option value="">Padrão</option>
                              {PAGE_FONT_OPTIONS.map((f) => (
                                <option key={f.id} value={f.id}>
                                  {f.label}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label className="space-y-1 text-[10px] text-zinc-400">
                            <span>Cor Texto</span>
                            <input
                              type="color"
                              value={String(d.textColor ?? "#FFFFFF")}
                              onChange={(e) =>
                                updateBlockData(block.id, { textColor: e.target.value })
                              }
                              className="h-7 w-full border border-zinc-800 bg-zinc-900 cursor-pointer"
                            />
                          </label>
                          <label className="space-y-1 text-[10px] text-zinc-400">
                            <span>Cor Fundo</span>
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
                      </>
                    )}

                    {block.type === "image" && (
                      <>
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
                            className="border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100"
                          />
                          <input
                            type="text"
                            value={String(d.alt ?? "")}
                            onChange={(e) => updateBlockData(block.id, { alt: e.target.value })}
                            placeholder="Alt text"
                            className="border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <select
                            aria-label="Proporção da imagem"
                            value={String(d.aspectRatio ?? "16:9")}
                            onChange={(e) =>
                              updateBlockData(block.id, { aspectRatio: e.target.value })
                            }
                            className="border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100"
                          >
                            <option value="16:9">16:9</option>
                            <option value="21:9">Cinema 21:9</option>
                            <option value="4:3">4:3</option>
                            <option value="1:1">1:1</option>
                            <option value="auto">Original</option>
                          </select>
                          <select
                            aria-label="Largura da imagem"
                            value={String(d.width ?? "wide")}
                            onChange={(e) => updateBlockData(block.id, { width: e.target.value })}
                            className="border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100"
                          >
                            <option value="full">Largura Total</option>
                            <option value="wide">Ampla</option>
                            <option value="medium">Média</option>
                          </select>
                        </div>
                      </>
                    )}

                    {block.type === "cta" && (
                      <>
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={String(d.label ?? "")}
                            onChange={(e) => updateBlockData(block.id, { label: e.target.value })}
                            placeholder="Texto do botão"
                            className="border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100"
                          />
                          <input
                            type="text"
                            value={String(d.href ?? "")}
                            onChange={(e) => updateBlockData(block.id, { href: e.target.value })}
                            placeholder="/invite ou https://..."
                            className="border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100"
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
                            <option value="ghost">Link</option>
                          </select>
                          <select
                            aria-label="Alinhamento"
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
                            onChange={(e) =>
                              updateBlockData(block.id, { textColor: e.target.value })
                            }
                            className="h-7 w-full border border-zinc-800 bg-zinc-900 cursor-pointer"
                          />
                        </div>
                      </>
                    )}

                    {block.type === "split" && (
                      <>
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
                            className="border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100"
                          />
                        </div>
                        <input
                          type="text"
                          value={String(d.heading ?? "")}
                          onChange={(e) => updateBlockData(block.id, { heading: e.target.value })}
                          placeholder="Título"
                          className="w-full border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100"
                        />
                        <textarea
                          rows={2}
                          value={String(d.body ?? "")}
                          onChange={(e) => updateBlockData(block.id, { body: e.target.value })}
                          placeholder="Descrição..."
                          className="w-full border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100"
                        />
                        <div className="grid grid-cols-3 gap-2">
                          <input
                            type="text"
                            value={String(d.ctaLabel ?? "")}
                            onChange={(e) =>
                              updateBlockData(block.id, { ctaLabel: e.target.value })
                            }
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
                      </>
                    )}

                    {block.type === "bento" && (() => {
                      const items = Array.isArray(d.items)
                        ? (d.items as Array<Record<string, unknown>>)
                        : [];
                      const updateItem = (idx: number, patch: Record<string, unknown>) => {
                        const next = items.map((it, i) => (i === idx ? { ...it, ...patch } : it));
                        updateBlockData(block.id, { items: next });
                      };
                      return (
                        <div className="space-y-3">
                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={String(d.eyebrow ?? "")}
                              onChange={(e) =>
                                updateBlockData(block.id, { eyebrow: e.target.value })
                              }
                              placeholder="Eyebrow da seção"
                              className="border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100"
                            />
                            <input
                              type="text"
                              value={String(d.heading ?? "")}
                              onChange={(e) =>
                                updateBlockData(block.id, { heading: e.target.value })
                              }
                              placeholder="Título Bento"
                              className="border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <label className="flex items-center gap-1.5 text-[10px] text-zinc-400">
                              <span>Fundo</span>
                              <input
                                type="color"
                                value={String(d.backgroundColor ?? "#000000")}
                                onChange={(e) =>
                                  updateBlockData(block.id, { backgroundColor: e.target.value })
                                }
                                className="h-7 flex-1 border border-zinc-800 bg-zinc-900 cursor-pointer"
                              />
                            </label>
                            <label className="flex items-center gap-1.5 text-[10px] text-zinc-400">
                              <span>Card</span>
                              <input
                                type="color"
                                value={String(d.cardBgColor ?? "#0C0C0E")}
                                onChange={(e) =>
                                  updateBlockData(block.id, { cardBgColor: e.target.value })
                                }
                                className="h-7 flex-1 border border-zinc-800 bg-zinc-900 cursor-pointer"
                              />
                            </label>
                          </div>
                          <div className="space-y-2 border-t border-zinc-800 pt-2">
                            {items.map((it, idx) => (
                              <div
                                key={String(it.id ?? idx)}
                                className="border border-zinc-800 bg-zinc-900/50 p-2.5 space-y-2"
                              >
                                <div className="flex items-center justify-between text-[10px] text-zinc-400">
                                  <span className="font-semibold text-amber-300">
                                    Bento #{idx + 1}
                                  </span>
                                  <div className="flex items-center gap-2">
                                    <select
                                      aria-label="Largura do card Bento"
                                      value={String(it.span ?? "normal")}
                                      onChange={(e) =>
                                        updateItem(idx, { span: e.target.value })
                                      }
                                      className="border border-zinc-800 bg-zinc-950 px-1.5 py-0.5 text-[10px] text-zinc-200"
                                    >
                                      <option value="normal">1 Coluna</option>
                                      <option value="wide">2 Colunas (Amplo)</option>
                                    </select>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateBlockData(block.id, {
                                          items: items.filter((_, i) => i !== idx),
                                        })
                                      }
                                      className="hover:text-red-400 cursor-pointer"
                                    >
                                      Remover
                                    </button>
                                  </div>
                                </div>
                                <ImageAssetPicker
                                  label="Imagem (Opcional)"
                                  value={String(it.imageUrl ?? "")}
                                  onChange={(url) => updateItem(idx, { imageUrl: url })}
                                  galleryItems={galleryItems}
                                />
                                <div className="grid grid-cols-2 gap-2">
                                  <input
                                    type="text"
                                    value={String(it.eyebrow ?? "")}
                                    onChange={(e) => updateItem(idx, { eyebrow: e.target.value })}
                                    placeholder="Selo"
                                    className="border border-zinc-800 bg-zinc-950 px-2 py-1 text-xs text-zinc-100"
                                  />
                                  <input
                                    type="text"
                                    value={String(it.title ?? "")}
                                    onChange={(e) => updateItem(idx, { title: e.target.value })}
                                    placeholder="Título"
                                    className="border border-zinc-800 bg-zinc-950 px-2 py-1 text-xs text-zinc-100"
                                  />
                                </div>
                                <textarea
                                  rows={2}
                                  value={String(it.description ?? "")}
                                  onChange={(e) =>
                                    updateItem(idx, { description: e.target.value })
                                  }
                                  placeholder="Descrição..."
                                  className="w-full border border-zinc-800 bg-zinc-950 px-2 py-1 text-xs text-zinc-100"
                                />
                                <div className="grid grid-cols-2 gap-2">
                                  <input
                                    type="text"
                                    value={String(it.ctaLabel ?? "")}
                                    onChange={(e) => updateItem(idx, { ctaLabel: e.target.value })}
                                    placeholder="Botão (opcional)"
                                    className="border border-zinc-800 bg-zinc-950 px-2 py-1 text-xs text-zinc-100"
                                  />
                                  <input
                                    type="text"
                                    value={String(it.ctaHref ?? "")}
                                    onChange={(e) => updateItem(idx, { ctaHref: e.target.value })}
                                    placeholder="Link (/...)"
                                    className="border border-zinc-800 bg-zinc-950 px-2 py-1 text-xs text-zinc-100"
                                  />
                                </div>
                              </div>
                            ))}
                            <button
                              type="button"
                              onClick={() =>
                                updateBlockData(block.id, {
                                  items: [
                                    ...items,
                                    {
                                      id: uid("bento"),
                                      span: "normal",
                                      imageUrl: "",
                                      eyebrow: "",
                                      title: `Item ${items.length + 1}`,
                                      description: "",
                                      ctaLabel: "",
                                      ctaHref: "",
                                    },
                                  ],
                                })
                              }
                              className="inline-flex items-center gap-1 border border-dashed border-zinc-700 px-2.5 py-1.5 text-[11px] text-amber-300 hover:border-amber-400 cursor-pointer"
                            >
                              <Plus className="h-3 w-3" />
                              Adicionar Card Bento
                            </button>
                          </div>
                        </div>
                      );
                    })()}

                    {block.type === "marquee" && (() => {
                      const items = Array.isArray(d.items) ? (d.items as string[]) : [];
                      return (
                        <div className="space-y-2.5">
                          <div className="space-y-1">
                            <label className="text-[10px] uppercase tracking-wider text-zinc-400">
                              Itens da Faixa Rolante (separe com | )
                            </label>
                            <input
                              type="text"
                              value={items.join(" | ")}
                              onChange={(e) =>
                                updateBlockData(block.id, {
                                  items: e.target.value
                                    .split("|")
                                    .map((s) => s.trim())
                                    .filter(Boolean),
                                })
                              }
                              placeholder="THE STRATEGIST ONE | TEMPORADA 2026 | PITWALL NOIR"
                              className="w-full border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100"
                            />
                          </div>
                          <div className="grid grid-cols-4 gap-2 items-center">
                            <select
                              aria-label="Velocidade do Marquee"
                              value={String(d.speed ?? "normal")}
                              onChange={(e) => updateBlockData(block.id, { speed: e.target.value })}
                              className="border border-zinc-800 bg-zinc-900 px-1.5 py-1 text-[11px] text-zinc-100"
                            >
                              <option value="slow">Lento</option>
                              <option value="normal">Normal</option>
                              <option value="fast">Rápido</option>
                            </select>
                            <input
                              type="color"
                              title="Cor de fundo"
                              value={String(d.backgroundColor ?? "#0A0A0A")}
                              onChange={(e) =>
                                updateBlockData(block.id, { backgroundColor: e.target.value })
                              }
                              className="h-7 w-full border border-zinc-800 bg-zinc-900 cursor-pointer"
                            />
                            <input
                              type="color"
                              title="Cor do texto"
                              value={String(d.textColor ?? "#FFFFFF")}
                              onChange={(e) =>
                                updateBlockData(block.id, { textColor: e.target.value })
                              }
                              className="h-7 w-full border border-zinc-800 bg-zinc-900 cursor-pointer"
                            />
                            <label className="flex items-center gap-1 text-[10px] text-zinc-300 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={d.uppercase !== false}
                                onChange={(e) =>
                                  updateBlockData(block.id, { uppercase: e.target.checked })
                                }
                                className="accent-amber-400"
                              />
                              MAIÚSC.
                            </label>
                          </div>
                        </div>
                      );
                    })()}

                    {block.type === "cards" && (() => {
                      const items = Array.isArray(d.items)
                        ? (d.items as Array<Record<string, unknown>>)
                        : [];
                      const updateItem = (idx: number, patch: Record<string, unknown>) => {
                        const next = items.map((it, i) => (i === idx ? { ...it, ...patch } : it));
                        updateBlockData(block.id, { items: next });
                      };
                      const addItem = () => {
                        updateBlockData(block.id, {
                          items: [
                            ...items,
                            {
                              id: uid("card"),
                              imageUrl: "",
                              eyebrow: "",
                              title: `Card ${items.length + 1}`,
                              description: "",
                              ctaLabel: "",
                              ctaHref: "",
                            },
                          ],
                        });
                      };
                      const removeItem = (idx: number) => {
                        updateBlockData(block.id, { items: items.filter((_, i) => i !== idx) });
                      };
                      return (
                        <div className="space-y-3">
                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={String(d.eyebrow ?? "")}
                              onChange={(e) =>
                                updateBlockData(block.id, { eyebrow: e.target.value })
                              }
                              placeholder="Eyebrow da seção"
                              className="border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100"
                            />
                            <input
                              type="text"
                              value={String(d.heading ?? "")}
                              onChange={(e) =>
                                updateBlockData(block.id, { heading: e.target.value })
                              }
                              placeholder="Título da seção"
                              className="border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100"
                            />
                          </div>
                          <div className="grid grid-cols-3 gap-2">
                            <select
                              aria-label="Colunas"
                              value={Number(d.columns ?? 3)}
                              onChange={(e) =>
                                updateBlockData(block.id, { columns: Number(e.target.value) })
                              }
                              className="border border-zinc-800 bg-zinc-900 px-2 py-1 text-xs text-zinc-100"
                            >
                              <option value={2}>2 Colunas</option>
                              <option value={3}>3 Colunas</option>
                              <option value={4}>4 Colunas</option>
                            </select>
                            <label className="flex items-center gap-1.5 text-[10px] text-zinc-400">
                              <span>Fundo</span>
                              <input
                                type="color"
                                value={String(d.backgroundColor ?? "#000000")}
                                onChange={(e) =>
                                  updateBlockData(block.id, { backgroundColor: e.target.value })
                                }
                                className="h-7 flex-1 border border-zinc-800 bg-zinc-900 cursor-pointer"
                              />
                            </label>
                            <label className="flex items-center gap-1.5 text-[10px] text-zinc-400">
                              <span>Card</span>
                              <input
                                type="color"
                                value={String(d.cardBgColor ?? "#0E0E10")}
                                onChange={(e) =>
                                  updateBlockData(block.id, { cardBgColor: e.target.value })
                                }
                                className="h-7 flex-1 border border-zinc-800 bg-zinc-900 cursor-pointer"
                              />
                            </label>
                          </div>

                          <div className="space-y-2 border-t border-zinc-800 pt-2">
                            {items.map((it, idx) => (
                              <div
                                key={String(it.id ?? idx)}
                                className="border border-zinc-800/90 bg-zinc-900/50 p-2.5 space-y-2"
                              >
                                <div className="flex items-center justify-between text-[10px] text-zinc-400">
                                  <span className="font-semibold text-amber-300">
                                    Card #{idx + 1}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => removeItem(idx)}
                                    className="text-zinc-500 hover:text-red-400 cursor-pointer"
                                  >
                                    Remover
                                  </button>
                                </div>
                                <ImageAssetPicker
                                  label="Imagem do Card"
                                  value={String(it.imageUrl ?? "")}
                                  onChange={(url) => updateItem(idx, { imageUrl: url })}
                                  galleryItems={galleryItems}
                                />
                                <div className="grid grid-cols-2 gap-2">
                                  <input
                                    type="text"
                                    value={String(it.eyebrow ?? "")}
                                    onChange={(e) => updateItem(idx, { eyebrow: e.target.value })}
                                    placeholder="Selo / Eyebrow"
                                    className="border border-zinc-800 bg-zinc-950 px-2 py-1 text-xs text-zinc-100"
                                  />
                                  <input
                                    type="text"
                                    value={String(it.title ?? "")}
                                    onChange={(e) => updateItem(idx, { title: e.target.value })}
                                    placeholder="Título do Card"
                                    className="border border-zinc-800 bg-zinc-950 px-2 py-1 text-xs text-zinc-100"
                                  />
                                </div>
                                <textarea
                                  rows={2}
                                  value={String(it.description ?? "")}
                                  onChange={(e) =>
                                    updateItem(idx, { description: e.target.value })
                                  }
                                  placeholder="Descrição..."
                                  className="w-full border border-zinc-800 bg-zinc-950 px-2 py-1 text-xs text-zinc-100"
                                />
                                <div className="grid grid-cols-2 gap-2">
                                  <input
                                    type="text"
                                    value={String(it.ctaLabel ?? "")}
                                    onChange={(e) => updateItem(idx, { ctaLabel: e.target.value })}
                                    placeholder="Botão (opcional)"
                                    className="border border-zinc-800 bg-zinc-950 px-2 py-1 text-xs text-zinc-100"
                                  />
                                  <input
                                    type="text"
                                    value={String(it.ctaHref ?? "")}
                                    onChange={(e) => updateItem(idx, { ctaHref: e.target.value })}
                                    placeholder="Link (/...)"
                                    className="border border-zinc-800 bg-zinc-950 px-2 py-1 text-xs text-zinc-100"
                                  />
                                </div>
                              </div>
                            ))}
                            <button
                              type="button"
                              onClick={addItem}
                              className="inline-flex items-center gap-1 border border-dashed border-zinc-700 px-2.5 py-1.5 text-[11px] text-amber-300 hover:border-amber-400 cursor-pointer"
                            >
                              <Plus className="h-3 w-3" />
                              Adicionar Card
                            </button>
                          </div>
                        </div>
                      );
                    })()}

                    {block.type === "gallery" && (() => {
                      const items = Array.isArray(d.items)
                        ? (d.items as Array<Record<string, unknown>>)
                        : [];
                      const updateItem = (idx: number, patch: Record<string, unknown>) => {
                        const next = items.map((it, i) => (i === idx ? { ...it, ...patch } : it));
                        updateBlockData(block.id, { items: next });
                      };
                      return (
                        <div className="space-y-3">
                          <input
                            type="text"
                            value={String(d.heading ?? "")}
                            onChange={(e) => updateBlockData(block.id, { heading: e.target.value })}
                            placeholder="Título da Galeria"
                            className="w-full border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100"
                          />
                          <div className="grid grid-cols-3 gap-2">
                            <select
                              aria-label="Colunas da galeria"
                              value={Number(d.columns ?? 3)}
                              onChange={(e) =>
                                updateBlockData(block.id, { columns: Number(e.target.value) })
                              }
                              className="border border-zinc-800 bg-zinc-900 px-2 py-1 text-xs text-zinc-100"
                            >
                              <option value={2}>2 Colunas</option>
                              <option value={3}>3 Colunas</option>
                              <option value={4}>4 Colunas</option>
                            </select>
                            <select
                              aria-label="Proporção"
                              value={String(d.aspectRatio ?? "16:9")}
                              onChange={(e) =>
                                updateBlockData(block.id, { aspectRatio: e.target.value })
                              }
                              className="border border-zinc-800 bg-zinc-900 px-2 py-1 text-xs text-zinc-100"
                            >
                              <option value="16:9">16:9</option>
                              <option value="4:3">4:3</option>
                              <option value="1:1">1:1</option>
                            </select>
                            <input
                              type="color"
                              title="Cor de fundo"
                              value={String(d.backgroundColor ?? "#000000")}
                              onChange={(e) =>
                                updateBlockData(block.id, { backgroundColor: e.target.value })
                              }
                              className="h-7 w-full border border-zinc-800 bg-zinc-900 cursor-pointer"
                            />
                          </div>
                          <div className="space-y-2 border-t border-zinc-800 pt-2">
                            {items.map((it, idx) => (
                              <div
                                key={String(it.id ?? idx)}
                                className="border border-zinc-800/90 bg-zinc-900/50 p-2 space-y-2"
                              >
                                <div className="flex justify-between text-[10px] text-zinc-400">
                                  <span className="text-amber-300 font-semibold">
                                    Foto #{idx + 1}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateBlockData(block.id, {
                                        items: items.filter((_, i) => i !== idx),
                                      })
                                    }
                                    className="hover:text-red-400 cursor-pointer"
                                  >
                                    Remover
                                  </button>
                                </div>
                                <ImageAssetPicker
                                  label="Imagem"
                                  value={String(it.imageUrl ?? "")}
                                  onChange={(url) => updateItem(idx, { imageUrl: url })}
                                  galleryItems={galleryItems}
                                />
                                <input
                                  type="text"
                                  value={String(it.caption ?? "")}
                                  onChange={(e) => updateItem(idx, { caption: e.target.value })}
                                  placeholder="Legenda"
                                  className="w-full border border-zinc-800 bg-zinc-950 px-2 py-1 text-xs text-zinc-100"
                                />
                              </div>
                            ))}
                            <button
                              type="button"
                              onClick={() =>
                                updateBlockData(block.id, {
                                  items: [
                                    ...items,
                                    { id: uid("gal"), imageUrl: "", caption: "" },
                                  ],
                                })
                              }
                              className="inline-flex items-center gap-1 border border-dashed border-zinc-700 px-2.5 py-1.5 text-[11px] text-amber-300 hover:border-amber-400 cursor-pointer"
                            >
                              <Plus className="h-3 w-3" />
                              Adicionar Foto
                            </button>
                          </div>
                        </div>
                      );
                    })()}

                    {block.type === "video" && (
                      <>
                        <input
                          type="text"
                          value={String(d.heading ?? "")}
                          onChange={(e) => updateBlockData(block.id, { heading: e.target.value })}
                          placeholder="Título do Vídeo (opcional)"
                          className="w-full border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100"
                        />
                        <input
                          type="text"
                          value={String(d.videoUrl ?? "")}
                          onChange={(e) => updateBlockData(block.id, { videoUrl: e.target.value })}
                          placeholder="https://youtube.com/watch?v=... ou Vimeo ou .mp4"
                          className="w-full border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100"
                        />
                        <div className="grid grid-cols-3 gap-2">
                          <input
                            type="text"
                            value={String(d.caption ?? "")}
                            onChange={(e) => updateBlockData(block.id, { caption: e.target.value })}
                            placeholder="Legenda"
                            className="col-span-2 border border-zinc-800 bg-zinc-900 px-2 py-1 text-xs text-zinc-100"
                          />
                          <select
                            aria-label="Largura do vídeo"
                            value={String(d.width ?? "wide")}
                            onChange={(e) => updateBlockData(block.id, { width: e.target.value })}
                            className="border border-zinc-800 bg-zinc-900 px-2 py-1 text-xs text-zinc-100"
                          >
                            <option value="full">Total</option>
                            <option value="wide">Ampla</option>
                            <option value="medium">Média</option>
                          </select>
                        </div>
                      </>
                    )}

                    {block.type === "banner" && (
                      <>
                        <ImageAssetPicker
                          label="Imagem de Fundo do Banner (Opcional)"
                          value={String(d.backgroundImageUrl ?? "")}
                          onChange={(url) =>
                            updateBlockData(block.id, { backgroundImageUrl: url })
                          }
                          galleryItems={galleryItems}
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={String(d.eyebrow ?? "")}
                            onChange={(e) => updateBlockData(block.id, { eyebrow: e.target.value })}
                            placeholder="Eyebrow"
                            className="border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100"
                          />
                          <select
                            aria-label="Alinhamento do banner"
                            value={String(d.align ?? "center")}
                            onChange={(e) => updateBlockData(block.id, { align: e.target.value })}
                            className="border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100"
                          >
                            <option value="left">Esquerda</option>
                            <option value="center">Centro</option>
                            <option value="right">Direita</option>
                          </select>
                        </div>
                        <input
                          type="text"
                          value={String(d.heading ?? "")}
                          onChange={(e) => updateBlockData(block.id, { heading: e.target.value })}
                          placeholder="Chamada Principal"
                          className="w-full border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100"
                        />
                        <textarea
                          rows={2}
                          value={String(d.body ?? "")}
                          onChange={(e) => updateBlockData(block.id, { body: e.target.value })}
                          placeholder="Texto de apoio..."
                          className="w-full border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={String(d.ctaLabel ?? "")}
                            onChange={(e) =>
                              updateBlockData(block.id, { ctaLabel: e.target.value })
                            }
                            placeholder="Texto do botão"
                            className="border border-zinc-800 bg-zinc-900 px-2 py-1 text-xs text-zinc-100"
                          />
                          <input
                            type="text"
                            value={String(d.ctaHref ?? "")}
                            onChange={(e) => updateBlockData(block.id, { ctaHref: e.target.value })}
                            placeholder="Link (/...)"
                            className="border border-zinc-800 bg-zinc-900 px-2 py-1 text-xs text-zinc-100"
                          />
                        </div>
                        <div className="grid grid-cols-3 gap-2 items-center">
                          <label className="text-[10px] text-zinc-400 space-y-1">
                            <span>Fundo</span>
                            <input
                              type="color"
                              value={String(d.backgroundColor ?? "#141417")}
                              onChange={(e) =>
                                updateBlockData(block.id, { backgroundColor: e.target.value })
                              }
                              className="h-7 w-full border border-zinc-800 bg-zinc-900 cursor-pointer"
                            />
                          </label>
                          <label className="text-[10px] text-zinc-400 space-y-1">
                            <span>Texto</span>
                            <input
                              type="color"
                              value={String(d.textColor ?? "#FFFFFF")}
                              onChange={(e) =>
                                updateBlockData(block.id, { textColor: e.target.value })
                              }
                              className="h-7 w-full border border-zinc-800 bg-zinc-900 cursor-pointer"
                            />
                          </label>
                          <label className="text-[10px] text-zinc-400 space-y-1">
                            <span>Overlay ({Number(d.overlayOpacity ?? 45)}%)</span>
                            <input
                              type="range"
                              min={0}
                              max={90}
                              step={5}
                              value={Number(d.overlayOpacity ?? 45)}
                              onChange={(e) =>
                                updateBlockData(block.id, {
                                  overlayOpacity: Number(e.target.value),
                                })
                              }
                              className="w-full accent-amber-400"
                            />
                          </label>
                        </div>
                      </>
                    )}

                    {block.type === "faq" && (() => {
                      const items = Array.isArray(d.items)
                        ? (d.items as Array<Record<string, unknown>>)
                        : [];
                      const updateItem = (idx: number, patch: Record<string, unknown>) => {
                        const next = items.map((it, i) => (i === idx ? { ...it, ...patch } : it));
                        updateBlockData(block.id, { items: next });
                      };
                      return (
                        <div className="space-y-2.5">
                          <div className="grid grid-cols-3 gap-2">
                            <input
                              type="text"
                              value={String(d.eyebrow ?? "")}
                              onChange={(e) =>
                                updateBlockData(block.id, { eyebrow: e.target.value })
                              }
                              placeholder="Eyebrow"
                              className="border border-zinc-800 bg-zinc-900 px-2 py-1 text-xs text-zinc-100"
                            />
                            <input
                              type="text"
                              value={String(d.heading ?? "")}
                              onChange={(e) =>
                                updateBlockData(block.id, { heading: e.target.value })
                              }
                              placeholder="Título FAQ"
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
                          {items.map((it, idx) => (
                            <div
                              key={String(it.id ?? idx)}
                              className="border border-zinc-800 bg-zinc-900/50 p-2 space-y-1.5"
                            >
                              <div className="flex justify-between text-[10px] text-zinc-400">
                                <span className="text-amber-300 font-semibold">
                                  Pergunta #{idx + 1}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateBlockData(block.id, {
                                      items: items.filter((_, i) => i !== idx),
                                    })
                                  }
                                  className="hover:text-red-400 cursor-pointer"
                                >
                                  Remover
                                </button>
                              </div>
                              <input
                                type="text"
                                value={String(it.question ?? "")}
                                onChange={(e) => updateItem(idx, { question: e.target.value })}
                                placeholder="Pergunta..."
                                className="w-full border border-zinc-800 bg-zinc-950 px-2 py-1 text-xs text-zinc-100"
                              />
                              <textarea
                                rows={2}
                                value={String(it.answer ?? "")}
                                onChange={(e) => updateItem(idx, { answer: e.target.value })}
                                placeholder="Resposta..."
                                className="w-full border border-zinc-800 bg-zinc-950 px-2 py-1 text-xs text-zinc-100"
                              />
                            </div>
                          ))}
                          <button
                            type="button"
                            onClick={() =>
                              updateBlockData(block.id, {
                                items: [
                                  ...items,
                                  { id: uid("faq"), question: "Nova pergunta?", answer: "" },
                                ],
                              })
                            }
                            className="inline-flex items-center gap-1 border border-dashed border-zinc-700 px-2.5 py-1.5 text-[11px] text-amber-300 hover:border-amber-400 cursor-pointer"
                          >
                            <Plus className="h-3 w-3" />
                            Adicionar Pergunta
                          </button>
                        </div>
                      );
                    })()}

                    {block.type === "stats" && (() => {
                      const items = Array.isArray(d.items)
                        ? (d.items as Array<Record<string, unknown>>)
                        : [];
                      const updateItem = (idx: number, patch: Record<string, unknown>) => {
                        const next = items.map((it, i) => (i === idx ? { ...it, ...patch } : it));
                        updateBlockData(block.id, { items: next });
                      };
                      return (
                        <div className="space-y-2">
                          <label className="flex items-center gap-2 text-[10px] text-zinc-400">
                            <span>Cor de fundo da faixa</span>
                            <input
                              type="color"
                              value={String(d.backgroundColor ?? "#0A0A0A")}
                              onChange={(e) =>
                                updateBlockData(block.id, { backgroundColor: e.target.value })
                              }
                              className="h-6 w-12 border border-zinc-800 bg-zinc-900 cursor-pointer"
                            />
                          </label>
                          {items.map((it, idx) => (
                            <div key={String(it.id ?? idx)} className="grid grid-cols-12 gap-1.5">
                              <input
                                type="text"
                                value={String(it.value ?? "")}
                                onChange={(e) => updateItem(idx, { value: e.target.value })}
                                placeholder="Ex: 24"
                                className="col-span-4 border border-zinc-800 bg-zinc-900 px-2 py-1 text-xs text-zinc-100"
                              />
                              <input
                                type="text"
                                value={String(it.label ?? "")}
                                onChange={(e) => updateItem(idx, { label: e.target.value })}
                                placeholder="Ex: GRANDES PRÊMIOS"
                                className="col-span-7 border border-zinc-800 bg-zinc-900 px-2 py-1 text-xs text-zinc-100"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  updateBlockData(block.id, {
                                    items: items.filter((_, i) => i !== idx),
                                  })
                                }
                                className="col-span-1 text-zinc-500 hover:text-red-400 cursor-pointer"
                              >
                                ×
                              </button>
                            </div>
                          ))}
                          {items.length < 6 && (
                            <button
                              type="button"
                              onClick={() =>
                                updateBlockData(block.id, {
                                  items: [
                                    ...items,
                                    { id: uid("st"), value: "100%", label: "MÉTRICA" },
                                  ],
                                })
                              }
                              className="inline-flex items-center gap-1 border border-dashed border-zinc-700 px-2.5 py-1 text-[11px] text-amber-300 hover:border-amber-400 cursor-pointer"
                            >
                              <Plus className="h-3 w-3" />
                              Adicionar Métrica
                            </button>
                          )}
                        </div>
                      );
                    })()}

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
                            onChange={(e) =>
                              updateBlockData(block.id, { showLine: e.target.checked })
                            }
                            className="accent-amber-400"
                          />
                          Linha divisória
                        </label>
                        <input
                          type="color"
                          title="Cor da linha"
                          value={String(d.lineColor ?? "#27272A")}
                          onChange={(e) =>
                            updateBlockData(block.id, { lineColor: e.target.value })
                          }
                          className="h-7 w-full border border-zinc-800 bg-zinc-900 cursor-pointer"
                        />
                      </div>
                    )}

                    {/* Efeitos CSS por Bloco (Animação + Easing + Text-Shadow) */}
                    {block.type !== "spacer" && (
                      <div className="border-t border-zinc-800/80 pt-2.5 grid grid-cols-2 sm:grid-cols-4 gap-2">
                        <label className="space-y-1 text-[10px] text-zinc-400">
                          <span>Animação CSS</span>
                          <select
                            value={String(d.animation ?? "none")}
                            onChange={(e) =>
                              updateBlockData(block.id, { animation: e.target.value })
                            }
                            className="w-full border border-zinc-800 bg-zinc-900 px-1.5 py-1 text-[11px] text-zinc-100"
                          >
                            {PAGE_ANIMATION_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="space-y-1 text-[10px] text-zinc-400">
                          <span>Curva (Easing)</span>
                          <select
                            value={String(d.animationEasing ?? "ease-out")}
                            onChange={(e) =>
                              updateBlockData(block.id, { animationEasing: e.target.value })
                            }
                            className="w-full border border-zinc-800 bg-zinc-900 px-1.5 py-1 text-[11px] text-zinc-100"
                          >
                            {PAGE_EASING_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="space-y-1 text-[10px] text-zinc-400">
                          <span>Duração</span>
                          <select
                            value={Number(d.animationDurationMs ?? 700)}
                            onChange={(e) =>
                              updateBlockData(block.id, {
                                animationDurationMs: Number(e.target.value),
                              })
                            }
                            className="w-full border border-zinc-800 bg-zinc-900 px-1.5 py-1 text-[11px] text-zinc-100"
                          >
                            <option value={300}>300ms</option>
                            <option value={500}>500ms</option>
                            <option value={700}>700ms</option>
                            <option value={1000}>1000ms</option>
                            <option value={1400}>1400ms</option>
                          </select>
                        </label>
                        <label className="space-y-1 text-[10px] text-zinc-400">
                          <span>Text-Shadow</span>
                          <select
                            value={String(d.textShadow ?? "none")}
                            onChange={(e) =>
                              updateBlockData(block.id, { textShadow: e.target.value })
                            }
                            className="w-full border border-zinc-800 bg-zinc-900 px-1.5 py-1 text-[11px] text-zinc-100"
                          >
                            {TITLE_SHADOW_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>
                    )}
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
