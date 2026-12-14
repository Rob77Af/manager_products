"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, ExternalLink, Link2, Pencil, Plus, Trash2, X } from "lucide-react";
import { updateProjectQuickLinksAction } from "@/app/actions/admin";
import type { ProjectQuickLink } from "@/lib/project-links";

interface ProjectQuickLinksProps {
  projectId: string;
  projectName: string;
  initialLinks: ProjectQuickLink[];
  compact?: boolean;
}

function normalizeUrlInput(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function ProjectQuickLinks({
  projectId,
  projectName,
  initialLinks,
  compact = false,
}: ProjectQuickLinksProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [editing, setEditing] = useState(false);
  const [links, setLinks] = useState<ProjectQuickLink[]>(initialLinks);
  const [draftLinks, setDraftLinks] = useState<ProjectQuickLink[]>(initialLinks);
  const [newLabel, setNewLabel] = useState("");
  const [newUrl, setNewUrl] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLinks(initialLinks);
    if (!editing) {
      setDraftLinks(initialLinks);
    }
  }, [initialLinks, editing]);

  function openEditor() {
    setDraftLinks(links.map((item) => ({ ...item })));
    setNewLabel("");
    setNewUrl("");
    setError(null);
    setEditing(true);
  }

  function closeEditor() {
    setEditing(false);
    setError(null);
  }

  function handleDraftChange(index: number, field: "label" | "url", value: string) {
    setDraftLinks((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
    );
  }

  function handleRemoveDraft(index: number) {
    setDraftLinks((prev) => prev.filter((_, idx) => idx !== index));
  }

  function handleAddDraft() {
    const label = newLabel.trim();
    const url = normalizeUrlInput(newUrl);
    if (!label || !url) {
      setError("Informe o rótulo e a URL para adicionar um link rápido.");
      return;
    }
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        setError("URL deve usar http:// ou https://");
        return;
      }
    } catch {
      setError("URL inválida.");
      return;
    }

    const id =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `link-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    setDraftLinks((prev) => [...prev, { id, label, url }]);
    setNewLabel("");
    setNewUrl("");
    setError(null);
  }

  function handleSave() {
    setError(null);
    const pendingAddition =
      newLabel.trim() || newUrl.trim()
        ? [
            {
              id:
                typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
                  ? crypto.randomUUID()
                  : `link-${Date.now()}`,
              label: newLabel.trim(),
              url: normalizeUrlInput(newUrl),
            },
          ]
        : [];

    const normalized = [...draftLinks, ...pendingAddition].map((item) => ({
      id: item.id,
      label: item.label.trim(),
      url: normalizeUrlInput(item.url),
    }));

    startTransition(async () => {
      const res = await updateProjectQuickLinksAction(projectId, normalized);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setLinks(res.quickLinks);
      setDraftLinks(res.quickLinks);
      setNewLabel("");
      setNewUrl("");
      setEditing(false);
      router.refresh();
    });
  }

  return (
    <div
      className={
        compact
          ? "border-t border-zinc-800/80 pt-3 space-y-2.5"
          : "border border-zinc-800 bg-zinc-900/50 p-4 space-y-3"
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Link2 className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
          <span
            className={
              compact
                ? "text-[11px] font-medium text-zinc-400"
                : "text-xs font-semibold uppercase tracking-wider text-zinc-300"
            }
          >
            Links Rápidos {compact ? "" : `· ${projectName}`} ({links.length})
          </span>
        </div>

        {!editing ? (
          <button
            type="button"
            onClick={openEditor}
            className="inline-flex items-center gap-1.5 border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-[11px] font-medium text-zinc-300 hover:border-indigo-500/40 hover:text-indigo-200 transition-colors cursor-pointer"
          >
            {links.length === 0 ? (
              <>
                <Plus className="h-3 w-3" />
                Adicionar Link
              </>
            ) : (
              <>
                <Pencil className="h-3 w-3" />
                Editar Links
              </>
            )}
          </button>
        ) : (
          <button
            type="button"
            onClick={closeEditor}
            className="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-zinc-200 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
            Cancelar
          </button>
        )}
      </div>

      {!editing ? (
        links.length === 0 ? (
          <p className="text-xs text-zinc-500">
            Nenhum link rápido configurado ainda. Clique em Adicionar Link para salvar os endereços principais.
          </p>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            {links.map((link) => (
              <a
                key={link.id}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                title={link.url}
                className="inline-flex items-center gap-1.5 border border-zinc-700/80 bg-zinc-950 px-2.5 py-1 text-xs font-medium text-zinc-200 hover:border-indigo-500/60 hover:bg-indigo-500/10 hover:text-indigo-200 transition-colors"
              >
                <span className="truncate max-w-[200px]">{link.label}</span>
                <ExternalLink className="h-3 w-3 text-indigo-400 shrink-0" />
              </a>
            ))}
          </div>
        )
      ) : (
        <div className="space-y-3 border border-zinc-800 bg-zinc-950/70 p-3">
          {error && (
            <p className="text-xs text-red-300 bg-red-500/10 border border-red-500/30 px-3 py-2">
              {error}
            </p>
          )}

          {draftLinks.length > 0 && (
            <div className="space-y-2">
              {draftLinks.map((item, idx) => (
                <div key={item.id} className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={item.label}
                    onChange={(e) => handleDraftChange(idx, "label", e.target.value)}
                    placeholder="Rótulo (ex: Produção, Roadmap, Repo)"
                    className="sm:w-44 border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100"
                  />
                  <input
                    type="url"
                    value={item.url}
                    onChange={(e) => handleDraftChange(idx, "url", e.target.value)}
                    placeholder="https://..."
                    className="flex-1 border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs font-mono text-zinc-100"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveDraft(idx)}
                    title="Remover link"
                    className="border border-red-500/30 bg-red-500/10 px-2.5 py-1.5 text-xs text-red-300 hover:bg-red-500/20 inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span className="sm:hidden">Remover</span>
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2 pt-1 border-t border-zinc-800/80">
            <input
              type="text"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="Novo rótulo (ex: Admin, Staging)"
              className="sm:w-44 border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100"
            />
            <input
              type="text"
              value={newUrl}
              onChange={(e) => setNewUrl(e.target.value)}
              placeholder="https://url-principal.com"
              className="flex-1 border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs font-mono text-zinc-100"
            />
            <button
              type="button"
              onClick={handleAddDraft}
              className="border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-700 inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Incluir
            </button>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              disabled={isPending}
              onClick={handleSave}
              className="bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="h-3.5 w-3.5" />
              {isPending ? "Salvando..." : "Salvar Links"}
            </button>
            <button
              type="button"
              onClick={closeEditor}
              className="border border-zinc-700 px-3 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800 cursor-pointer"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
