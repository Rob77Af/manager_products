const STATUS_STYLES: Record<string, { classes: string; defaultLabel: string }> = {
  online: {
    classes: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    defaultLabel: "Online",
  },
  offline: {
    classes: "bg-red-500/15 text-red-300 border-red-500/30",
    defaultLabel: "Offline",
  },
  degraded: {
    classes: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    defaultLabel: "Instável",
  },
  unknown: {
    classes: "bg-zinc-500/15 text-zinc-300 border-zinc-500/30",
    defaultLabel: "Desconhecido",
  },
  published: {
    classes: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    defaultLabel: "Publicado",
  },
  pending_review: {
    classes: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    defaultLabel: "Em revisão",
  },
  scheduled: {
    classes: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30",
    defaultLabel: "Agendado",
  },
  draft: {
    classes: "bg-zinc-700/30 text-zinc-300 border-zinc-700/60",
    defaultLabel: "Rascunho",
  },
  idea: {
    classes: "bg-sky-500/15 text-sky-300 border-sky-500/30",
    defaultLabel: "Ideia",
  },
  archived: {
    classes: "bg-zinc-800/70 text-zinc-400 border-zinc-700/50",
    defaultLabel: "Arquivado",
  },
  todo: {
    classes: "bg-zinc-700/30 text-zinc-300 border-zinc-700/60",
    defaultLabel: "A fazer",
  },
  in_progress: {
    classes: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    defaultLabel: "Em andamento",
  },
  done: {
    classes: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    defaultLabel: "Concluído",
  },
  ok: {
    classes: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    defaultLabel: "OK",
  },
  error: {
    classes: "bg-red-500/15 text-red-300 border-red-500/30",
    defaultLabel: "Erro",
  },
  active: {
    classes: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    defaultLabel: "Ativa",
  },
  revoked: {
    classes: "bg-red-500/15 text-red-300 border-red-500/30",
    defaultLabel: "Revogada",
  },
};

export function StatusBadge({
  status,
  label,
}: {
  status: string;
  label?: string;
}) {
  const normalized = status.toLowerCase();
  const entry = STATUS_STYLES[normalized] ?? {
    classes: "bg-zinc-700/30 text-zinc-300 border-zinc-700/60",
    defaultLabel: status,
  };

  return (
    <span
      className={`inline-flex items-center whitespace-nowrap shrink-0 border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${entry.classes}`}
    >
      {label ?? entry.defaultLabel}
    </span>
  );
}
