"use client";

import { useEffect, useState } from "react";
import { Star } from "lucide-react";

const STORAGE_KEY = "mp_default_project_id";
const CHANGE_EVENT = "mp-default-project-change";

export function DefaultProjectButton({ projectId }: { projectId: string }) {
  const [isDefault, setIsDefault] = useState(false);

  useEffect(() => {
    const sync = () => {
      try {
        setIsDefault(window.localStorage.getItem(STORAGE_KEY) === projectId);
      } catch {
        setIsDefault(false);
      }
    };
    sync();
    window.addEventListener(CHANGE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(CHANGE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [projectId]);

  function handleSelect() {
    try {
      window.localStorage.setItem(STORAGE_KEY, projectId);
      window.dispatchEvent(new Event(CHANGE_EVENT));
    } catch {
      // Ignore storage errors
    }
  }

  return (
    <button
      type="button"
      onClick={handleSelect}
      className={`rounded-md border px-2 py-1 text-[11px] font-medium inline-flex items-center gap-1 transition-colors cursor-pointer ${
        isDefault
          ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
          : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-100 hover:border-zinc-700"
      }`}
      title="Definir como projeto padrão em todas as abas"
    >
      <Star className={`h-3 w-3 ${isDefault ? "fill-amber-400 text-amber-400" : ""}`} />
      {isDefault ? "Padrão" : "Usar como padrão"}
    </button>
  );
}
