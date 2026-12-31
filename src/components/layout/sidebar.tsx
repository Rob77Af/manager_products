"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  FolderKanban,
  ListTodo,
  CalendarDays,
  Image as ImageIcon,
  Images,
  FileText,
  Share2,
  KeyRound,
  ScrollText,
  LogOut,
  Server,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  ExternalLink,
  Newspaper,
  Clapperboard,
  Bot,
  BookOpen,
  LayoutTemplate,
  Megaphone,
} from "lucide-react";
import { setActiveProjectAction } from "@/app/actions/project-context";
import { BRAND_CONFIG } from "@/lib/brand-config";
import type { ProjectQuickLink } from "@/lib/project-links";
import { ALL_MODULE_IDS, type ProjectModuleId } from "@/lib/project-modules";

export interface SidebarProject {
  id: string;
  name: string;
  slug: string;
  status: string;
  baseUrl?: string;
  quickLinks?: ProjectQuickLink[];
  enabledModules: ProjectModuleId[];
}

interface SidebarProps {
  projects: SidebarProject[];
  activeProjectId: string | null;
}

interface NavItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  moduleId?: ProjectModuleId;
}

interface NavGroup {
  id: string;
  title: string;
  items: NavItem[];
}

const SIDEBAR_STORAGE_KEY = "mp_sidebar_collapsed";

const appNavItems: NavItem[] = [
  { href: "/", label: "Visão Geral", icon: LayoutDashboard },
  { href: "/roadmap", label: "Roadmap & Triagem", icon: ListTodo },
  { href: "/agenda", label: "Agenda", icon: CalendarDays },
  { href: "/projects", label: "Projetos", icon: FolderKanban },
  { href: "/ai-chat", label: "Modelos IA (Free)", icon: Bot },
  { href: "/tutoriais", label: "Tutoriais", icon: BookOpen },
];

const projectNavGroups: NavGroup[] = [
  {
    id: "content",
    title: "Fluxo de Conteúdo",
    items: [
      { href: "/blog", label: "Blog & CMS", icon: FileText, moduleId: "blog" },
      { href: "/pautas", label: "Pautas Muse", icon: Bot, moduleId: "blog" },
      {
        href: "/daily-layout",
        label: "Diagramação Daily",
        icon: Newspaper,
        moduleId: "daily-layout",
      },
      {
        href: "/scripts",
        label: "Roteiros & Cenas",
        icon: Clapperboard,
        moduleId: "scripts",
      },
      {
        href: "/graphic-studio",
        label: "Estúdio Gráfico",
        icon: ImageIcon,
        moduleId: "graphic-studio",
      },
      { href: "/gallery", label: "Galeria de Imagens", icon: Images },
      { href: "/pages", label: "Páginas & Layout", icon: LayoutTemplate },
      { href: "/marketing", label: "Marketing & Ads", icon: Megaphone },
      { href: "/social", label: "Social Hub", icon: Share2, moduleId: "social" },
    ],
  },
  {
    id: "infra",
    title: "Infra do Projeto",
    items: [
      { href: "/api-keys", label: "API Keys", icon: KeyRound },
      { href: "/logs", label: "Logs & Eventos", icon: ScrollText },
    ],
  },
];

export function Sidebar({ projects, activeProjectId }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    try {
      if (localStorage.getItem(SIDEBAR_STORAGE_KEY) === "1") {
        setCollapsed(true);
      }
    } catch {
      // ignore
    }
  }, []);

  function toggleCollapsed() {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? "1" : "0");
      } catch {
        // ignore
      }
      return next;
    });
  }

  const activeProject = projects.find((p) => p.id === activeProjectId) ?? projects[0] ?? null;
  const enabledModules = activeProject?.enabledModules ?? ALL_MODULE_IDS;

  const visibleProjectGroups = projectNavGroups
    .map((group) => ({
      ...group,
      items: group.items.filter(
        (item) => !item.moduleId || enabledModules.includes(item.moduleId)
      ),
    }))
    .filter((group) => group.items.length > 0);

  function handleSelectProject(nextId: string) {
    startTransition(async () => {
      await setActiveProjectAction(nextId);
      router.refresh();
    });
  }

  async function handleLogout() {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const statusDot =
    activeProject?.status === "online"
      ? "bg-emerald-400"
      : activeProject?.status === "degraded"
        ? "bg-amber-400"
        : "bg-zinc-500";

  return (
    <>
      {/* Top Navbar (Mobile) */}
      <header className="md:hidden sticky top-0 z-40 flex items-center justify-between border-b border-zinc-800 bg-zinc-950/95 px-4 py-3">
        <Link href="/" className="flex items-center gap-2.5" onClick={() => setMobileOpen(false)}>
          <div className="flex h-8 w-8 items-center justify-center bg-indigo-600/20 text-indigo-400 border border-indigo-500/30">
            <Server className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-bold text-zinc-100 leading-tight logo-shadow">
              {activeProject ? activeProject.name : BRAND_CONFIG.name}
            </p>
            <p className="text-[11px] text-zinc-400 leading-tight">
              {activeProject ? `Projeto ativo · ${activeProject.slug}` : BRAND_CONFIG.tagline}
            </p>
          </div>
        </Link>

        <button
          type="button"
          aria-label={mobileOpen ? "Fechar menu" : "Abrir menu"}
          onClick={() => setMobileOpen((prev) => !prev)}
          className="border border-zinc-800 p-2 text-zinc-300 hover:bg-zinc-900 hover:text-white cursor-pointer"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 md:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar (Drawer no mobile, retrátil no desktop) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 shrink-0 border-r border-zinc-800 bg-zinc-950 flex flex-col justify-between transition-all duration-200 md:sticky md:top-0 md:h-screen md:translate-x-0 ${collapsed ? "w-64 md:w-16 p-3 md:px-2 md:py-3" : "w-64 p-3"
          } ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="space-y-2.5 overflow-y-auto overflow-x-hidden sidebar-scroll">
          <div
            className={`flex items-center ${collapsed ? "md:flex-col md:gap-1.5 justify-between" : "justify-between px-1"
              } py-0.5`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="flex h-8 w-8 shrink-0 items-center justify-center bg-indigo-600/20 text-indigo-400 border border-indigo-500/30"
                title={
                  activeProject
                    ? `${activeProject.name} (${activeProject.slug})`
                    : BRAND_CONFIG.name
                }
              >
                {BRAND_CONFIG.logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={BRAND_CONFIG.logoUrl}
                    alt={BRAND_CONFIG.name}
                    className="h-5 w-5 object-contain"
                  />
                ) : (
                  <Server className="h-4 w-4" />
                )}
              </div>
              <div className={collapsed ? "md:hidden min-w-0" : "min-w-0"}>
                <p className="text-[15px] font-bold text-zinc-100 logo-shadow truncate leading-tight">
                  {BRAND_CONFIG.name}
                </p>
                <p className="text-xs text-zinc-400 leading-tight">{BRAND_CONFIG.tagline}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={toggleCollapsed}
              title={collapsed ? "Expandir menu lateral" : "Recolher menu lateral"}
              aria-label={collapsed ? "Expandir menu lateral" : "Recolher menu lateral"}
              className="hidden md:flex p-1.5 text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100 cursor-pointer"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              aria-label="Fechar menu"
              onClick={() => setMobileOpen(false)}
              className="md:hidden p-1.5 text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Bloco 1: Contexto Global do App */}
          <nav className="space-y-0.5 pt-1" aria-label="Navegação global do App">
            {!collapsed && (
              <p className="px-2 pb-0.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                App (Global)
              </p>
            )}
            {collapsed && (
              <p className="md:hidden px-2 pb-0.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                App (Global)
              </p>
            )}

            {appNavItems.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname === item.href || pathname.startsWith(`${item.href}/`);
              const Icon = item.icon;
              const labelText =
                item.href === "/projects" ? `${item.label} (${projects.length})` : item.label;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={collapsed ? labelText : undefined}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center text-[15px] font-medium transition-colors ${collapsed ? "md:justify-center md:px-2 px-2.5 py-1.5 gap-2.5" : "gap-2.5 px-2.5 py-1.5"
                    } ${active
                      ? "border-l-2 border-indigo-400 bg-indigo-500/10 text-zinc-100"
                      : "border-l-2 border-transparent text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100"
                    }`}
                >
                  <Icon className={`h-4 w-4 shrink-0 ${active ? "text-indigo-400" : ""}`} />
                  <span className={collapsed ? "md:hidden" : ""}>{labelText}</span>
                </Link>
              );
            })}
          </nav>

          {/* Divisor + Seletor de Projeto Ativo */}
          <div className="border-t border-zinc-800/80 pt-2.5 space-y-2.5">
            <div
              className={`border border-zinc-800 bg-zinc-900/70 p-2 space-y-1.5 ${collapsed ? "md:hidden" : ""
                }`}
            >
              <div className="flex items-center justify-between px-0.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-300">
                  Projeto Ativo
                </span>
                {activeProject && (
                  <span className="inline-flex items-center gap-1.5 text-[11px] text-zinc-400 capitalize">
                    <span className={`h-1.5 w-1.5 ${statusDot}`} />
                    {activeProject.status}
                  </span>
                )}
              </div>

              {projects.length > 0 ? (
                <select
                  value={activeProject?.id ?? ""}
                  disabled={isPending}
                  onChange={(e) => handleSelectProject(e.target.value)}
                  aria-label="Selecionar projeto ativo"
                  className="w-full border border-zinc-700 bg-zinc-950 px-2 py-1 text-[13px] font-semibold text-zinc-100 focus:border-indigo-500 outline-none cursor-pointer"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.slug})
                    </option>
                  ))}
                </select>
              ) : (
                <p className="text-[13px] text-zinc-500 px-0.5">Nenhum projeto cadastrado</p>
              )}

              {activeProject?.quickLinks && activeProject.quickLinks.length > 0 && (
                <div className="pt-0.5 flex flex-wrap items-center gap-1">
                  {activeProject.quickLinks.slice(0, 4).map((qlink) => (
                    <a
                      key={qlink.id}
                      href={qlink.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={qlink.url}
                      className="inline-flex items-center gap-1 border border-zinc-700/80 bg-zinc-950 px-1.5 py-0.5 text-xs text-zinc-300 hover:border-indigo-500/60 hover:text-indigo-200 transition-colors"
                    >
                      <span className="truncate max-w-[96px]">{qlink.label}</span>
                      <ExternalLink className="h-2.5 w-2.5 text-indigo-400 shrink-0" />
                    </a>
                  ))}
                  <Link
                    href="/projects"
                    onClick={() => setMobileOpen(false)}
                    title="Editar links rápidos em Projetos"
                    className="px-1.5 py-0.5 text-xs text-indigo-400 hover:text-indigo-300"
                  >
                    Editar
                  </Link>
                </div>
              )}
            </div>

            {/* Bloco 2: Navegação do Projeto Ativo */}
            <nav className="space-y-2.5" aria-label="Navegação do Projeto Ativo">
              {visibleProjectGroups.map((group, idx) => (
                <div
                  key={group.id}
                  className={`space-y-0.5 ${collapsed && idx > 0 ? "md:border-t md:border-zinc-800/80 md:pt-1.5" : ""
                    }`}
                >
                  {!collapsed && (
                    <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                      {group.title}
                    </p>
                  )}
                  {collapsed && (
                    <p className="md:hidden px-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                      {group.title}
                    </p>
                  )}

                  {group.items.map((item) => {
                    const active = pathname === item.href;
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        title={collapsed ? item.label : undefined}
                        onClick={() => setMobileOpen(false)}
                        className={`flex items-center text-[15px] font-medium transition-colors ${collapsed ? "md:justify-center md:px-2 px-2.5 py-1.5 gap-2.5" : "gap-2.5 px-2.5 py-1.5"
                          } ${active
                            ? "border-l-2 border-indigo-400 bg-indigo-500/10 text-zinc-100"
                            : "border-l-2 border-transparent text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100"
                          }`}
                      >
                        <Icon className={`h-4 w-4 shrink-0 ${active ? "text-indigo-400" : ""}`} />
                        <span className={collapsed ? "md:hidden" : ""}>{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              ))}
            </nav>
          </div>
        </div>

        <button
          onClick={handleLogout}
          title={collapsed ? "Sair" : undefined}
          className={`flex items-center border-t border-zinc-800/80 pt-2 text-[15px] font-medium text-zinc-400 hover:bg-zinc-900 hover:text-red-300 transition-colors cursor-pointer ${collapsed ? "md:justify-center md:px-2 px-2.5 py-1.5 gap-2.5" : "gap-2.5 px-2.5 py-1.5"
            }`}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span className={collapsed ? "md:hidden" : ""}>Sair</span>
        </button>
      </aside>
    </>
  );
}
