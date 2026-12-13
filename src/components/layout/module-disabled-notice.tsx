import Link from "next/link";
import { FolderKanban, Lock } from "lucide-react";

export function ModuleDisabledNotice({
  projectName,
  moduleLabel,
}: {
  projectName: string;
  moduleLabel: string;
}) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-8 text-center space-y-4 max-w-lg mx-auto mt-10">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-zinc-800 text-zinc-400">
        <Lock className="h-5 w-5" />
      </div>
      <div className="space-y-1.5">
        <h2 className="text-lg font-semibold text-zinc-100">
          {moduleLabel} desativado
        </h2>
        <p className="text-sm text-zinc-400">
          Este módulo não está habilitado para o projeto{" "}
          <strong className="text-zinc-200">{projectName}</strong>.
        </p>
      </div>
      <Link
        href="/projects"
        className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-500 transition-colors"
      >
        <FolderKanban className="h-3.5 w-3.5" />
        Gerenciar Módulos em Projetos
      </Link>
    </div>
  );
}
