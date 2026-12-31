"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Compass,
  ExternalLink,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import {
  MANUAL_CATEGORIES,
  type LoadedManual,
  type ManualCategoryId,
} from "@/lib/manuals-catalog";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";

interface TutorialsHubProps {
  manuals: LoadedManual[];
}

const CATEGORY_BADGE: Record<ManualCategoryId, { label: string; classes: string }> = {
  start: {
    label: "Comece Aqui",
    classes: "border-amber-500/40 bg-amber-500/10 text-amber-300",
  },
  global: {
    label: "App (Global)",
    classes: "border-indigo-500/40 bg-indigo-500/10 text-indigo-300",
  },
  content: {
    label: "Fluxo de Conteúdo",
    classes: "border-teal-500/40 bg-teal-500/10 text-teal-300",
  },
  infra: {
    label: "Infra & APIs",
    classes: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  },
};

export function TutorialsHub({ manuals }: TutorialsHubProps) {
  const [category, setCategory] = useState<"all" | ManualCategoryId>("all");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return manuals.filter((manual) => {
      if (category !== "all" && manual.category !== category) return false;
      if (!q) return true;
      const haystack = [
        manual.order,
        manual.title,
        manual.summary,
        manual.routeHref,
        ...manual.tags,
        manual.content,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [manuals, category, query]);

  const startManual = manuals.find((m) => m.slug === "visao-geral-e-fluxos");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tutoriais & Manuais do CMS"
        description="Guia prático e completo de todas as 16 features do Manager-Products — sincronizado diretamente com docs/manuais/."
        actions={
          startManual ? (
            <Link
              href={`/tutoriais/${startManual.slug}`}
              className="inline-flex items-center gap-2 bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 transition-colors"
            >
              <Compass className="h-3.5 w-3.5" />
              Começar pelos Fluxos Ponta a Ponta
            </Link>
          ) : null
        }
      />

      {/* Destaque de entrada rápida */}
      {startManual && !query && category === "all" && (
        <div className="border border-amber-500/30 bg-amber-500/5 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-300">
              <Sparkles className="h-3.5 w-3.5" />
              Perdido no painel? Leia este primeiro
            </div>
            <h2 className="text-base font-bold text-zinc-100">
              {startManual.order} — {startManual.title}
            </h2>
            <p className="text-xs text-zinc-300 max-w-2xl leading-relaxed">
              {startManual.summary}
            </p>
          </div>
          <Link
            href={`/tutoriais/${startManual.slug}`}
            className="inline-flex items-center gap-1.5 border border-amber-500/40 bg-amber-500/15 px-4 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-500/25 transition-colors shrink-0 self-start md:self-center"
          >
            Ler Guia de Fluxos
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* Barra de Busca e Filtros */}
      <div className="border border-zinc-800 bg-zinc-900/40 p-4 space-y-3">
        <div className="relative">
          <Search className="h-4 w-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por módulo, botão, recurso ou palavra-chave (ex.: Video Studio, UTM, Muse, API Key, Daily)..."
            className="w-full border border-zinc-700 bg-zinc-950 pl-9 pr-9 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-indigo-500 outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Limpar busca"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-100 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCategory("all")}
            className={`border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
              category === "all"
                ? "border-indigo-500/60 bg-indigo-500/15 text-indigo-200"
                : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200"
            }`}
          >
            Todos ({manuals.length})
          </button>
          {MANUAL_CATEGORIES.map((cat) => {
            const count = manuals.filter((m) => m.category === cat.id).length;
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "border-indigo-500/60 bg-indigo-500/15 text-indigo-200"
                    : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {cat.label} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Grid de Manuais */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-5 w-5" />}
          title="Nenhum manual encontrado"
          description="Tente buscar por outro termo ou limpar os filtros de categoria."
          action={
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setCategory("all");
              }}
              className="border border-zinc-700 bg-zinc-900 px-3.5 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800 cursor-pointer"
            >
              Limpar filtros
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((manual) => {
            const badge = CATEGORY_BADGE[manual.category];
            return (
              <div
                key={manual.slug}
                className="border border-zinc-800 bg-zinc-900/40 p-5 flex flex-col justify-between gap-4 hover:border-indigo-500/40 transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${badge.classes}`}
                    >
                      {badge.label}
                    </span>
                    <span className="text-xs font-mono text-zinc-500">
                      #{manual.order} · {manual.routeHref}
                    </span>
                  </div>

                  <Link href={`/tutoriais/${manual.slug}`} className="block group">
                    <h3 className="text-base font-bold text-zinc-100 group-hover:text-indigo-300 transition-colors">
                      {manual.title}
                    </h3>
                  </Link>

                  <p className="text-xs text-zinc-400 leading-relaxed">{manual.summary}</p>

                  <div className="flex flex-wrap gap-1 pt-1">
                    {manual.tags.slice(0, 4).map((tag) => (
                      <span
                        key={tag}
                        className="border border-zinc-800 bg-zinc-950 px-1.5 py-0.5 text-[10px] text-zinc-400"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-zinc-800/80">
                  <Link
                    href={`/tutoriais/${manual.slug}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-300 hover:text-indigo-200"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    Ler Manual
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                  <Link
                    href={manual.routeHref}
                    className="inline-flex items-center gap-1 border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-[11px] font-medium text-zinc-300 hover:border-zinc-700 hover:text-zinc-100 transition-colors"
                  >
                    {manual.routeLabel}
                    <ExternalLink className="h-3 w-3 text-zinc-500" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
