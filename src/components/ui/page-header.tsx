import type { ReactNode } from "react";
import { StatusBadge } from "@/components/ui/status-badge";

interface PageHeaderProps {
  title: string;
  description?: string;
  projectBadge?: {
    name: string;
    slug: string;
    status?: string;
  };
  actions?: ReactNode;
}

export function PageHeader({
  title,
  description,
  projectBadge,
  actions,
}: PageHeaderProps) {
  return (
    <header className="flex flex-col gap-4 border-b border-zinc-800/80 pb-5 xl:flex-row xl:flex-wrap xl:items-end xl:justify-between">
      <div className="space-y-1.5 min-w-0 flex-1 basis-[280px]">
        {projectBadge && (
          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
            <span className="uppercase tracking-wider text-[10px] font-semibold text-zinc-500">
              Projeto ativo
            </span>
            <span className="text-zinc-600">·</span>
            <span className="font-semibold text-zinc-200">{projectBadge.name}</span>
            <span className="bg-zinc-900 border border-zinc-800 px-1.5 py-0.5 text-[11px] font-mono text-zinc-400">
              {projectBadge.slug}
            </span>
            {projectBadge.status && <StatusBadge status={projectBadge.status} />}
          </div>
        )}
        <h1 className="text-2xl font-bold tracking-tight text-zinc-100">{title}</h1>
        {description && <p className="text-sm text-zinc-400 max-w-3xl">{description}</p>}
      </div>

      {actions && (
        <div className="flex flex-wrap items-center gap-2 max-w-full">{actions}</div>
      )}
    </header>
  );
}
