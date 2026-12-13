import type { ReactNode } from "react";

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="border border-dashed border-zinc-800 bg-zinc-900/30 p-8 text-center space-y-3">
      {icon && (
        <div className="mx-auto flex h-10 w-10 items-center justify-center border border-zinc-800 bg-zinc-900 text-zinc-400">
          {icon}
        </div>
      )}
      <div className="space-y-1">
        <p className="text-sm font-semibold text-zinc-200">{title}</p>
        <p className="text-xs text-zinc-400 max-w-md mx-auto">{description}</p>
      </div>
      {action && <div className="pt-1">{action}</div>}
    </div>
  );
}
