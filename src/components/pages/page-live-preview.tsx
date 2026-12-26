"use client";

import { useEffect, useState } from "react";
import { ChevronDown, Eye, Monitor, Play, PlayCircle, Smartphone, Volume2 } from "lucide-react";
import {
  PAGE_ANIMATION_KEYFRAMES_CSS,
  buildAnimationStyle,
  buildBackgroundAnimationStyle,
  buildCustomCodeSrcDoc,
  buildGoogleFontsUrl,
  getBackgroundFilterCss,
  getTitleTextShadowCss,
  parseVideoEmbedUrl,
  type ContentMaxWidthKey,
  type ManagedHeroAction,
  type ManagedPageAudio,
  type ManagedPageBlock,
  type ManagedPageCustomCode,
  type ManagedPageStyle,
  type PageFontId,
  type TitlePosition,
  type TitleShadowKey,
  type TitleSizeKey,
  type TitleTrackingKey,
} from "@/lib/site-pages";

interface PageLivePreviewProps {
  path: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  heroActions?: ManagedHeroAction[];
  backgroundImageUrl: string;
  showNavbar: boolean;
  showAuthBar: boolean;
  showFooter: boolean;
  titlePosition: TitlePosition;
  style: ManagedPageStyle;
  blocks: ManagedPageBlock[];
  customCode?: ManagedPageCustomCode;
  audio?: ManagedPageAudio;
  onSelectSection?: (target: { type: "hero" } | { type: "block"; blockId: string }) => void;
}

function getPreviewPositionClasses(position: TitlePosition): string {
  switch (position) {
    case "top-left":
      return "items-start justify-start text-left";
    case "top-center":
      return "items-start justify-center text-center";
    case "top-right":
      return "items-start justify-end text-right";
    case "center-left":
      return "items-center justify-start text-left";
    case "center":
      return "items-center justify-center text-center";
    case "center-right":
      return "items-center justify-end text-right";
    case "bottom-left":
      return "items-end justify-start text-left";
    case "bottom-center":
      return "items-end justify-center text-center";
    case "bottom-right":
      return "items-end justify-end text-right";
  }
}

function getPreviewTitleSizePx(size: TitleSizeKey, isMobile: boolean): string {
  const map: Record<TitleSizeKey, [string, string]> = {
    sm: ["1.25rem", "1.6rem"],
    md: ["1.55rem", "2.15rem"],
    lg: ["1.85rem", "2.75rem"],
    xl: ["2.15rem", "3.35rem"],
    "2xl": ["2.5rem", "4.1rem"],
  };
  return isMobile ? map[size][0] : map[size][1];
}

function getTrackingCss(tracking: TitleTrackingKey): string {
  switch (tracking) {
    case "tight":
      return "-0.02em";
    case "normal":
      return "0.04em";
    case "wide":
      return "0.1em";
    case "widest":
      return "0.18em";
  }
}

function getContentWidthClass(width: ContentMaxWidthKey): string {
  switch (width) {
    case "sm":
      return "max-w-[55%]";
    case "md":
      return "max-w-[72%]";
    case "lg":
      return "max-w-[86%]";
    case "full":
      return "max-w-full";
  }
}

function hexToRgba(hex: string, opacityPercent: number): string {
  const clean = hex.replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return `rgba(0,0,0,${opacityPercent / 100})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${opacityPercent / 100})`;
}

export function PageLivePreview({
  path,
  eyebrow,
  title,
  subtitle,
  heroActions = [],
  backgroundImageUrl,
  showNavbar,
  showAuthBar,
  showFooter,
  titlePosition,
  style,
  blocks,
  customCode,
  audio,
  onSelectSection,
}: PageLivePreviewProps) {
  const [viewport, setViewport] = useState<"desktop" | "mobile">("desktop");
  const [openFaq, setOpenFaq] = useState<Record<string, boolean>>({});
  const [animReplayKey, setAnimReplayKey] = useState(0);
  const isMobile = viewport === "mobile";

  const blockFonts = blocks
    .map((b) => (typeof b.data?.fontFamily === "string" ? (b.data.fontFamily as PageFontId) : null))
    .filter(Boolean);
  const fontsUrl = buildGoogleFontsUrl([style.headingFont, style.bodyFont, ...blockFonts]);

  useEffect(() => {
    if (!fontsUrl) return;
    const linkId = "mp-page-studio-preview-fonts";
    let link = document.getElementById(linkId) as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement("link");
      link.id = linkId;
      link.rel = "stylesheet";
      document.head.appendChild(link);
    }
    if (link.href !== fontsUrl) {
      link.href = fontsUrl;
    }
  }, [fontsUrl]);

  const alignClass = titlePosition.endsWith("left")
    ? "items-start"
    : titlePosition.endsWith("right")
      ? "items-end"
      : "items-center";

  return (
    <div className="border border-zinc-800 bg-zinc-950 p-4 space-y-3">
      <style>{PAGE_ANIMATION_KEYFRAMES_CSS}</style>
      <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-400">
        <span className="inline-flex items-center gap-1.5 uppercase tracking-wider font-semibold text-zinc-200">
          <Eye className="h-3.5 w-3.5 text-amber-400" />
          Preview ao Vivo · <span className="text-amber-300">{path}</span>
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAnimReplayKey((k) => k + 1)}
            title="Reproduzir animações CSS no preview"
            className="inline-flex items-center gap-1 border border-zinc-800 bg-zinc-900 px-2 py-1 text-[10px] text-zinc-300 hover:border-amber-400 hover:text-amber-300 cursor-pointer"
          >
            <Play className="h-3 w-3" />
            Animar
          </button>
          <div className="inline-flex border border-zinc-800 bg-zinc-900">
          <button
            type="button"
            onClick={() => setViewport("desktop")}
            className={`inline-flex items-center gap-1 px-2 py-1 text-[10px] cursor-pointer ${
              !isMobile
                ? "bg-amber-400 text-zinc-950 font-semibold"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <Monitor className="h-3 w-3" />
            Desktop
          </button>
          <button
            type="button"
            onClick={() => setViewport("mobile")}
            className={`inline-flex items-center gap-1 px-2 py-1 text-[10px] cursor-pointer ${
              isMobile
                ? "bg-amber-400 text-zinc-950 font-semibold"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <Smartphone className="h-3 w-3" />
            Mobile
          </button>
        </div>
        </div>
      </div>

      <div className="flex justify-center bg-zinc-900/50 border border-zinc-800/80 p-2 max-h-[700px] overflow-y-auto">
        <div
          className={`w-full border border-zinc-800 overflow-hidden flex flex-col transition-all ${
            isMobile ? "max-w-[360px]" : "max-w-full"
          }`}
          style={{
            backgroundColor: style.backgroundColor,
            fontFamily: `"${style.bodyFont}", sans-serif`,
          }}
        >
          {showNavbar && (
            <div className="h-8 bg-black border-b border-zinc-800 px-3 flex items-center justify-between text-[9px] uppercase tracking-wider text-zinc-300 shrink-0">
              <span className="font-bold italic" style={{ color: style.accentColor }}>
                TS1 NAVBAR
              </span>
              <span className="text-zinc-500">PITWALL · NEWS · LORE</span>
            </div>
          )}

          {path === "/" && showAuthBar && (
            <div className="h-7 bg-zinc-950 border-b border-zinc-800 px-3 flex items-center justify-between text-[8px] uppercase tracking-wider text-zinc-400 shrink-0">
              <span>PRÓXIMO GP</span>
              <span className="flex items-center gap-2">
                <span>ENTRAR</span>
                <span
                  className="px-1.5 py-0.5 font-bold text-black"
                  style={{ backgroundColor: style.accentColor }}
                >
                  ALISTAR-SE
                </span>
              </span>
            </div>
          )}

          {/* Custom HTML/CSS/JS Sandbox Mode OR Visual Hero + Blocks */}
          {customCode?.enabled ? (
            <iframe
              title={`Preview HTML ${path}`}
              srcDoc={buildCustomCodeSrcDoc(customCode)}
              sandbox="allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox"
              className="w-full min-h-[460px] border-0 bg-black"
            />
          ) : (
            <>
          {/* Hero Stage (Click-to-Edit) */}
          <div
            onClick={() => onSelectSection?.({ type: "hero" })}
            title="Clique para editar o Hero"
            className={`group relative w-full min-h-[260px] sm:min-h-[320px] overflow-hidden flex p-6 cursor-pointer hover:ring-1 hover:ring-inset hover:ring-amber-400/70 ${getPreviewPositionClasses(
              titlePosition
            )}`}
            style={{
              backgroundColor: style.backgroundColor,
            }}
          >
            {backgroundImageUrl.trim() && (
              <div
                key={`bg-anim-${animReplayKey}-${style.backgroundAnimation}-${style.backgroundFilter}`}
                className="absolute inset-0 bg-no-repeat pointer-events-none"
                style={{
                  backgroundImage: `url("${backgroundImageUrl.trim()}")`,
                  backgroundPosition: style.backgroundPosition,
                  backgroundSize: style.backgroundSize,
                  filter: getBackgroundFilterCss(style.backgroundFilter),
                  transform:
                    style.backgroundFilter === "blur-sm" || style.backgroundFilter === "blur-md"
                      ? "scale(1.06)"
                      : undefined,
                  ...buildBackgroundAnimationStyle(style.backgroundAnimation),
                }}
              />
            )}
            {style.overlayOpacity > 0 && (
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  backgroundColor: hexToRgba(style.overlayColor, style.overlayOpacity),
                }}
              />
            )}

            <div
              key={`hero-anim-${animReplayKey}-${style.heroAnimation}-${style.heroEasing}-${style.heroDurationMs}`}
              className={`relative z-10 flex flex-col gap-2 ${alignClass} ${getContentWidthClass(
                style.contentMaxWidth
              )}`}
              style={buildAnimationStyle({
                effect: style.heroAnimation,
                easing: style.heroEasing,
                durationMs: style.heroDurationMs,
                delayMs: style.heroDelayMs,
              })}
            >
              {eyebrow.trim() && (
                <div
                  className="text-[10px] font-bold uppercase tracking-[0.2em]"
                  style={{ color: style.accentColor }}
                >
                  {eyebrow.trim()}
                </div>
              )}

              <div
                className="leading-[0.98]"
                style={{
                  fontFamily: `"${style.headingFont}", sans-serif`,
                  fontSize: getPreviewTitleSizePx(style.titleSize, isMobile),
                  fontWeight: Number(style.titleWeight),
                  fontStyle: style.titleItalic ? "italic" : "normal",
                  textTransform: style.titleUppercase ? "uppercase" : "none",
                  letterSpacing: getTrackingCss(style.titleTracking),
                  color: style.titleColor,
                  WebkitTextStroke: style.titleStroke ? "1.5px #000000" : undefined,
                  paintOrder: style.titleStroke ? "stroke fill" : undefined,
                  textShadow: getTitleTextShadowCss(
                    style.titleShadow,
                    style.titleStroke,
                    style.accentColor
                  ),
                }}
              >
                {title.trim() || "TÍTULO DA PÁGINA"}
              </div>

              {subtitle.trim() && (
                <p
                  className="text-xs sm:text-sm leading-relaxed max-w-xl"
                  style={{ color: style.subtitleColor }}
                >
                  {subtitle.trim()}
                </p>
              )}

              {heroActions.length > 0 && (
                <div
                  className={`flex flex-wrap items-center gap-2 pt-2 ${
                    titlePosition.endsWith("left")
                      ? "justify-start"
                      : titlePosition.endsWith("right")
                        ? "justify-end"
                        : "justify-center"
                  }`}
                >
                  {heroActions.map((act) => (
                    <span
                      key={act.id}
                      className="inline-flex items-center px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em]"
                      style={
                        act.style === "primary"
                          ? { backgroundColor: style.accentColor, color: "#000000" }
                          : act.style === "outline"
                            ? {
                                border: `1px solid ${style.accentColor}`,
                                color: "#FFFFFF",
                                backgroundColor: "rgba(0,0,0,0.45)",
                              }
                            : {
                                color: "#FFFFFF",
                                borderBottom: `1px solid ${style.accentColor}`,
                                paddingLeft: "4px",
                                paddingRight: "4px",
                              }
                      }
                    >
                      {act.label}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Custom Blocks */}
          {blocks.length > 0 && (
            <div key={`blocks-anim-${animReplayKey}`} className="flex flex-col">
              {blocks.map((block) => {
                const d = block.data || {};
                const blockAnimStyle = buildAnimationStyle({
                  effect: typeof d.animation === "string" ? d.animation : undefined,
                  easing: typeof d.animationEasing === "string" ? d.animationEasing : undefined,
                  durationMs: typeof d.animationDurationMs === "number" ? d.animationDurationMs : undefined,
                  delayMs: typeof d.animationDelayMs === "number" ? d.animationDelayMs : undefined,
                });
                const blockTextShadow =
                  typeof d.textShadow === "string" && d.textShadow !== "none"
                    ? getTitleTextShadowCss(
                        d.textShadow as TitleShadowKey,
                        false,
                        style.accentColor
                      )
                    : undefined;

                if (block.type === "text") {
                  const align =
                    d.align === "center"
                      ? "text-center"
                      : d.align === "right"
                        ? "text-right"
                        : "text-left";
                  return (
                    <section
                      key={block.id}
                      className={`px-6 py-6 ${align}`}
                      style={{
                        backgroundColor: String(d.backgroundColor || "#0A0A0A"),
                        color: String(d.textColor || "#FFFFFF"),
                        fontFamily: d.fontFamily
                          ? `"${String(d.fontFamily)}", sans-serif`
                          : undefined,
                        textShadow: blockTextShadow,
                        ...blockAnimStyle,
                      }}
                    >
                      {Boolean(d.eyebrow) && (
                        <div
                          className="text-[9px] font-bold uppercase tracking-[0.2em] mb-1"
                          style={{ color: style.accentColor }}
                        >
                          {String(d.eyebrow)}
                        </div>
                      )}
                      {Boolean(d.heading) && (
                        <h2
                          className="text-lg font-bold mb-2"
                          style={{ fontFamily: `"${style.headingFont}", sans-serif` }}
                        >
                          {String(d.heading)}
                        </h2>
                      )}
                      {Boolean(d.body) && (
                        <p className="text-xs leading-relaxed whitespace-pre-line opacity-90">
                          {String(d.body)}
                        </p>
                      )}
                    </section>
                  );
                }

                if (block.type === "image") {
                  const widthClass =
                    d.width === "full"
                      ? "w-full"
                      : d.width === "medium"
                        ? "max-w-[70%] mx-auto px-4 py-4"
                        : "w-full px-6 py-4";
                  const aspectClass =
                    d.aspectRatio === "21:9"
                      ? "aspect-[21/9]"
                      : d.aspectRatio === "4:3"
                        ? "aspect-[4/3]"
                        : d.aspectRatio === "1:1"
                          ? "aspect-square"
                          : d.aspectRatio === "auto"
                            ? ""
                            : "aspect-video";
                  return (
                    <div key={block.id} className={widthClass}>
                      {d.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={String(d.imageUrl)}
                          alt={String(d.alt || "")}
                          className={`w-full object-cover ${aspectClass}`}
                        />
                      ) : (
                        <div
                          className={`w-full border border-dashed border-zinc-700 bg-zinc-900/60 flex items-center justify-center text-[10px] text-zinc-500 ${
                            aspectClass || "h-32"
                          }`}
                        >
                          Selecione uma imagem
                        </div>
                      )}
                      {Boolean(d.caption) && (
                        <div className="text-[10px] text-zinc-400 mt-1.5 text-center">
                          {String(d.caption)}
                        </div>
                      )}
                    </div>
                  );
                }

                if (block.type === "cta") {
                  const justify =
                    d.align === "left"
                      ? "justify-start"
                      : d.align === "right"
                        ? "justify-end"
                        : "justify-center";
                  const btnStyle = String(d.style || "primary");
                  const bg = String(d.bgColor || style.accentColor);
                  const fg = String(d.textColor || "#000000");
                  return (
                    <div key={block.id} className={`px-6 py-3 flex ${justify}`}>
                      <span
                        className="inline-block px-5 py-2 text-xs font-bold uppercase tracking-wider"
                        style={
                          btnStyle === "primary"
                            ? { backgroundColor: bg, color: fg }
                            : btnStyle === "outline"
                              ? { border: `1px solid ${bg}`, color: bg }
                              : { color: bg, textDecoration: "underline" }
                        }
                      >
                        {String(d.label || "SAIBA MAIS")}
                      </span>
                    </div>
                  );
                }

                if (block.type === "split") {
                  const imgRight = d.imagePosition === "right";
                  return (
                    <section
                      key={block.id}
                      className={`grid ${isMobile ? "grid-cols-1" : "grid-cols-2"} gap-4 p-6 items-center`}
                      style={{ backgroundColor: String(d.backgroundColor || "#0A0A0A") }}
                    >
                      <div className={imgRight && !isMobile ? "order-2" : "order-1"}>
                        {d.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={String(d.imageUrl)}
                            alt={String(d.heading || "")}
                            className="w-full aspect-video object-cover"
                          />
                        ) : (
                          <div className="w-full aspect-video border border-dashed border-zinc-700 bg-zinc-900 flex items-center justify-center text-[10px] text-zinc-500">
                            Imagem Split
                          </div>
                        )}
                      </div>
                      <div className={`space-y-1.5 ${imgRight && !isMobile ? "order-1" : "order-2"}`}>
                        {Boolean(d.eyebrow) && (
                          <div
                            className="text-[9px] font-bold uppercase tracking-[0.18em]"
                            style={{ color: style.accentColor }}
                          >
                            {String(d.eyebrow)}
                          </div>
                        )}
                        {Boolean(d.heading) && (
                          <h3
                            className="text-base font-bold text-white"
                            style={{ fontFamily: `"${style.headingFont}", sans-serif` }}
                          >
                            {String(d.heading)}
                          </h3>
                        )}
                        {Boolean(d.body) && (
                          <p className="text-[11px] text-zinc-300 leading-relaxed whitespace-pre-line">
                            {String(d.body)}
                          </p>
                        )}
                        {Boolean(d.ctaLabel) && (
                          <span
                            className="inline-block mt-1 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-black"
                            style={{ backgroundColor: style.accentColor }}
                          >
                            {String(d.ctaLabel)}
                          </span>
                        )}
                      </div>
                    </section>
                  );
                }

                if (block.type === "bento") {
                  const items = Array.isArray(d.items)
                    ? (d.items as Array<Record<string, unknown>>)
                    : [];
                  return (
                    <section
                      key={block.id}
                      onClick={() => onSelectSection?.({ type: "block", blockId: block.id })}
                      className="px-6 py-6 space-y-3 cursor-pointer hover:ring-1 hover:ring-inset hover:ring-amber-400/70"
                      style={{
                        backgroundColor: String(d.backgroundColor || "#000000"),
                        textShadow: blockTextShadow,
                        ...blockAnimStyle,
                      }}
                    >
                      {(Boolean(d.eyebrow) || Boolean(d.heading)) && (
                        <div>
                          {Boolean(d.eyebrow) && (
                            <div
                              className="text-[9px] font-bold uppercase tracking-[0.2em]"
                              style={{ color: style.accentColor }}
                            >
                              {String(d.eyebrow)}
                            </div>
                          )}
                          {Boolean(d.heading) && (
                            <h2
                              className="text-base font-bold text-white"
                              style={{ fontFamily: `"${style.headingFont}", sans-serif` }}
                            >
                              {String(d.heading)}
                            </h2>
                          )}
                        </div>
                      )}
                      <div className={`grid ${isMobile ? "grid-cols-1" : "grid-cols-3"} gap-2.5`}>
                        {items.map((it, idx) => (
                          <div
                            key={String(it.id ?? idx)}
                            className={`border border-zinc-800 p-3 flex flex-col justify-between gap-2 ${
                              !isMobile && it.span === "wide" ? "col-span-2" : "col-span-1"
                            }`}
                            style={{ backgroundColor: String(d.cardBgColor || "#0C0C0E") }}
                          >
                            {Boolean(it.imageUrl) && (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={String(it.imageUrl)}
                                alt={String(it.title || "")}
                                className="w-full h-24 object-cover"
                              />
                            )}
                            <div className="space-y-1">
                              {Boolean(it.eyebrow) && (
                                <div
                                  className="text-[8px] font-bold uppercase tracking-wider"
                                  style={{ color: style.accentColor }}
                                >
                                  {String(it.eyebrow)}
                                </div>
                              )}
                              <div
                                className="text-xs font-bold text-white"
                                style={{ fontFamily: `"${style.headingFont}", sans-serif` }}
                              >
                                {String(it.title || "Bento Card")}
                              </div>
                              {Boolean(it.description) && (
                                <p className="text-[10px] text-zinc-400">
                                  {String(it.description)}
                                </p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  );
                }

                if (block.type === "marquee") {
                  const items = Array.isArray(d.items) && d.items.length > 0
                    ? (d.items as string[])
                    : ["THE STRATEGIST ONE", "PITWALL NOIR"];
                  const duration =
                    d.speed === "fast" ? "12s" : d.speed === "slow" ? "36s" : "22s";
                  const doubled = [...items, ...items];
                  return (
                    <div
                      key={block.id}
                      onClick={() => onSelectSection?.({ type: "block", blockId: block.id })}
                      className="overflow-hidden border-y border-zinc-800 py-3 cursor-pointer hover:ring-1 hover:ring-inset hover:ring-amber-400/70"
                      style={{
                        backgroundColor: String(d.backgroundColor || "#0A0A0A"),
                        color: String(d.textColor || "#FFFFFF"),
                      }}
                    >
                      <div
                        className="flex w-max gap-6 whitespace-nowrap text-xs font-bold tracking-[0.2em]"
                        style={{
                          animation: `mpMarquee ${duration} linear infinite`,
                          textTransform: d.uppercase === false ? "none" : "uppercase",
                          fontFamily: `"${style.headingFont}", sans-serif`,
                        }}
                      >
                        {doubled.map((item, idx) => (
                          <span key={idx} className="inline-flex items-center gap-6">
                            <span>{item}</span>
                            <span style={{ color: style.accentColor }}>·</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                }

                if (block.type === "cards") {
                  const items = Array.isArray(d.items)
                    ? (d.items as Array<Record<string, unknown>>)
                    : [];
                  const cols = isMobile
                    ? "grid-cols-1"
                    : Number(d.columns) === 2
                      ? "grid-cols-2"
                      : Number(d.columns) === 4
                        ? "grid-cols-4"
                        : "grid-cols-3";
                  return (
                    <section
                      key={block.id}
                      className="px-6 py-6 space-y-3"
                      style={{ backgroundColor: String(d.backgroundColor || "#000000") }}
                    >
                      {(Boolean(d.eyebrow) || Boolean(d.heading)) && (
                        <div>
                          {Boolean(d.eyebrow) && (
                            <div
                              className="text-[9px] font-bold uppercase tracking-[0.2em]"
                              style={{ color: style.accentColor }}
                            >
                              {String(d.eyebrow)}
                            </div>
                          )}
                          {Boolean(d.heading) && (
                            <h2
                              className="text-base font-bold text-white"
                              style={{ fontFamily: `"${style.headingFont}", sans-serif` }}
                            >
                              {String(d.heading)}
                            </h2>
                          )}
                        </div>
                      )}
                      <div className={`grid ${cols} gap-3`}>
                        {items.map((it, idx) => (
                          <div
                            key={String(it.id ?? idx)}
                            className="border border-zinc-800 overflow-hidden flex flex-col"
                            style={{ backgroundColor: String(d.cardBgColor || "#0E0E10") }}
                          >
                            {it.imageUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={String(it.imageUrl)}
                                alt={String(it.title || "")}
                                className="w-full aspect-video object-cover"
                              />
                            ) : (
                              <div className="w-full aspect-video bg-zinc-900/70 border-b border-zinc-800 flex items-center justify-center text-[9px] text-zinc-600">
                                Imagem
                              </div>
                            )}
                            <div className="p-3 space-y-1 flex-1 flex flex-col">
                              {Boolean(it.eyebrow) && (
                                <span
                                  className="text-[8px] font-bold uppercase tracking-wider"
                                  style={{ color: style.accentColor }}
                                >
                                  {String(it.eyebrow)}
                                </span>
                              )}
                              <div
                                className="text-xs font-bold text-white"
                                style={{ fontFamily: `"${style.headingFont}", sans-serif` }}
                              >
                                {String(it.title || "Card")}
                              </div>
                              {Boolean(it.description) && (
                                <p className="text-[10px] text-zinc-400 leading-relaxed flex-1">
                                  {String(it.description)}
                                </p>
                              )}
                              {Boolean(it.ctaLabel) && (
                                <span
                                  className="inline-block pt-1 text-[9px] font-bold uppercase tracking-wider"
                                  style={{ color: style.accentColor }}
                                >
                                  {String(it.ctaLabel)} →
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  );
                }

                if (block.type === "gallery") {
                  const items = Array.isArray(d.items)
                    ? (d.items as Array<Record<string, unknown>>)
                    : [];
                  const cols = isMobile
                    ? "grid-cols-2"
                    : Number(d.columns) === 2
                      ? "grid-cols-2"
                      : Number(d.columns) === 4
                        ? "grid-cols-4"
                        : "grid-cols-3";
                  const aspect =
                    d.aspectRatio === "4:3"
                      ? "aspect-[4/3]"
                      : d.aspectRatio === "1:1"
                        ? "aspect-square"
                        : "aspect-video";
                  return (
                    <section
                      key={block.id}
                      className="px-6 py-6 space-y-3"
                      style={{ backgroundColor: String(d.backgroundColor || "#000000") }}
                    >
                      {Boolean(d.heading) && (
                        <h2
                          className="text-base font-bold text-white"
                          style={{ fontFamily: `"${style.headingFont}", sans-serif` }}
                        >
                          {String(d.heading)}
                        </h2>
                      )}
                      <div className={`grid ${cols} gap-2`}>
                        {items.map((it, idx) => (
                          <div key={String(it.id ?? idx)} className="space-y-1">
                            {it.imageUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={String(it.imageUrl)}
                                alt={String(it.caption || "")}
                                className={`w-full object-cover ${aspect}`}
                              />
                            ) : (
                              <div
                                className={`w-full border border-dashed border-zinc-800 bg-zinc-900/50 flex items-center justify-center text-[9px] text-zinc-600 ${aspect}`}
                              >
                                Foto #{idx + 1}
                              </div>
                            )}
                            {Boolean(it.caption) && (
                              <div className="text-[9px] text-zinc-400 truncate">
                                {String(it.caption)}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </section>
                  );
                }

                if (block.type === "video") {
                  const parsed = parseVideoEmbedUrl(String(d.videoUrl || ""));
                  const widthClass =
                    d.width === "full"
                      ? "w-full"
                      : d.width === "medium"
                        ? "max-w-[72%] mx-auto px-4 py-5"
                        : "w-full px-6 py-5";
                  return (
                    <section
                      key={block.id}
                      style={{ backgroundColor: String(d.backgroundColor || "#000000") }}
                    >
                      <div className={`${widthClass} space-y-2`}>
                        {Boolean(d.heading) && (
                          <h2
                            className="text-base font-bold text-white"
                            style={{ fontFamily: `"${style.headingFont}", sans-serif` }}
                          >
                            {String(d.heading)}
                          </h2>
                        )}
                        {parsed ? (
                          parsed.kind === "iframe" ? (
                            <div className="aspect-video w-full border border-zinc-800 bg-black">
                              <iframe
                                src={parsed.src}
                                title={String(d.heading || "Vídeo")}
                                className="w-full h-full"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                              />
                            </div>
                          ) : (
                            <video
                              src={parsed.src}
                              controls
                              className="w-full aspect-video border border-zinc-800 bg-black"
                            />
                          )
                        ) : (
                          <div className="aspect-video w-full border border-dashed border-zinc-700 bg-zinc-900/60 flex flex-col items-center justify-center gap-1 text-[10px] text-zinc-500">
                            <PlayCircle className="h-6 w-6 text-amber-400/70" />
                            <span>Cole um link YouTube, Vimeo ou MP4</span>
                          </div>
                        )}
                        {Boolean(d.caption) && (
                          <p className="text-[10px] text-zinc-400 text-center">
                            {String(d.caption)}
                          </p>
                        )}
                      </div>
                    </section>
                  );
                }

                if (block.type === "banner") {
                  const align =
                    d.align === "left"
                      ? "items-start text-left"
                      : d.align === "right"
                        ? "items-end text-right"
                        : "items-center text-center";
                  const opacity = Number(d.overlayOpacity ?? 45);
                  return (
                    <section
                      key={block.id}
                      className={`relative px-6 py-8 flex flex-col gap-2 bg-cover bg-center ${align}`}
                      style={{
                        backgroundColor: String(d.backgroundColor || "#141417"),
                        backgroundImage: d.backgroundImageUrl
                          ? `url("${String(d.backgroundImageUrl)}")`
                          : undefined,
                        color: String(d.textColor || "#FFFFFF"),
                      }}
                    >
                      {Boolean(d.backgroundImageUrl) && opacity > 0 && (
                        <div
                          className="absolute inset-0 pointer-events-none"
                          style={{ backgroundColor: `rgba(0,0,0,${opacity / 100})` }}
                        />
                      )}
                      <div className="relative z-10 max-w-xl space-y-1.5">
                        {Boolean(d.eyebrow) && (
                          <div
                            className="text-[9px] font-bold uppercase tracking-[0.2em]"
                            style={{ color: style.accentColor }}
                          >
                            {String(d.eyebrow)}
                          </div>
                        )}
                        {Boolean(d.heading) && (
                          <h2
                            className="text-lg font-bold"
                            style={{ fontFamily: `"${style.headingFont}", sans-serif` }}
                          >
                            {String(d.heading)}
                          </h2>
                        )}
                        {Boolean(d.body) && (
                          <p className="text-xs opacity-90">{String(d.body)}</p>
                        )}
                        {Boolean(d.ctaLabel) && (
                          <span
                            className="inline-block mt-2 px-4 py-1.5 text-[10px] font-bold uppercase tracking-wider text-black"
                            style={{ backgroundColor: style.accentColor }}
                          >
                            {String(d.ctaLabel)}
                          </span>
                        )}
                      </div>
                    </section>
                  );
                }

                if (block.type === "faq") {
                  const items = Array.isArray(d.items)
                    ? (d.items as Array<Record<string, unknown>>)
                    : [];
                  return (
                    <section
                      key={block.id}
                      className="px-6 py-6 space-y-3"
                      style={{ backgroundColor: String(d.backgroundColor || "#0A0A0A") }}
                    >
                      <div>
                        {Boolean(d.eyebrow) && (
                          <div
                            className="text-[9px] font-bold uppercase tracking-[0.2em]"
                            style={{ color: style.accentColor }}
                          >
                            {String(d.eyebrow)}
                          </div>
                        )}
                        {Boolean(d.heading) && (
                          <h2
                            className="text-base font-bold text-white"
                            style={{ fontFamily: `"${style.headingFont}", sans-serif` }}
                          >
                            {String(d.heading)}
                          </h2>
                        )}
                      </div>
                      <div className="divide-y divide-zinc-800 border border-zinc-800">
                        {items.map((it, idx) => {
                          const key = `${block.id}_${String(it.id ?? idx)}`;
                          const isOpen = Boolean(openFaq[key]);
                          return (
                            <div key={key} className="bg-zinc-950/70">
                              <button
                                type="button"
                                onClick={() =>
                                  setOpenFaq((prev) => ({ ...prev, [key]: !prev[key] }))
                                }
                                className="w-full px-3 py-2.5 flex items-center justify-between text-left text-xs font-semibold text-zinc-100 cursor-pointer"
                              >
                                <span>{String(it.question || "Pergunta")}</span>
                                <ChevronDown
                                  className={`h-3.5 w-3.5 text-zinc-400 transition-transform ${
                                    isOpen ? "rotate-180" : ""
                                  }`}
                                />
                              </button>
                              {isOpen && (
                                <div className="px-3 pb-3 text-[11px] text-zinc-400 whitespace-pre-line">
                                  {String(it.answer || "")}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  );
                }

                if (block.type === "stats") {
                  const items = Array.isArray(d.items)
                    ? (d.items as Array<Record<string, unknown>>)
                    : [];
                  return (
                    <section
                      key={block.id}
                      className={`px-6 py-5 border-y border-zinc-800 grid ${
                        isMobile ? "grid-cols-2" : "grid-cols-4"
                      } gap-3 text-center`}
                      style={{ backgroundColor: String(d.backgroundColor || "#0A0A0A") }}
                    >
                      {items.map((it, idx) => (
                        <div key={String(it.id ?? idx)}>
                          <div
                            className="text-xl font-bold"
                            style={{
                              color: style.accentColor,
                              fontFamily: `"${style.headingFont}", sans-serif`,
                            }}
                          >
                            {String(it.value || "0")}
                          </div>
                          <div className="text-[9px] uppercase tracking-wider text-zinc-400">
                            {String(it.label || "")}
                          </div>
                        </div>
                      ))}
                    </section>
                  );
                }

                if (block.type === "spacer") {
                  const py =
                    d.height === "sm" ? "py-3" : d.height === "lg" ? "py-10" : "py-6";
                  return (
                    <div key={block.id} className={`px-6 ${py}`}>
                      {Boolean(d.showLine) && (
                        <div
                          className="h-px w-full"
                          style={{ backgroundColor: String(d.lineColor || "#27272A") }}
                        />
                      )}
                    </div>
                  );
                }

                return null;
              })}
            </div>
          )}

            </>
          )}

          {audio?.enabled && audio.url && audio.showPlayer && (
            <div className="bg-black border-t border-zinc-800 px-3 py-1.5 flex items-center justify-between text-[10px] text-zinc-300">
              <span className="inline-flex items-center gap-1.5">
                <Volume2 className="h-3 w-3" style={{ color: style.accentColor }} />
                <span>{audio.title || "Trilha Ambiente"}</span>
              </span>
              <span className="text-[9px] uppercase tracking-wider text-zinc-500">
                {audio.autoplay ? "Autoplay" : "Manual"} · {audio.volume}%
              </span>
            </div>
          )}

          {showFooter && (
            <div className="border-t border-zinc-800 px-4 py-3 flex items-center justify-between text-[9px] uppercase tracking-wider text-zinc-500">
              <span>TS1 · THE STRATEGIST ONE</span>
              <span>TERMOS · UNIVERSO · SUPERLICENSE</span>
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500">
        <span>
          Fontes: <strong className="text-zinc-300">{style.headingFont}</strong> /{" "}
          <strong className="text-zinc-300">{style.bodyFont}</strong>
        </span>
        <span>
          Blocos: <strong className="text-zinc-300">{blocks.length}</strong> · Overlay:{" "}
          <strong className="text-zinc-300">{style.overlayOpacity}%</strong>
        </span>
      </div>
    </div>
  );
}
