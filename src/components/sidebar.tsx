"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  FolderKanban,
  ListTodo,
  CalendarDays,
  Image as ImageIcon,
  FileText,
  Share2,
  KeyRound,
  ScrollText,
  LogOut,
  Server,
  Menu,
  X,
} from "lucide-react";
import { setActiveProjectAction } from "@/app/actions/project-context";

export interface SidebarProject {
  id: string;
  name: string;
  slug: string;
  status: string;
}

interface SidebarProps {
  projects: SidebarProject[];
  activeProjectId: string | null;
}

const projectNavItems = [
  { href: "/", label: "Visão Geral", icon: LayoutDashboard },
  { href: "/roadmap", label: "Roadmap & Triagem", icon: ListTodo },
  { href: "/agenda", label: "Agenda", icon: CalendarDays },
  { href: "/graphic-studio", label: "Estúdio Gráfico", icon: ImageIcon },
  { href: "/blog", label: "Blog & CMS", icon: FileText },
  { href: "/social", label: "Social Hub", icon: Share2 },
  { href: "/api-keys", label: "API Keys", icon: KeyRound },
  { href: "/logs", label: "Logs & Eventos", icon: ScrollText },
];

export function Sidebar({ projects, activeProjectId }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const activeProject = projects.find((p) => p.id === activeProjectId) ?? projects[0] ?? null;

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
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600/20 text-indigo-400 border border-indigo-500/30">
            <Server className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-bold text-zinc-100 leading-tight logo-shadow">
              {activeProject ? activeProject.name : "manager_products"}
            </p>
            <p className="text-[11px] text-zinc-400 leading-tight">
              {activeProject ? `Projeto ativo · ${activeProject.slug}` : "Admin & API Hub"}
            </p>
          </div>
        </Link>

        <button
          type="button"
          aria-label={mobileOpen ? "Fechar menu" : "Abrir menu"}
          onClick={() => setMobileOpen((prev) => !prev)}
          className="rounded-lg border border-zinc-800 p-2 text-zinc-300 hover:bg-zinc-900 hover:text-white cursor-pointer"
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

      {/* Sidebar (Drawer no mobile, fixa no desktop) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 shrink-0 border-r border-zinc-800 bg-zinc-950 flex flex-col justify-between p-4 transition-transform duration-200 md:sticky md:top-0 md:h-screen md:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="space-y-4 overflow-y-auto">
          <div className="flex items-center justify-between px-2 py-2">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600/20 text-indigo-400 border border-indigo-500/30">
                <Server className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-zinc-100 logo-shadow">manager_products</p>
                <p className="text-xs text-zinc-400">Admin &amp; API Hub</p>
              </div>
            </div>
            <button
              type="button"
              aria-label="Fechar menu"
              onClick={() => setMobileOpen(false)}
              className="md:hidden rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Seletor de Projeto Ativo (estilo Supabase) */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-2.5 space-y-2">
            <div className="flex items-center justify-between px-0.5">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                Projeto Ativo
              </span>
              {activeProject && (
                <span className="inline-flex items-center gap-1.5 text-[10px] text-zinc-400 capitalize">
                  <span className={`h-1.5 w-1.5 rounded-full ${statusDot}`} />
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
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs font-semibold text-zinc-100 focus:border-indigo-500 outline-none cursor-pointer"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.slug})
                  </option>
                ))}
              </select>
            ) : (
              <p className="text-xs text-zinc-500 px-0.5">Nenhum projeto cadastrado</p>
            )}

            <Link
              href="/projects"
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                pathname === "/projects"
                  ? "bg-indigo-600/20 text-indigo-300 border border-indigo-500/30"
                  : "text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
              }`}
            >
              <FolderKanban className="h-3.5 w-3.5 shrink-0" />
              Todos os Projetos ({projects.length})
            </Link>
          </div>

          <nav className="space-y-1">
            {projectNavItems.map((item) => {
              const active = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    active
                      ? "bg-indigo-600/15 text-indigo-300 border border-indigo-500/20"
                      : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <button
          onClick={handleLogout}
          className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-zinc-400 hover:bg-zinc-900 hover:text-red-300 transition-colors cursor-pointer"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          Sair
        </button>
      </aside>
    </>
  );
}
