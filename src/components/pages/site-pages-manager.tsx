"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import {
  Blocks,
  Check,
  Code2,
  CopyPlus,
  Download,
  ExternalLink,
  Globe,
  Image as ImageIcon,
  LayoutTemplate,
  Lock,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Type,
  Upload,
  Volume2,
  Wand2,
} from "lucide-react";
import {
  createCustomSitePageAction,
  deleteCustomSitePageAction,
  duplicateSitePageAction,
  saveSitePageConfigAction,
} from "@/app/actions/site-pages";
import type { ProjectGalleryItem } from "@/lib/project-gallery";
import {
  ARTISTIC_PRESETS,
  BACKGROUND_ANIMATION_OPTIONS,
  BACKGROUND_FILTER_OPTIONS,
  DEFAULT_CUSTOM_CODE,
  DEFAULT_PAGE_AUDIO,
  DEFAULT_PAGE_STYLE,
  PAGE_ANIMATION_OPTIONS,
  PAGE_EASING_OPTIONS,
  PAGE_FONT_OPTIONS,
  PAGE_STARTER_TEMPLATES,
  TITLE_POSITION_OPTIONS,
  TITLE_SHADOW_OPTIONS,
  sanitizeBlocks,
  sanitizeCustomCode,
  sanitizeHeroActions,
  sanitizePageAudio,
  sanitizePageStyle,
  isValidTitlePosition,
  type BackgroundAnimationKey,
  type BackgroundFilterKey,
  type BackgroundPositionKey,
  type BackgroundSizeKey,
  type ContentMaxWidthKey,
  type HeroActionStyle,
  type ManagedHeroAction,
  type ManagedPageAccess,
  type ManagedPageAudio,
  type ManagedPageBlock,
  type ManagedPageConfig,
  type ManagedPageCustomCode,
  type ManagedPageStyle,
  type PageAnimationEasing,
  type PageAnimationEffect,
  type PageFontId,
  type StarterTemplateId,
  type TitlePosition,
  type TitleShadowKey,
  type TitleSizeKey,
  type TitleTrackingKey,
  type TitleWeightKey,
} from "@/lib/site-pages";
import { ImageAssetPicker } from "./image-asset-picker";
import { PageBlocksEditor } from "./page-blocks-editor";
import { PageCustomCodeEditor } from "./page-custom-code-editor";
import { PageLivePreview } from "./page-live-preview";

interface SitePagesManagerProps {
  projectId: string;
  projectName: string;
  projectSlug: string;
  projectBaseUrl?: string | null;
  initialPages: ManagedPageConfig[];
  galleryItems: ProjectGalleryItem[];
}

type InspectorTab = "hero" | "typography" | "background" | "blocks" | "code";

export function SitePagesManager({
  projectId,
  projectName,
  projectSlug,
  projectBaseUrl,
  initialPages,
  galleryItems,
}: SitePagesManagerProps) {
  const [pages, setPages] = useState<ManagedPageConfig[]>(initialPages);
  const [selectedPath, setSelectedPath] = useState<string>(initialPages[0]?.path ?? "/");
  const [activeTab, setActiveTab] = useState<InspectorTab>("hero");
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const importFileRef = useRef<HTMLInputElement | null>(null);
  const audioFileRef = useRef<HTMLInputElement | null>(null);

  // Create custom page drawer
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newSlug, setNewSlug] = useState("");
  const [newLabel, setNewLabel] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [newAccess, setNewAccess] = useState<ManagedPageAccess>("private");
  const [newStarterId, setNewStarterId] = useState<StarterTemplateId>("blank");
  const [accessFilter, setAccessFilter] = useState<"all" | ManagedPageAccess>("all");

  // Duplicate page drawer
  const [showDuplicateForm, setShowDuplicateForm] = useState(false);
  const [dupSlug, setDupSlug] = useState("");
  const [dupLabel, setDupLabel] = useState("");

  const activePage = useMemo(
    () => pages.find((p) => p.path === selectedPath) ?? pages[0],
    [pages, selectedPath]
  );

  // Draft form state synced with selected page
  const [draftLabel, setDraftLabel] = useState(activePage?.label ?? "");
  const [draftEyebrow, setDraftEyebrow] = useState(activePage?.eyebrow ?? "");
  const [draftTitle, setDraftTitle] = useState(activePage?.title ?? "");
  const [draftSubtitle, setDraftSubtitle] = useState(activePage?.subtitle ?? "");
  const [draftHeroActions, setDraftHeroActions] = useState<ManagedHeroAction[]>(
    activePage?.heroActions ?? []
  );
  const [draftBgUrl, setDraftBgUrl] = useState(activePage?.backgroundImageUrl ?? "");
  const [focusedBlockId, setFocusedBlockId] = useState<string | null>(null);
  const [aiCommand, setAiCommand] = useState("");
  const [aiRunning, setAiRunning] = useState(false);
  const [draftShowNavbar, setDraftShowNavbar] = useState(activePage?.showNavbar ?? true);
  const [draftShowAuthBar, setDraftShowAuthBar] = useState(activePage?.showAuthBar ?? true);
  const [draftShowFooter, setDraftShowFooter] = useState(activePage?.showFooter ?? true);
  const [draftTitlePosition, setDraftTitlePosition] = useState<TitlePosition>(
    activePage?.titlePosition ?? "center"
  );
  const [draftPublished, setDraftPublished] = useState(activePage?.published ?? true);
  const [draftAccess, setDraftAccess] = useState<ManagedPageAccess>(
    activePage?.access ?? "private"
  );
  const [draftStyle, setDraftStyle] = useState<ManagedPageStyle>(
    activePage?.style ?? { ...DEFAULT_PAGE_STYLE }
  );
  const [draftBlocks, setDraftBlocks] = useState<ManagedPageBlock[]>(activePage?.blocks ?? []);
  const [draftCustomCode, setDraftCustomCode] = useState<ManagedPageCustomCode>(
    activePage?.customCode ?? { ...DEFAULT_CUSTOM_CODE }
  );
  const [draftAudio, setDraftAudio] = useState<ManagedPageAudio>(
    activePage?.audio ?? { ...DEFAULT_PAGE_AUDIO }
  );

  const selectPage = (page: ManagedPageConfig) => {
    setSelectedPath(page.path);
    setDraftLabel(page.label);
    setDraftEyebrow(page.eyebrow ?? "");
    setDraftTitle(page.title);
    setDraftSubtitle(page.subtitle ?? "");
    setDraftHeroActions(Array.isArray(page.heroActions) ? page.heroActions : []);
    setFocusedBlockId(null);
    setDraftBgUrl(page.backgroundImageUrl ?? "");
    setDraftShowNavbar(page.showNavbar);
    setDraftShowAuthBar(page.showAuthBar);
    setDraftShowFooter(page.showFooter ?? true);
    setDraftTitlePosition(page.titlePosition);
    setDraftPublished(page.published);
    setDraftAccess(page.access ?? "private");
    setDraftStyle({ ...DEFAULT_PAGE_STYLE, ...(page.style ?? {}) });
    setDraftBlocks(Array.isArray(page.blocks) ? page.blocks : []);
    setDraftCustomCode({ ...DEFAULT_CUSTOM_CODE, ...(page.customCode ?? {}) });
    setDraftAudio({ ...DEFAULT_PAGE_AUDIO, ...(page.audio ?? {}) });
    setShowDuplicateForm(false);
    setFeedback(null);
  };

  const patchStyle = (patch: Partial<ManagedPageStyle>) => {
    setDraftStyle((prev) => ({ ...prev, ...patch }));
  };

  const patchAudio = (patch: Partial<ManagedPageAudio>) => {
    setDraftAudio((prev) => ({ ...prev, ...patch }));
  };

  const handleAudioFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2_000_000) {
      setFeedback({
        type: "err",
        text: "Arquivo de áudio acima de 2 MB. Para trilhas maiores, hospede o MP3 e cole a URL direta.",
      });
      if (audioFileRef.current) audioFileRef.current.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      patchAudio({
        enabled: true,
        url: String(reader.result),
        title: draftAudio.title === "Trilha Ambiente" ? file.name.replace(/\.[^.]+$/, "") : draftAudio.title,
      });
    };
    reader.readAsDataURL(file);
    if (audioFileRef.current) audioFileRef.current.value = "";
  };

  const cleanBaseUrl = (projectBaseUrl ?? "").replace(/\/+$/, "");

  const handleRunAiCommand = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const prompt = aiCommand.trim();
    if (!prompt || aiRunning) return;
    setAiRunning(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/pages/ai-design", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          currentTitle: draftTitle,
          currentPath: activePage?.path ?? "/",
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        patch?: {
          eyebrow?: string;
          title?: string;
          subtitle?: string;
          heroActions?: ManagedHeroAction[];
          style?: Partial<ManagedPageStyle>;
          addBlocks?: ManagedPageBlock[];
          summary?: string;
          provider?: string;
        };
      };
      if (!res.ok || !json.ok || !json.patch) {
        setFeedback({ type: "err", text: json.error || "Não foi possível aplicar o comando." });
        return;
      }
      const p = json.patch;
      if (typeof p.eyebrow === "string") setDraftEyebrow(p.eyebrow);
      if (typeof p.title === "string") setDraftTitle(p.title);
      if (typeof p.subtitle === "string") setDraftSubtitle(p.subtitle);
      if (Array.isArray(p.heroActions) && p.heroActions.length > 0) {
        setDraftHeroActions(p.heroActions);
      }
      if (p.style) {
        setDraftStyle((prev) => ({ ...prev, ...p.style }));
      }
      if (Array.isArray(p.addBlocks) && p.addBlocks.length > 0) {
        setDraftBlocks((prev) => [...prev, ...p.addBlocks!]);
      }
      setAiCommand("");
      setFeedback({
        type: "ok",
        text: `${p.summary || "Ajuste aplicado"} (${p.provider === "deterministic" ? "Motor Local 0-Token" : p.provider}). Revise no Preview e salve.`,
      });
    } catch {
      setFeedback({ type: "err", text: "Erro de rede ao executar comando visual." });
    } finally {
      setAiRunning(false);
    }
  };

  const handleSave = () => {
    if (!activePage) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await saveSitePageConfigAction({
        projectId,
        path: activePage.path,
        label: draftLabel,
        eyebrow: draftEyebrow,
        title: draftTitle,
        subtitle: draftSubtitle,
        heroActions: draftHeroActions,
        backgroundImageUrl: draftBgUrl.trim() || null,
        showNavbar: draftShowNavbar,
        showAuthBar: draftShowAuthBar,
        showFooter: draftShowFooter,
        titlePosition: draftTitlePosition,
        published: draftPublished,
        access: draftAccess,
        template: activePage.template,
        style: draftStyle,
        blocks: draftBlocks,
        customCode: draftCustomCode,
        audio: draftAudio,
      });

      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        return;
      }

      setPages(res.pages);
      setFeedback({
        type: "ok",
        text: `Página ${activePage.path} salva (${draftAccess === "public" ? "Pública" : "Privada"}) e sincronizada via site-config.`,
      });
    });
  };

  const handleCreateCustomPage = () => {
    setFeedback(null);
    startTransition(async () => {
      const res = await createCustomSitePageAction({
        projectId,
        slug: newSlug,
        label: newLabel || newSlug,
        title: newTitle || newLabel || newSlug.toUpperCase(),
        showNavbar: true,
        access: newAccess,
        starterTemplateId: newStarterId,
      });

      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        return;
      }

      setPages(res.pages);
      setShowCreateForm(false);
      setNewSlug("");
      setNewLabel("");
      setNewTitle("");
      setNewAccess("private");
      setNewStarterId("blank");
      selectPage(res.page);
      setFeedback({
        type: "ok",
        text: `Página estática criada em ${res.page.path} (${res.page.access === "public" ? "Pública" : "Privada"}) com ${res.page.blocks.length} blocos iniciais.`,
      });
    });
  };

  const handleDuplicatePage = () => {
    if (!activePage) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await duplicateSitePageAction({
        projectId,
        sourcePath: activePage.path,
        newSlug: dupSlug,
        newLabel: dupLabel || `${activePage.label} (Cópia)`,
      });

      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        return;
      }

      setPages(res.pages);
      setShowDuplicateForm(false);
      setDupSlug("");
      setDupLabel("");
      selectPage(res.page);
      setFeedback({
        type: "ok",
        text: `Página clonada com sucesso em ${res.page.path}.`,
      });
    });
  };

  const handleDeleteCustomPage = (path: string) => {
    setFeedback(null);
    startTransition(async () => {
      const res = await deleteCustomSitePageAction({ projectId, path });
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        return;
      }
      setPages(res.pages);
      if (res.pages[0]) {
        selectPage(res.pages[0]);
      }
      setFeedback({ type: "ok", text: `Página ${path} removida.` });
    });
  };

  const handleExportJson = () => {
    if (!activePage) return;
    const payload = {
      exportedAt: new Date().toISOString(),
      sourcePath: activePage.path,
      eyebrow: draftEyebrow,
      title: draftTitle,
      subtitle: draftSubtitle,
      heroActions: draftHeroActions,
      backgroundImageUrl: draftBgUrl.trim() || null,
      showNavbar: draftShowNavbar,
      showAuthBar: draftShowAuthBar,
      showFooter: draftShowFooter,
      titlePosition: draftTitlePosition,
      access: draftAccess,
      style: draftStyle,
      blocks: draftBlocks,
      customCode: draftCustomCode,
      audio: draftAudio,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const safeName = activePage.path === "/" ? "home" : activePage.path.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "");
    a.download = `pagina-${projectSlug}-${safeName}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setFeedback({ type: "ok", text: "Layout exportado em JSON. Você pode importá-lo em qualquer página ou projeto." });
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Record<string, unknown>;
      if (typeof parsed.eyebrow === "string") setDraftEyebrow(parsed.eyebrow);
      if (typeof parsed.title === "string") setDraftTitle(parsed.title);
      if (typeof parsed.subtitle === "string") setDraftSubtitle(parsed.subtitle);
      if (Array.isArray(parsed.heroActions)) setDraftHeroActions(sanitizeHeroActions(parsed.heroActions));
      if (typeof parsed.backgroundImageUrl === "string") setDraftBgUrl(parsed.backgroundImageUrl);
      if (parsed.backgroundImageUrl === null) setDraftBgUrl("");
      if (typeof parsed.showNavbar === "boolean") setDraftShowNavbar(parsed.showNavbar);
      if (typeof parsed.showAuthBar === "boolean") setDraftShowAuthBar(parsed.showAuthBar);
      if (typeof parsed.showFooter === "boolean") setDraftShowFooter(parsed.showFooter);
      if (isValidTitlePosition(parsed.titlePosition)) setDraftTitlePosition(parsed.titlePosition);
      if (parsed.access === "public" || parsed.access === "private") setDraftAccess(parsed.access);
      if (parsed.style) setDraftStyle(sanitizePageStyle(parsed.style, draftStyle));
      if (Array.isArray(parsed.blocks)) setDraftBlocks(sanitizeBlocks(parsed.blocks));
      if (parsed.customCode) setDraftCustomCode(sanitizeCustomCode(parsed.customCode));
      if (parsed.audio) setDraftAudio(sanitizePageAudio(parsed.audio));
      setFeedback({
        type: "ok",
        text: "JSON importado no rascunho! Revise no Preview ao Vivo e clique em 'Salvar e Publicar'.",
      });
    } catch {
      setFeedback({ type: "err", text: "Arquivo JSON inválido para layout de página." });
    } finally {
      if (importFileRef.current) importFileRef.current.value = "";
    }
  };

  const tabs: Array<{ id: InspectorTab; label: string; icon: typeof Type; badge?: number | string }> = [
    { id: "hero", label: "Hero", icon: Type },
    { id: "typography", label: "Fontes", icon: Palette },
    { id: "background", label: "Fundo", icon: ImageIcon },
    { id: "blocks", label: "Blocos", icon: Blocks, badge: draftBlocks.length },
    { id: "code", label: "Código", icon: Code2, badge: draftCustomCode.enabled ? "ON" : undefined },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
        <div>
          <h1 className="text-lg font-semibold text-zinc-100 flex items-center gap-2">
            <LayoutTemplate className="h-5 w-5 text-amber-400" />
            Estúdio de Páginas — {projectName}
          </h1>
          <p className="text-xs text-zinc-400 mt-1">
            Page Builder visual completo (11 blocos arrastáveis, templates prontos, clonagem, fontes,
            cores e imagens) sincronizado via{" "}
            <code className="text-zinc-300">/api/v1/projects/{projectSlug}/site-config</code>.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateForm((v) => !v)}
          className="inline-flex items-center gap-1.5 bg-amber-400 px-3.5 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-300 transition-colors cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Nova Página Estática (/p/slug)
        </button>
      </div>

      {feedback && (
        <div
          className={`border px-3.5 py-2.5 text-xs ${
            feedback.type === "ok"
              ? "border-emerald-500/40 bg-emerald-950/40 text-emerald-200"
              : "border-red-500/40 bg-red-950/40 text-red-200"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Barra de Comando Visual 2027 (IA Free / 0-Token) */}
      <form
        onSubmit={(e) => void handleRunAiCommand(e)}
        className="border border-zinc-800 bg-zinc-900/60 p-2.5 flex flex-wrap items-center gap-2"
      >
        <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-300 shrink-0 px-1">
          <Wand2 className="h-3.5 w-3.5" />
          <span>Comando Visual (IA Free)</span>
        </div>
        <input
          type="text"
          value={aiCommand}
          onChange={(e) => setAiCommand(e.target.value)}
          placeholder='Ex: "Adiciona links Universo TS1, Entrar e Alistar-se, estilo Cinema, Fade In, Ken Burns e Bento Grid"'
          className="flex-1 min-w-[240px] border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-100 outline-none focus:border-amber-400"
        />
        <button
          type="submit"
          disabled={aiRunning || !aiCommand.trim()}
          className="bg-amber-400 px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-amber-300 disabled:opacity-50 cursor-pointer shrink-0"
        >
          {aiRunning ? "Aplicando..." : "Aplicar"}
        </button>
      </form>

      {/* Create Custom Page Drawer with Starter Templates */}
      {showCreateForm && (
        <div className="border border-amber-400/40 bg-zinc-900/70 p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-amber-300">
              Criar Nova Página Estática (/p/[slug])
            </h2>
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="text-xs text-zinc-400 hover:text-zinc-200 cursor-pointer"
            >
              Cancelar
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-[10px] uppercase tracking-wider text-zinc-400">
                Slug da URL (/p/...)
              </label>
              <input
                type="text"
                value={newSlug}
                onChange={(e) => setNewSlug(e.target.value)}
                placeholder="ex: campanha-monaco"
                className="w-full border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-amber-400"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] uppercase tracking-wider text-zinc-400">
                Nome interno
              </label>
              <input
                type="text"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                placeholder="Ex: Campanha Mônaco"
                className="w-full border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-amber-400"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] uppercase tracking-wider text-zinc-400">
                Título principal
              </label>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Ex: GP DE MÔNACO 2026"
                className="w-full border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-amber-400"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] uppercase tracking-wider text-zinc-400 block">
              Template Inicial (com blocos prontos para editar)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
              {PAGE_STARTER_TEMPLATES.map((tpl) => {
                const selected = newStarterId === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setNewStarterId(tpl.id)}
                    className={`border p-2.5 text-left transition-colors cursor-pointer ${
                      selected
                        ? "border-amber-400 bg-amber-400/15"
                        : "border-zinc-800 bg-zinc-950 hover:border-zinc-600"
                    }`}
                  >
                    <div className="text-[11px] font-semibold text-zinc-100">{tpl.name}</div>
                    <div className="text-[10px] text-zinc-400 mt-0.5 line-clamp-2">
                      {tpl.description}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase tracking-wider text-zinc-400">
                Acesso inicial:
              </span>
              <div className="inline-flex border border-zinc-700 bg-zinc-950">
                <button
                  type="button"
                  onClick={() => setNewAccess("private")}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                    newAccess === "private"
                      ? "bg-amber-400 text-zinc-950 font-semibold"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  <Lock className="h-3 w-3" />
                  Privada (Padrão)
                </button>
                <button
                  type="button"
                  onClick={() => setNewAccess("public")}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                    newAccess === "public"
                      ? "bg-emerald-500 text-zinc-950 font-semibold"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  <Globe className="h-3 w-3" />
                  Pública
                </button>
              </div>
            </div>

            <button
              type="button"
              disabled={isPending || !newSlug.trim()}
              onClick={handleCreateCustomPage}
              className="inline-flex items-center gap-1.5 bg-amber-400 px-3.5 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-amber-300 disabled:opacity-50 cursor-pointer"
            >
              <Check className="h-3.5 w-3.5" />
              Criar página
            </button>
          </div>
        </div>
      )}

      {/* Main Studio Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Sidebar: Managed Pages */}
        <aside className="lg:col-span-2 space-y-2 border border-zinc-800 bg-zinc-900/40 p-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
              Páginas ({pages.length})
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1">
            {(
              [
                { id: "all", label: "Todas" },
                { id: "public", label: "Públicas" },
                { id: "private", label: "Privadas" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setAccessFilter(f.id)}
                className={`border py-1 text-[10px] font-medium transition-colors cursor-pointer ${
                  accessFilter === f.id
                    ? "border-amber-400 bg-amber-400/15 text-amber-200"
                    : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <div className="space-y-1.5 max-h-[75vh] overflow-y-auto pr-0.5">
            {pages
              .filter((p) => accessFilter === "all" || p.access === accessFilter)
              .map((p) => {
                const isSelected = p.path === activePage?.path;
                const isPublic = p.access === "public";
                return (
                  <button
                    key={p.path}
                    type="button"
                    onClick={() => selectPage(p)}
                    className={`w-full border px-2.5 py-2 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? "border-amber-400 bg-amber-400/10 text-zinc-100"
                        : "border-zinc-800 bg-zinc-950/60 text-zinc-300 hover:border-zinc-600"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-xs font-semibold truncate">{p.label}</span>
                      <span
                        title={isPublic ? "Página Pública" : "Página Privada (exige login)"}
                        className={`inline-flex items-center gap-0.5 text-[9px] uppercase px-1 py-0.5 border shrink-0 ${
                          isPublic
                            ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                            : "border-zinc-700 bg-zinc-900 text-zinc-400"
                        }`}
                      >
                        {isPublic ? (
                          <Globe className="h-2.5 w-2.5" />
                        ) : (
                          <Lock className="h-2.5 w-2.5" />
                        )}
                        {isPublic ? "Púb" : "Priv"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-zinc-400 mt-0.5">
                      <span className="truncate">{p.path}</span>
                      <span className="flex items-center gap-1 shrink-0 ml-1">
                        {p.kind === "custom" && (
                          <span className="text-[9px] text-amber-300">Nova</span>
                        )}
                        {p.blocks.length > 0 && (
                          <span className="text-[9px] text-amber-300">
                            {p.blocks.length} blk
                          </span>
                        )}
                      </span>
                    </div>
                  </button>
                );
              })}
          </div>
        </aside>

        {/* Inspector + Live Preview */}
        {activePage && (
          <div className="lg:col-span-10 grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            {/* Inspector Column */}
            <div className="xl:col-span-6 border border-zinc-800 bg-zinc-900/40 p-4 space-y-4">
              {/* Top Bar of Inspector */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-3">
                <div>
                  <h2 className="text-sm font-semibold text-zinc-100">{activePage.label}</h2>
                  <p className="text-[11px] text-zinc-400">
                    Rota: <span className="text-amber-300">{activePage.path}</span>
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <input
                    ref={importFileRef}
                    type="file"
                    accept="application/json"
                    onChange={handleImportJson}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={handleExportJson}
                    title="Exportar JSON desta página"
                    className="inline-flex items-center gap-1 border border-zinc-700 px-2 py-1.5 text-[11px] text-zinc-300 hover:border-amber-400 cursor-pointer"
                  >
                    <Download className="h-3 w-3" />
                    JSON
                  </button>
                  <button
                    type="button"
                    onClick={() => importFileRef.current?.click()}
                    title="Importar JSON para esta página"
                    className="inline-flex items-center gap-1 border border-zinc-700 px-2 py-1.5 text-[11px] text-zinc-300 hover:border-amber-400 cursor-pointer"
                  >
                    <Upload className="h-3 w-3" />
                    Importar
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowDuplicateForm((v) => !v)}
                    title="Duplicar página como nova rota /p/slug"
                    className="inline-flex items-center gap-1 border border-zinc-700 px-2 py-1.5 text-[11px] text-zinc-200 hover:border-amber-400 cursor-pointer"
                  >
                    <CopyPlus className="h-3 w-3 text-amber-400" />
                    Clonar
                  </button>
                  {cleanBaseUrl && (
                    <a
                      href={`${cleanBaseUrl}${activePage.path}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 border border-zinc-700 px-2 py-1.5 text-[11px] text-zinc-200 hover:border-amber-400"
                    >
                      <ExternalLink className="h-3 w-3" />
                      Abrir
                    </a>
                  )}
                  {activePage.kind === "custom" && (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleDeleteCustomPage(activePage.path)}
                      className="inline-flex items-center gap-1 border border-red-500/40 px-2 py-1.5 text-[11px] text-red-300 hover:bg-red-950/50 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>

              {/* Duplicate Inline Bar */}
              {showDuplicateForm && (
                <div className="border border-amber-400/40 bg-zinc-950 p-3 space-y-2">
                  <div className="text-[10px] uppercase tracking-wider text-amber-300 font-semibold">
                    Clonar &ldquo;{activePage.label}&rdquo; para nova rota /p/[slug]
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={dupSlug}
                      onChange={(e) => setDupSlug(e.target.value)}
                      placeholder="Novo slug (ex: campanha-v2)"
                      className="border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100 outline-none focus:border-amber-400"
                    />
                    <input
                      type="text"
                      value={dupLabel}
                      onChange={(e) => setDupLabel(e.target.value)}
                      placeholder="Nome interno da cópia"
                      className="border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100 outline-none focus:border-amber-400"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowDuplicateForm(false)}
                      className="text-xs text-zinc-400 hover:text-zinc-200 cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      disabled={isPending || !dupSlug.trim()}
                      onClick={handleDuplicatePage}
                      className="bg-amber-400 px-3 py-1 text-xs font-semibold text-zinc-950 hover:bg-amber-300 disabled:opacity-50 cursor-pointer"
                    >
                      Confirmar Clone
                    </button>
                  </div>
                </div>
              )}

              {/* Visibilidade / Controle de Acesso (Pública vs Privada) */}
              <div className="flex flex-wrap items-center justify-between gap-2 border border-zinc-800 bg-zinc-950/80 px-3 py-2">
                <div className="space-y-0.5">
                  <div className="text-[11px] font-semibold text-zinc-200 flex items-center gap-1.5">
                    {draftAccess === "public" ? (
                      <Globe className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Lock className="h-3.5 w-3.5 text-amber-400" />
                    )}
                    <span>Controle de Acesso da Página</span>
                  </div>
                  <p className="text-[10px] text-zinc-400">
                    {draftAccess === "public"
                      ? "Qualquer visitante acessa sem precisar fazer login."
                      : "Exige conta autenticada (redireciona visitantes para /superlicense)."}
                  </p>
                </div>
                <div className="inline-flex border border-zinc-700 bg-zinc-900 shrink-0">
                  <button
                    type="button"
                    onClick={() => setDraftAccess("public")}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                      draftAccess === "public"
                        ? "bg-emerald-500 text-zinc-950 font-semibold"
                        : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    <Globe className="h-3 w-3" />
                    Pública
                  </button>
                  <button
                    type="button"
                    onClick={() => setDraftAccess("private")}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                      draftAccess === "private"
                        ? "bg-amber-400 text-zinc-950 font-semibold"
                        : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    <Lock className="h-3 w-3" />
                    Privada
                  </button>
                </div>
              </div>

              {/* Tabs */}
              <div className="grid grid-cols-5 gap-1 border-b border-zinc-800 pb-2">
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex items-center justify-center gap-1 px-1.5 py-2 text-[11px] font-medium border transition-colors cursor-pointer ${
                        active
                          ? "border-amber-400 bg-amber-400/15 text-amber-200"
                          : "border-zinc-800 bg-zinc-950/70 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{tab.label}</span>
                      {tab.badge !== undefined && tab.badge !== 0 && (
                        <span className="text-[9px] bg-amber-400 text-zinc-950 font-bold px-1">
                          {tab.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* TAB 1: HERO & TEXTOS */}
              {activeTab === "hero" && (
                <div className="space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase tracking-wider text-zinc-400">
                        Eyebrow / Selo Acima do Título
                      </label>
                      <input
                        type="text"
                        value={draftEyebrow}
                        onChange={(e) => setDraftEyebrow(e.target.value)}
                        placeholder="Ex: TEMPORADA 2026 · PITWALL"
                        className="w-full border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-amber-400"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase tracking-wider text-zinc-400">
                        Largura do Bloco de Texto
                      </label>
                      <select
                        aria-label="Largura do bloco de texto"
                        value={draftStyle.contentMaxWidth}
                        onChange={(e) =>
                          patchStyle({ contentMaxWidth: e.target.value as ContentMaxWidthKey })
                        }
                        className="w-full border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-amber-400"
                      >
                        <option value="sm">Compacta (55%)</option>
                        <option value="md">Média (72%)</option>
                        <option value="lg">Ampla (86%)</option>
                        <option value="full">Largura Total (100%)</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] uppercase tracking-wider text-zinc-400">
                      Título Principal (Hero)
                    </label>
                    <input
                      type="text"
                      value={draftTitle}
                      onChange={(e) => setDraftTitle(e.target.value)}
                      placeholder="Ex: THE STRATEGIST ONE"
                      className="w-full border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-amber-400"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] uppercase tracking-wider text-zinc-400">
                      Subtítulo / Deck (Opcional)
                    </label>
                    <textarea
                      rows={2}
                      value={draftSubtitle}
                      onChange={(e) => setDraftSubtitle(e.target.value)}
                      placeholder="Texto de apoio exibido abaixo do título principal..."
                      className="w-full border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-amber-400"
                    />
                  </div>

                  {/* Links / Botões direto abaixo do Título no Hero */}
                  <div className="space-y-2 border-t border-zinc-800 pt-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="text-[10px] uppercase tracking-wider text-zinc-400">
                        Links / Botões no Hero (ex.: Universo TS1 · Entrar)
                      </label>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setDraftHeroActions([
                              { id: `ha_${Date.now()}_1`, label: "UNIVERSO TS1", href: "/lore", style: "link" },
                              { id: `ha_${Date.now()}_2`, label: "ENTRAR", href: "#login", style: "outline" },
                              { id: `ha_${Date.now()}_3`, label: "ALISTAR-SE", href: "/invite", style: "primary" },
                            ])
                          }
                          className="border border-amber-400/40 bg-amber-400/10 px-2 py-0.5 text-[10px] text-amber-200 hover:bg-amber-400/20 cursor-pointer"
                        >
                          + Preset TS1
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDraftHeroActions((prev) => [
                              ...prev,
                              {
                                id: `ha_${Date.now()}`,
                                label: "NOVO LINK",
                                href: "/lore",
                                style: "outline",
                              },
                            ])
                          }
                          className="border border-zinc-700 bg-zinc-950 px-2 py-0.5 text-[10px] text-zinc-200 hover:border-amber-400 cursor-pointer"
                        >
                          + Link
                        </button>
                      </div>
                    </div>

                    {draftHeroActions.length === 0 ? (
                      <p className="text-[11px] text-zinc-500">
                        Nenhum link no Hero. Use <strong className="text-zinc-300">+ Preset TS1</strong> ou{" "}
                        <strong className="text-zinc-300">+ Link</strong> (dica: use <code className="text-amber-300">#login</code> para abrir o modal de Entrar).
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        {draftHeroActions.map((act, idx) => (
                          <div
                            key={act.id}
                            className="grid grid-cols-12 gap-1.5 items-center border border-zinc-800 bg-zinc-950 p-1.5"
                          >
                            <input
                              type="text"
                              value={act.label}
                              onChange={(e) =>
                                setDraftHeroActions((prev) =>
                                  prev.map((a, i) =>
                                    i === idx ? { ...a, label: e.target.value } : a
                                  )
                                )
                              }
                              placeholder="Texto"
                              className="col-span-4 border border-zinc-800 bg-zinc-900 px-2 py-1 text-[11px] text-zinc-100"
                            />
                            <input
                              type="text"
                              value={act.href}
                              onChange={(e) =>
                                setDraftHeroActions((prev) =>
                                  prev.map((a, i) =>
                                    i === idx ? { ...a, href: e.target.value } : a
                                  )
                                )
                              }
                              placeholder="/lore ou #login"
                              className="col-span-4 border border-zinc-800 bg-zinc-900 px-2 py-1 text-[11px] text-zinc-100"
                            />
                            <select
                              aria-label="Estilo do link"
                              value={act.style}
                              onChange={(e) =>
                                setDraftHeroActions((prev) =>
                                  prev.map((a, i) =>
                                    i === idx
                                      ? { ...a, style: e.target.value as HeroActionStyle }
                                      : a
                                  )
                                )
                              }
                              className="col-span-3 border border-zinc-800 bg-zinc-900 px-1 py-1 text-[11px] text-zinc-100"
                            >
                              <option value="primary">Sólido</option>
                              <option value="outline">Contorno</option>
                              <option value="link">Link Limpo</option>
                            </select>
                            <button
                              type="button"
                              onClick={() =>
                                setDraftHeroActions((prev) => prev.filter((_, i) => i !== idx))
                              }
                              className="col-span-1 text-center text-zinc-500 hover:text-red-400 cursor-pointer"
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* 3x3 Position Grid */}
                  <div className="space-y-1.5 border-t border-zinc-800 pt-3">
                    <label className="text-[10px] uppercase tracking-wider text-zinc-400 block">
                      Posicionamento do Título (Grade 3×3)
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {TITLE_POSITION_OPTIONS.map((opt) => {
                        const active = draftTitlePosition === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setDraftTitlePosition(opt.value)}
                            className={`border px-2 py-2 text-[10px] font-medium transition-colors cursor-pointer ${
                              active
                                ? "border-amber-400 bg-amber-400/15 text-amber-200"
                                : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200"
                            }`}
                          >
                            {opt.shortLabel}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Interface Chrome Toggles */}
                  <div className="space-y-2 border-t border-zinc-800 pt-3">
                    <label className="flex items-center justify-between gap-2 text-xs text-zinc-200 cursor-pointer">
                      <span>Exibir Navbar principal</span>
                      <input
                        type="checkbox"
                        checked={draftShowNavbar}
                        onChange={(e) => setDraftShowNavbar(e.target.checked)}
                        className="accent-amber-400 h-4 w-4"
                      />
                    </label>

                    {activePage.path === "/" && (
                      <label className="flex items-center justify-between gap-2 text-xs text-zinc-300 cursor-pointer">
                        <span>Exibir barra secundária de acesso (Entrar / Alistar-se)</span>
                        <input
                          type="checkbox"
                          checked={draftShowAuthBar}
                          onChange={(e) => setDraftShowAuthBar(e.target.checked)}
                          className="accent-amber-400 h-4 w-4"
                        />
                      </label>
                    )}

                    <label className="flex items-center justify-between gap-2 text-xs text-zinc-300 cursor-pointer">
                      <span>Exibir Rodapé (Footer)</span>
                      <input
                        type="checkbox"
                        checked={draftShowFooter}
                        onChange={(e) => setDraftShowFooter(e.target.checked)}
                        className="accent-amber-400 h-4 w-4"
                      />
                    </label>

                    {activePage.kind === "custom" && (
                      <label className="flex items-center justify-between gap-2 text-xs text-zinc-300 cursor-pointer">
                        <span>Página publicada (visível em {activePage.path})</span>
                        <input
                          type="checkbox"
                          checked={draftPublished}
                          onChange={(e) => setDraftPublished(e.target.checked)}
                          className="accent-amber-400 h-4 w-4"
                        />
                      </label>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 2: FONTES & CORES */}
              {activeTab === "typography" && (
                <div className="space-y-4">
                  {/* Artistic Presets */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] uppercase tracking-wider text-zinc-400 flex items-center gap-1">
                        <Sparkles className="h-3 w-3 text-amber-400" />
                        Presets Artísticos (1 clique)
                      </span>
                      <button
                        type="button"
                        onClick={() => setDraftStyle({ ...DEFAULT_PAGE_STYLE })}
                        className="inline-flex items-center gap-1 text-[10px] text-zinc-400 hover:text-amber-300 cursor-pointer"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Restaurar Padrão
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {ARTISTIC_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => patchStyle(preset.style)}
                          className="border border-zinc-800 bg-zinc-950 p-2 text-left hover:border-amber-400 transition-colors cursor-pointer"
                        >
                          <div className="text-[11px] font-semibold text-zinc-100">
                            {preset.name}
                          </div>
                          <div className="text-[10px] text-zinc-500 line-clamp-1">
                            {preset.description}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Font Selectors */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-zinc-800 pt-3">
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase tracking-wider text-zinc-400">
                        Fonte dos Títulos (Display)
                      </label>
                      <select
                        aria-label="Fonte dos títulos"
                        value={draftStyle.headingFont}
                        onChange={(e) =>
                          patchStyle({ headingFont: e.target.value as PageFontId })
                        }
                        className="w-full border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-amber-400"
                      >
                        {PAGE_FONT_OPTIONS.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.label} — {f.category}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase tracking-wider text-zinc-400">
                        Fonte do Corpo &amp; Textos
                      </label>
                      <select
                        aria-label="Fonte do corpo"
                        value={draftStyle.bodyFont}
                        onChange={(e) =>
                          patchStyle({ bodyFont: e.target.value as PageFontId })
                        }
                        className="w-full border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-amber-400"
                      >
                        {PAGE_FONT_OPTIONS.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.label} — {f.category}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Size, Weight, Tracking */}
                  <div className="grid grid-cols-3 gap-2">
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase tracking-wider text-zinc-400">
                        Tamanho
                      </label>
                      <select
                        aria-label="Tamanho do título"
                        value={draftStyle.titleSize}
                        onChange={(e) =>
                          patchStyle({ titleSize: e.target.value as TitleSizeKey })
                        }
                        className="w-full border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-xs text-zinc-100"
                      >
                        <option value="sm">Pequeno (SM)</option>
                        <option value="md">Médio (MD)</option>
                        <option value="lg">Grande (LG)</option>
                        <option value="xl">Extra (XL)</option>
                        <option value="2xl">Pôster (2XL)</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase tracking-wider text-zinc-400">
                        Peso
                      </label>
                      <select
                        aria-label="Peso da fonte"
                        value={draftStyle.titleWeight}
                        onChange={(e) =>
                          patchStyle({ titleWeight: e.target.value as TitleWeightKey })
                        }
                        className="w-full border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-xs text-zinc-100"
                      >
                        <option value="400">Regular (400)</option>
                        <option value="600">SemiBold (600)</option>
                        <option value="700">Bold (700)</option>
                        <option value="800">ExtraBold (800)</option>
                        <option value="900">Black (900)</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase tracking-wider text-zinc-400">
                        Espaçamento
                      </label>
                      <select
                        aria-label="Espaçamento entre letras"
                        value={draftStyle.titleTracking}
                        onChange={(e) =>
                          patchStyle({ titleTracking: e.target.value as TitleTrackingKey })
                        }
                        className="w-full border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-xs text-zinc-100"
                      >
                        <option value="tight">Justo</option>
                        <option value="normal">Normal</option>
                        <option value="wide">Aberto</option>
                        <option value="widest">Editorial Amplo</option>
                      </select>
                    </div>
                  </div>

                  {/* Style Switches */}
                  <div className="grid grid-cols-3 gap-2">
                    <label className="flex items-center gap-2 border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-xs text-zinc-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draftStyle.titleItalic}
                        onChange={(e) => patchStyle({ titleItalic: e.target.checked })}
                        className="accent-amber-400"
                      />
                      Itálico
                    </label>
                    <label className="flex items-center gap-2 border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-xs text-zinc-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draftStyle.titleUppercase}
                        onChange={(e) => patchStyle({ titleUppercase: e.target.checked })}
                        className="accent-amber-400"
                      />
                      Caixa Alta
                    </label>
                    <label className="flex items-center gap-2 border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-xs text-zinc-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draftStyle.titleStroke}
                        onChange={(e) => patchStyle({ titleStroke: e.target.checked })}
                        className="accent-amber-400"
                      />
                      Contorno
                    </label>
                  </div>

                  {/* Text-Shadow & CSS Animation for Hero */}
                  <div className="space-y-3 border-t border-zinc-800 pt-3">
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase tracking-wider text-zinc-400">
                        Sombra do Título (Text-Shadow)
                      </label>
                      <select
                        aria-label="Sombra do título"
                        value={draftStyle.titleShadow}
                        onChange={(e) =>
                          patchStyle({ titleShadow: e.target.value as TitleShadowKey })
                        }
                        className="w-full border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-amber-400"
                      >
                        {TITLE_SHADOW_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <label className="text-[10px] uppercase tracking-wider text-zinc-400">
                          Animação CSS (Hero)
                        </label>
                        <select
                          aria-label="Animação CSS do Hero"
                          value={draftStyle.heroAnimation}
                          onChange={(e) =>
                            patchStyle({
                              heroAnimation: e.target.value as PageAnimationEffect,
                            })
                          }
                          className="w-full border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-xs text-zinc-100"
                        >
                          {PAGE_ANIMATION_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] uppercase tracking-wider text-zinc-400">
                          Curva (Easing)
                        </label>
                        <select
                          aria-label="Curva de animação"
                          value={draftStyle.heroEasing}
                          onChange={(e) =>
                            patchStyle({
                              heroEasing: e.target.value as PageAnimationEasing,
                            })
                          }
                          className="w-full border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-xs text-zinc-100"
                        >
                          {PAGE_EASING_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {draftStyle.heroAnimation !== "none" && (
                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <label className="text-[10px] uppercase tracking-wider text-zinc-400">
                            Duração ({draftStyle.heroDurationMs}ms)
                          </label>
                          <select
                            aria-label="Duração da animação"
                            value={draftStyle.heroDurationMs}
                            onChange={(e) =>
                              patchStyle({ heroDurationMs: Number(e.target.value) })
                            }
                            className="w-full border border-zinc-800 bg-zinc-950 px-2 py-1 text-xs text-zinc-100"
                          >
                            <option value={300}>Rápida (300ms)</option>
                            <option value={500}>Ágil (500ms)</option>
                            <option value={700}>Padrão (700ms)</option>
                            <option value={1000}>Cinema (1000ms)</option>
                            <option value={1400}>Dramática (1400ms)</option>
                          </select>
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] uppercase tracking-wider text-zinc-400">
                            Atraso / Delay ({draftStyle.heroDelayMs}ms)
                          </label>
                          <select
                            aria-label="Atraso da animação"
                            value={draftStyle.heroDelayMs}
                            onChange={(e) =>
                              patchStyle({ heroDelayMs: Number(e.target.value) })
                            }
                            className="w-full border border-zinc-800 bg-zinc-950 px-2 py-1 text-xs text-zinc-100"
                          >
                            <option value={0}>Imediato (0ms)</option>
                            <option value={150}>150ms</option>
                            <option value={300}>300ms</option>
                            <option value={500}>500ms</option>
                            <option value={800}>800ms</option>
                          </select>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Colors */}
                  <div className="grid grid-cols-3 gap-3 border-t border-zinc-800 pt-3">
                    <label className="space-y-1 text-[10px] uppercase tracking-wider text-zinc-400">
                      <span>Cor do Título</span>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          value={draftStyle.titleColor}
                          onChange={(e) => patchStyle({ titleColor: e.target.value })}
                          className="h-8 w-10 border border-zinc-800 bg-zinc-950 cursor-pointer"
                        />
                        <input
                          type="text"
                          value={draftStyle.titleColor}
                          onChange={(e) => patchStyle({ titleColor: e.target.value })}
                          className="w-full border border-zinc-800 bg-zinc-950 px-1.5 py-1 text-[11px] text-zinc-200"
                        />
                      </div>
                    </label>
                    <label className="space-y-1 text-[10px] uppercase tracking-wider text-zinc-400">
                      <span>Cor do Subtítulo</span>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          value={draftStyle.subtitleColor}
                          onChange={(e) => patchStyle({ subtitleColor: e.target.value })}
                          className="h-8 w-10 border border-zinc-800 bg-zinc-950 cursor-pointer"
                        />
                        <input
                          type="text"
                          value={draftStyle.subtitleColor}
                          onChange={(e) => patchStyle({ subtitleColor: e.target.value })}
                          className="w-full border border-zinc-800 bg-zinc-950 px-1.5 py-1 text-[11px] text-zinc-200"
                        />
                      </div>
                    </label>
                    <label className="space-y-1 text-[10px] uppercase tracking-wider text-zinc-400">
                      <span>Cor de Destaque</span>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          value={draftStyle.accentColor}
                          onChange={(e) => patchStyle({ accentColor: e.target.value })}
                          className="h-8 w-10 border border-zinc-800 bg-zinc-950 cursor-pointer"
                        />
                        <input
                          type="text"
                          value={draftStyle.accentColor}
                          onChange={(e) => patchStyle({ accentColor: e.target.value })}
                          className="w-full border border-zinc-800 bg-zinc-950 px-1.5 py-1 text-[11px] text-zinc-200"
                        />
                      </div>
                    </label>
                  </div>
                </div>
              )}

              {/* TAB 3: FUNDO & MÍDIA */}
              {activeTab === "background" && (
                <div className="space-y-4">
                  <ImageAssetPicker
                    label="Imagem de Background do Hero"
                    value={draftBgUrl}
                    onChange={setDraftBgUrl}
                    galleryItems={galleryItems}
                    placeholder="https://... ou /f1_hero_banner.jpg (vazio = padrão)"
                    allowClearLabel="Usar Padrão"
                  />

                  <div className="grid grid-cols-2 gap-3 border-t border-zinc-800 pt-3">
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase tracking-wider text-zinc-400">
                        Enquadramento Focal
                      </label>
                      <select
                        aria-label="Enquadramento focal da imagem"
                        value={draftStyle.backgroundPosition}
                        onChange={(e) =>
                          patchStyle({
                            backgroundPosition: e.target.value as BackgroundPositionKey,
                          })
                        }
                        className="w-full border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100"
                      >
                        <option value="center">Centro</option>
                        <option value="top">Topo</option>
                        <option value="bottom">Base</option>
                        <option value="left">Esquerda</option>
                        <option value="right">Direita</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase tracking-wider text-zinc-400">
                        Ajuste da Imagem
                      </label>
                      <select
                        aria-label="Ajuste da imagem"
                        value={draftStyle.backgroundSize}
                        onChange={(e) =>
                          patchStyle({ backgroundSize: e.target.value as BackgroundSizeKey })
                        }
                        className="w-full border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100"
                      >
                        <option value="cover">Preencher Tela (Cover)</option>
                        <option value="contain">Conter Inteira (Contain)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 border-t border-zinc-800 pt-3">
                    <label className="space-y-1 text-[10px] uppercase tracking-wider text-zinc-400">
                      <span>Cor de Fundo da Página</span>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          value={draftStyle.backgroundColor}
                          onChange={(e) => patchStyle({ backgroundColor: e.target.value })}
                          className="h-8 w-10 border border-zinc-800 bg-zinc-950 cursor-pointer"
                        />
                        <input
                          type="text"
                          value={draftStyle.backgroundColor}
                          onChange={(e) => patchStyle({ backgroundColor: e.target.value })}
                          className="w-full border border-zinc-800 bg-zinc-950 px-2 py-1 text-xs text-zinc-200"
                        />
                      </div>
                    </label>
                    <label className="space-y-1 text-[10px] uppercase tracking-wider text-zinc-400">
                      <span>Cor do Overlay (Película)</span>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          value={draftStyle.overlayColor}
                          onChange={(e) => patchStyle({ overlayColor: e.target.value })}
                          className="h-8 w-10 border border-zinc-800 bg-zinc-950 cursor-pointer"
                        />
                        <input
                          type="text"
                          value={draftStyle.overlayColor}
                          onChange={(e) => patchStyle({ overlayColor: e.target.value })}
                          className="w-full border border-zinc-800 bg-zinc-950 px-2 py-1 text-xs text-zinc-200"
                        />
                      </div>
                    </label>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-zinc-400">
                      <span>Intensidade do Overlay</span>
                      <span className="text-amber-300 font-semibold tabular-nums">
                        {draftStyle.overlayOpacity}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={90}
                      step={5}
                      value={draftStyle.overlayOpacity}
                      onChange={(e) => patchStyle({ overlayOpacity: Number(e.target.value) })}
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                  </div>

                  {/* Background Visual Filter & Motion Effects */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-zinc-800 pt-3">
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase tracking-wider text-zinc-400">
                        Efeito / Filtro no Background
                      </label>
                      <select
                        aria-label="Filtro no background"
                        value={draftStyle.backgroundFilter}
                        onChange={(e) =>
                          patchStyle({
                            backgroundFilter: e.target.value as BackgroundFilterKey,
                          })
                        }
                        className="w-full border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100"
                      >
                        {BACKGROUND_FILTER_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase tracking-wider text-zinc-400">
                        Animação do Background
                      </label>
                      <select
                        aria-label="Animação do background"
                        value={draftStyle.backgroundAnimation}
                        onChange={(e) =>
                          patchStyle({
                            backgroundAnimation: e.target.value as BackgroundAnimationKey,
                          })
                        }
                        className="w-full border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100"
                      >
                        {BACKGROUND_ANIMATION_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Audio / Ambient Soundtrack for Landing Page */}
                  <div className="border-t border-zinc-800 pt-3 space-y-3">
                    <label className="flex items-center justify-between gap-2 cursor-pointer">
                      <span className="text-xs font-semibold text-zinc-100 flex items-center gap-1.5">
                        <Volume2 className="h-4 w-4 text-amber-400" />
                        Áudio / Trilha Sonora da Página
                      </span>
                      <input
                        type="checkbox"
                        checked={draftAudio.enabled}
                        onChange={(e) => patchAudio({ enabled: e.target.checked })}
                        className="accent-amber-400 h-4 w-4"
                      />
                    </label>

                    {draftAudio.enabled && (
                      <div className="border border-zinc-800 bg-zinc-950/70 p-3 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <label className="text-[10px] uppercase tracking-wider text-zinc-400">
                            URL do Áudio (.mp3 / .ogg / .wav) ou Upload (até 2MB)
                          </label>
                          <div className="flex items-center gap-1.5">
                            <input
                              ref={audioFileRef}
                              type="file"
                              accept="audio/mpeg,audio/mp3,audio/ogg,audio/wav,audio/webm,audio/mp4"
                              onChange={handleAudioFileUpload}
                              className="hidden"
                            />
                            <button
                              type="button"
                              onClick={() => audioFileRef.current?.click()}
                              className="inline-flex items-center gap-1 border border-zinc-700 bg-zinc-900 px-2 py-1 text-[10px] text-zinc-200 hover:border-amber-400 cursor-pointer"
                            >
                              <Upload className="h-3 w-3" />
                              Upload Áudio
                            </button>
                          </div>
                        </div>

                        <input
                          type="text"
                          value={
                            draftAudio.url.startsWith("data:audio/")
                              ? "[Áudio enviado localmente]"
                              : draftAudio.url
                          }
                          onChange={(e) => patchAudio({ url: e.target.value })}
                          placeholder="https://.../trilha.mp3 ou /audio/pitwall.mp3"
                          className="w-full border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-amber-400"
                        />

                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={draftAudio.title}
                            onChange={(e) => patchAudio({ title: e.target.value })}
                            placeholder="Nome da faixa no player"
                            className="border border-zinc-800 bg-zinc-900 px-2 py-1 text-xs text-zinc-100"
                          />
                          <label className="space-y-0.5 text-[10px] text-zinc-400">
                            <span>Volume ({draftAudio.volume}%)</span>
                            <input
                              type="range"
                              min={0}
                              max={100}
                              step={5}
                              value={draftAudio.volume}
                              onChange={(e) => patchAudio({ volume: Number(e.target.value) })}
                              className="w-full accent-amber-400"
                            />
                          </label>
                        </div>

                        <div className="grid grid-cols-3 gap-2 text-[11px] text-zinc-300">
                          <label className="flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={draftAudio.loop}
                              onChange={(e) => patchAudio({ loop: e.target.checked })}
                              className="accent-amber-400"
                            />
                            Loop
                          </label>
                          <label className="flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={draftAudio.autoplay}
                              onChange={(e) => patchAudio({ autoplay: e.target.checked })}
                              className="accent-amber-400"
                            />
                            Autoplay
                          </label>
                          <label className="flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={draftAudio.showPlayer}
                              onChange={(e) => patchAudio({ showPlayer: e.target.checked })}
                              className="accent-amber-400"
                            />
                            Player
                          </label>
                        </div>

                        {draftAudio.url && (
                          <audio
                            controls
                            src={draftAudio.url}
                            className="w-full h-8"
                          />
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 4: BLOCOS */}
              {activeTab === "blocks" && (
                <PageBlocksEditor
                  blocks={draftBlocks}
                  onChange={setDraftBlocks}
                  galleryItems={galleryItems}
                  accentColor={draftStyle.accentColor}
                  focusedBlockId={focusedBlockId}
                />
              )}

              {/* TAB 5: CÓDIGO LIVRE (HTML/CSS/JS) */}
              {activeTab === "code" && (
                <PageCustomCodeEditor value={draftCustomCode} onChange={setDraftCustomCode} />
              )}

              {/* Save Footer */}
              <div className="pt-3 border-t border-zinc-800 flex items-center justify-between gap-2">
                <span className="text-[11px] text-zinc-500">
                  Sincroniza via API <code className="text-zinc-400">site-config</code>.
                </span>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={handleSave}
                  className="inline-flex items-center gap-1.5 bg-amber-400 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-300 disabled:opacity-50 cursor-pointer shrink-0"
                >
                  <Save className="h-3.5 w-3.5" />
                  {isPending ? "Salvando..." : "Salvar e Publicar"}
                </button>
              </div>
            </div>

            {/* Live Preview Column */}
            <div className="xl:col-span-6 xl:sticky xl:top-4">
              <PageLivePreview
                path={activePage.path}
                eyebrow={draftEyebrow}
                title={draftTitle}
                subtitle={draftSubtitle}
                heroActions={draftHeroActions}
                backgroundImageUrl={draftBgUrl}
                showNavbar={draftShowNavbar}
                showAuthBar={draftShowAuthBar}
                showFooter={draftShowFooter}
                titlePosition={draftTitlePosition}
                style={draftStyle}
                blocks={draftBlocks}
                customCode={draftCustomCode}
                audio={draftAudio}
                onSelectSection={(target) => {
                  if (target.type === "hero") {
                    setActiveTab("hero");
                    setFocusedBlockId(null);
                  } else {
                    setActiveTab("blocks");
                    setFocusedBlockId(target.blockId);
                  }
                }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
