"use client";

import { useMemo, useState, useTransition } from "react";
import {
  Check,
  ExternalLink,
  Eye,
  LayoutTemplate,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import {
  createCustomSitePageAction,
  deleteCustomSitePageAction,
  saveSitePageConfigAction,
} from "@/app/actions/site-pages";
import type { ProjectGalleryItem } from "@/lib/project-gallery";
import {
  TITLE_POSITION_OPTIONS,
  type ManagedPageConfig,
  type ManagedPageTemplate,
  type TitlePosition,
} from "@/lib/site-pages";

interface SitePagesManagerProps {
  projectId: string;
  projectName: string;
  projectSlug: string;
  projectBaseUrl?: string | null;
  initialPages: ManagedPageConfig[];
  galleryItems: ProjectGalleryItem[];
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
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Create custom page modal/drawer inline
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newSlug, setNewSlug] = useState("");
  const [newLabel, setNewLabel] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [newTemplate, setNewTemplate] = useState<ManagedPageTemplate>("clean-hero");

  const activePage = useMemo(
    () => pages.find((p) => p.path === selectedPath) ?? pages[0],
    [pages, selectedPath]
  );

  // Draft form state synced with selected page
  const [draftLabel, setDraftLabel] = useState(activePage?.label ?? "");
  const [draftTitle, setDraftTitle] = useState(activePage?.title ?? "");
  const [draftBgUrl, setDraftBgUrl] = useState(activePage?.backgroundImageUrl ?? "");
  const [draftShowNavbar, setDraftShowNavbar] = useState(activePage?.showNavbar ?? true);
  const [draftShowAuthBar, setDraftShowAuthBar] = useState(activePage?.showAuthBar ?? true);
  const [draftTitlePosition, setDraftTitlePosition] = useState<TitlePosition>(
    activePage?.titlePosition ?? "center"
  );
  const [draftPublished, setDraftPublished] = useState(activePage?.published ?? true);

  const selectPage = (page: ManagedPageConfig) => {
    setSelectedPath(page.path);
    setDraftLabel(page.label);
    setDraftTitle(page.title);
    setDraftBgUrl(page.backgroundImageUrl ?? "");
    setDraftShowNavbar(page.showNavbar);
    setDraftShowAuthBar(page.showAuthBar);
    setDraftTitlePosition(page.titlePosition);
    setDraftPublished(page.published);
    setFeedback(null);
  };

  const cleanBaseUrl = (projectBaseUrl ?? "").replace(/\/+$/, "");

  const handleSave = () => {
    if (!activePage) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await saveSitePageConfigAction({
        projectId,
        path: activePage.path,
        label: draftLabel,
        title: draftTitle,
        backgroundImageUrl: draftBgUrl.trim() || null,
        showNavbar: draftShowNavbar,
        showAuthBar: draftShowAuthBar,
        titlePosition: draftTitlePosition,
        published: draftPublished,
        template: activePage.template,
      });

      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        return;
      }

      setPages(res.pages);
      setFeedback({
        type: "ok",
        text: `Configuração da página ${activePage.path} salva e publicada na API site-config.`,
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
        titlePosition: "center",
        template: newTemplate,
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
      selectPage(res.page);
      setFeedback({
        type: "ok",
        text: `Página limpa criada em ${res.page.path}. Pronta para consumo via API Manager Products.`,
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

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
        <div>
          <h1 className="text-lg font-semibold text-zinc-100 flex items-center gap-2">
            <LayoutTemplate className="h-5 w-5 text-amber-400" />
            Páginas &amp; Layout — {projectName}
          </h1>
          <p className="text-xs text-zinc-400 mt-1">
            Edite background, exibição de Navbar e posicionamento de título das páginas do projeto
            ou crie novas páginas limpas em <code className="text-amber-300">/p/[slug]</code> via{" "}
            <code className="text-zinc-300">/api/v1/projects/{projectSlug}/site-config</code>.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateForm((v) => !v)}
          className="inline-flex items-center gap-1.5 bg-amber-400 px-3.5 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-300 transition-colors cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Nova Página Limpa (/p/slug)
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

      {showCreateForm && (
        <div className="border border-amber-400/40 bg-zinc-900/70 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-amber-300">
              Criar Nova Página Limpa (Template Base + URL)
            </h2>
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="text-xs text-zinc-400 hover:text-zinc-200 cursor-pointer"
            >
              Cancelar
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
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
                Título exibido na página
              </label>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Ex: GP DE MÔNACO 2026"
                className="w-full border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-amber-400"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] uppercase tracking-wider text-zinc-400">
                Template inicial
              </label>
              <select
                aria-label="Template inicial"
                value={newTemplate}
                onChange={(e) => setNewTemplate(e.target.value as ManagedPageTemplate)}
                className="w-full border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-amber-400"
              >
                <option value="clean-hero">Clean Hero (Tela Cheia)</option>
                <option value="editorial">Editorial (Pronto para Blocos)</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end">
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Lista de Páginas */}
        <aside className="lg:col-span-3 space-y-2 border border-zinc-800 bg-zinc-900/40 p-3">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400 px-1">
            Páginas Gerenciadas ({pages.length})
          </div>
          <div className="space-y-1.5">
            {pages.map((p) => {
              const isSelected = p.path === activePage?.path;
              return (
                <button
                  key={p.path}
                  type="button"
                  onClick={() => selectPage(p)}
                  className={`w-full border px-3 py-2 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? "border-amber-400 bg-amber-400/10 text-zinc-100"
                      : "border-zinc-800 bg-zinc-950/60 text-zinc-300 hover:border-zinc-600"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold truncate">{p.label}</span>
                    <span
                      className={`text-[9px] uppercase px-1.5 py-0.5 border ${
                        p.kind === "existing"
                          ? "border-zinc-700 text-zinc-400"
                          : "border-amber-400/40 text-amber-300"
                      }`}
                    >
                      {p.kind === "existing" ? "Nativa" : "Nova"}
                    </span>
                  </div>
                  <div className="text-[11px] text-zinc-400 mt-0.5 truncate">{p.path}</div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Editor + Preview */}
        {activePage && (
          <div className="lg:col-span-9 grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            <div className="xl:col-span-6 border border-zinc-800 bg-zinc-900/40 p-4 space-y-4">
              <div className="flex items-center justify-between gap-2 border-b border-zinc-800 pb-3">
                <div>
                  <h2 className="text-sm font-semibold text-zinc-100">{activePage.label}</h2>
                  <p className="text-[11px] text-zinc-400">
                    Rota: <span className="text-amber-300">{activePage.path}</span>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {cleanBaseUrl && (
                    <a
                      href={`${cleanBaseUrl}${activePage.path}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 border border-zinc-700 px-2.5 py-1.5 text-[11px] text-zinc-200 hover:border-amber-400"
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
                      className="inline-flex items-center gap-1 border border-red-500/40 px-2.5 py-1.5 text-[11px] text-red-300 hover:bg-red-950/50 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                      Excluir
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-[10px] uppercase tracking-wider text-zinc-400">
                    Título da Página
                  </label>
                  <input
                    type="text"
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    placeholder="Ex: THE STRATEGIST ONE"
                    className="w-full border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-amber-400"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] uppercase tracking-wider text-zinc-400">
                    Imagem de Background (URL ou Galeria)
                  </label>
                  <input
                    type="text"
                    value={draftBgUrl}
                    onChange={(e) => setDraftBgUrl(e.target.value)}
                    placeholder="https://... ou /f1_hero_banner.jpg (vazio = padrão)"
                    className="w-full border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-amber-400"
                  />
                  {galleryItems.length > 0 && (
                    <div className="flex gap-1.5 overflow-x-auto pb-1 pt-0.5">
                      <button
                        type="button"
                        onClick={() => setDraftBgUrl("")}
                        className="shrink-0 border border-zinc-700 px-2 py-1 text-[10px] text-zinc-300 hover:border-amber-400 cursor-pointer"
                      >
                        Padrão
                      </button>
                      {galleryItems.slice(0, 10).map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setDraftBgUrl(item.imageUrl)}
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
                </div>

                {/* Toggles de Navbar e Barra de Acesso */}
                <div className="space-y-2 border-t border-zinc-800 pt-3">
                  <label className="flex items-center justify-between gap-2 text-xs text-zinc-200 cursor-pointer">
                    <span>Exibir Navbar principal (padrão ativo)</span>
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

                {/* Seletor visual 3x3 de Posição do Título */}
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
              </div>

              <div className="pt-2 border-t border-zinc-800 flex justify-end">
                <button
                  type="button"
                  disabled={isPending}
                  onClick={handleSave}
                  className="inline-flex items-center gap-1.5 bg-amber-400 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-300 disabled:opacity-50 cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" />
                  {isPending ? "Salvando..." : "Salvar alterações"}
                </button>
              </div>
            </div>

            {/* Pré-visualização ao vivo */}
            <div className="xl:col-span-6 border border-zinc-800 bg-zinc-950 p-4 space-y-3">
              <div className="flex items-center justify-between text-[11px] text-zinc-400">
                <span className="inline-flex items-center gap-1.5 uppercase tracking-wider font-semibold text-zinc-300">
                  <Eye className="h-3.5 w-3.5 text-amber-400" />
                  Pré-visualização de Layout
                </span>
                <span>{activePage.path}</span>
              </div>

              <div className="border border-zinc-800 bg-black overflow-hidden flex flex-col aspect-[16/10]">
                {draftShowNavbar && (
                  <div className="h-7 bg-black border-b border-zinc-800 px-3 flex items-center justify-between text-[9px] uppercase tracking-wider text-zinc-300 shrink-0">
                    <span className="font-bold italic text-amber-400">TS1 NAVBAR</span>
                    <span className="text-zinc-500">LINKS · STATUS</span>
                  </div>
                )}
                {activePage.path === "/" && draftShowAuthBar && (
                  <div className="h-6 bg-zinc-950 border-b border-zinc-800 px-3 flex items-center justify-between text-[8px] uppercase tracking-wider text-zinc-400 shrink-0">
                    <span>PRÓXIMO GP</span>
                    <span>ENTRAR · ALISTAR-SE</span>
                  </div>
                )}
                <div
                  className={`relative flex-1 bg-zinc-950 bg-cover bg-center p-5 flex ${getPreviewPositionClasses(
                    draftTitlePosition
                  )}`}
                  style={
                    draftBgUrl.trim()
                      ? { backgroundImage: `url("${draftBgUrl.trim()}")` }
                      : undefined
                  }
                >
                  <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/30 to-black/65 pointer-events-none" />
                  <div className="relative z-10 max-w-[85%]">
                    <div className="text-base sm:text-lg font-bold italic uppercase tracking-wider text-white drop-shadow">
                      {draftTitle.trim() || "TÍTULO DA PÁGINA"}
                    </div>
                  </div>
                </div>
              </div>

              <p className="text-[11px] text-zinc-500">
                Estrutura preparada para evolução futura com blocos de texto e componentes prontos
                no campo <code className="text-zinc-400">blocks</code> da API.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
