import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ExternalLink,
  List,
} from "lucide-react";
import {
  MANUAL_CATALOG,
  MANUAL_CATEGORIES,
  getManualBySlug,
} from "@/lib/manuals";
import { ManualMarkdownViewer } from "@/components/tutorials/manual-markdown-viewer";
import { PageHeader } from "@/components/ui/page-header";

export const dynamic = "force-dynamic";

export default async function ManualDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const manual = await getManualBySlug(slug);
  if (!manual) {
    notFound();
  }

  const currentIdx = MANUAL_CATALOG.findIndex((m) => m.slug === manual.slug);
  const prevManual = currentIdx > 0 ? MANUAL_CATALOG[currentIdx - 1] : null;
  const nextManual =
    currentIdx >= 0 && currentIdx < MANUAL_CATALOG.length - 1
      ? MANUAL_CATALOG[currentIdx + 1]
      : null;

  const categoryMeta = MANUAL_CATEGORIES.find((c) => c.id === manual.category);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
        <Link
          href="/tutoriais"
          className="inline-flex items-center gap-1.5 text-zinc-300 hover:text-indigo-300 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar para todos os tutoriais
        </Link>
        <span className="font-mono text-[11px] text-zinc-500">
          docs/manuais/{manual.fileName}
        </span>
      </div>

      <PageHeader
        title={`${manual.order} — ${manual.title}`}
        description={`${categoryMeta?.label ?? "Manual"} · ${manual.summary}`}
        actions={
          <Link
            href={manual.routeHref}
            className="inline-flex items-center gap-1.5 bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 transition-colors"
          >
            {manual.routeLabel}
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_260px] gap-6 items-start">
        <div className="border border-zinc-800 bg-zinc-900/40 p-5 sm:p-7">
          <ManualMarkdownViewer markdown={manual.content} />
        </div>

        {/* Índice Lateral */}
        <aside className="border border-zinc-800 bg-zinc-900/40 p-4 space-y-3 lg:sticky lg:top-6">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
            <List className="h-3.5 w-3.5 text-indigo-400" />
            Nesta página
          </p>
          {manual.headings.length > 0 ? (
            <nav className="space-y-1.5" aria-label="Sumário do manual">
              {manual.headings.map((h) => (
                <a
                  key={h.id}
                  href={`#${h.id}`}
                  className={`block text-xs transition-colors hover:text-indigo-300 ${
                    h.level === 3
                      ? "pl-3 text-zinc-400"
                      : "font-medium text-zinc-200"
                  }`}
                >
                  {h.text}
                </a>
              ))}
            </nav>
          ) : (
            <p className="text-xs text-zinc-500">Sem seções indexadas.</p>
          )}

          <div className="pt-3 border-t border-zinc-800 space-y-2">
            <Link
              href={manual.routeHref}
              className="w-full inline-flex items-center justify-center gap-1.5 border border-indigo-500/40 bg-indigo-500/10 px-3 py-1.5 text-xs font-semibold text-indigo-200 hover:bg-indigo-500/20 transition-colors"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              {manual.routeLabel}
            </Link>
            <Link
              href="/tutoriais"
              className="w-full inline-flex items-center justify-center gap-1.5 border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-300 hover:text-zinc-100 transition-colors"
            >
              <BookOpen className="h-3.5 w-3.5" />
              Índice de Manuais
            </Link>
          </div>
        </aside>
      </div>

      {/* Navegação Anterior / Próximo */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
        {prevManual ? (
          <Link
            href={`/tutoriais/${prevManual.slug}`}
            className="border border-zinc-800 bg-zinc-900/40 p-4 hover:border-indigo-500/40 transition-colors flex flex-col gap-1"
          >
            <span className="text-[11px] text-zinc-500 inline-flex items-center gap-1">
              <ArrowLeft className="h-3 w-3" />
              Manual Anterior
            </span>
            <span className="text-sm font-semibold text-zinc-100">
              {prevManual.order} — {prevManual.title}
            </span>
          </Link>
        ) : (
          <div />
        )}

        {nextManual ? (
          <Link
            href={`/tutoriais/${nextManual.slug}`}
            className="border border-zinc-800 bg-zinc-900/40 p-4 hover:border-indigo-500/40 transition-colors flex flex-col items-end text-right gap-1"
          >
            <span className="text-[11px] text-zinc-500 inline-flex items-center gap-1">
              Próximo Manual
              <ArrowRight className="h-3 w-3" />
            </span>
            <span className="text-sm font-semibold text-zinc-100">
              {nextManual.order} — {nextManual.title}
            </span>
          </Link>
        ) : (
          <div />
        )}
      </div>
    </div>
  );
}
