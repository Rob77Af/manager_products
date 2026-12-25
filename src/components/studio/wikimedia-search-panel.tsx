"use client";

import { useEffect, useState } from "react";
import { Image as ImageIcon, Loader2, Search } from "lucide-react";
import type { OutputAspectRatio } from "@/components/studio/graphic-style-workbench";

interface WikimediaResult {
  title: string;
  thumbUrl: string;
  fullUrl: string;
  width: number;
  height: number;
  license: string;
}

interface WikimediaSearchPanelProps {
  defaultQuery: string;
  suggestions?: string[];
  aspectRatio: OutputAspectRatio;
  onSelectImageDataUrl: (dataUrl: string, label: string) => void;
}

export function WikimediaSearchPanel({
  defaultQuery,
  suggestions = [],
  aspectRatio,
  onSelectImageDataUrl,
}: WikimediaSearchPanelProps) {
  const [query, setQuery] = useState(defaultQuery);
  const [results, setResults] = useState<WikimediaResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingUrl, setLoadingUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setQuery(defaultQuery);
  }, [defaultQuery]);

  async function runSearch(rawQuery: string) {
    const trimmed = rawQuery.trim();
    if (!trimmed) return;
    setLoading(true);
    setError(null);
    setOpen(true);

    try {
      const res = await fetch(
        `/api/media/wikimedia?q=${encodeURIComponent(trimmed)}&aspect=${encodeURIComponent(aspectRatio)}`
      );
      const json = (await res.json()) as { results?: WikimediaResult[]; error?: string };
      if (!res.ok) {
        setError(json.error || "Falha ao buscar fotos.");
        setResults([]);
        return;
      }
      setResults(json.results ?? []);
      if ((json.results ?? []).length === 0) {
        setError("Nenhuma foto encontrada. Tente outro termo sugerido abaixo ou um termo mais curto em inglês.");
      }
    } catch {
      setError("Erro de rede ao consultar Wikimedia Commons.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSearch(e?: React.FormEvent) {
    e?.preventDefault();
    await runSearch(query);
  }

  async function handlePickPhoto(item: WikimediaResult) {
    setLoadingUrl(item.fullUrl);
    setError(null);
    try {
      // Usa thumbUrl (640-1280px) se fullUrl for gigantesca, ou fullUrl via proxy seguro
      const res = await fetch(`/api/media/proxy?url=${encodeURIComponent(item.thumbUrl || item.fullUrl)}`);
      const json = (await res.json()) as { dataUrl?: string; error?: string };
      if (!res.ok || !json.dataUrl) {
        setError(json.error || "Não foi possível carregar a foto selecionada.");
        return;
      }
      onSelectImageDataUrl(json.dataUrl, item.title);
    } catch {
      setError("Erro ao baixar a foto para o Estúdio.");
    } finally {
      setLoadingUrl(null);
    }
  }

  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3 space-y-2.5">
      <form onSubmit={handleSearch} className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-200 shrink-0">
          <ImageIcon className="h-4 w-4 text-indigo-400" />
          <span>Banco Grátis (Wikimedia)</span>
        </div>

        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ex: Formula 1 Ferrari, Silverstone, Aston Martin F1..."
          className="flex-1 min-w-[200px] rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-100 outline-none focus:border-indigo-500"
        />

        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500 disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
        >
          {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
          {loading ? "Buscando..." : "Buscar Fotos Grátis"}
        </button>

        {results.length > 0 && (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="text-[11px] text-zinc-400 hover:text-zinc-200 cursor-pointer"
          >
            {open ? "Ocultar galeria" : `Mostrar (${results.length})`}
          </button>
        )}
      </form>

      {suggestions.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
          <span className="text-zinc-500">Sugestões do contexto:</span>
          {suggestions.map((sug) => (
            <button
              key={sug}
              type="button"
              onClick={() => {
                setQuery(sug);
                void runSearch(sug);
              }}
              className={`border px-2 py-0.5 transition-colors cursor-pointer ${
                query.toLowerCase() === sug.toLowerCase()
                  ? "border-indigo-500/60 bg-indigo-500/20 text-indigo-200"
                  : "border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-indigo-500/50 hover:text-indigo-200"
              }`}
            >
              {sug}
            </button>
          ))}
        </div>
      )}

      {error && <p className="text-xs text-amber-300">{error}</p>}

      {open && results.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2 max-h-56 overflow-y-auto pr-1">
          {results.map((item) => {
            const isPicking = loadingUrl === item.fullUrl;
            return (
              <button
                key={item.fullUrl}
                type="button"
                disabled={Boolean(loadingUrl)}
                onClick={() => void handlePickPhoto(item)}
                className="group relative rounded-lg border border-zinc-800 bg-zinc-950 overflow-hidden text-left hover:border-teal-400 transition cursor-pointer"
                title={`${item.title} (${item.width}x${item.height} · ${item.license}) — Clique para carregar no Estúdio`}
              >
                <div className="aspect-[16/10] w-full bg-black overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.thumbUrl}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                </div>
                <div className="p-1.5">
                  <p className="text-[10px] text-zinc-200 truncate">{item.title}</p>
                  <p className="text-[9px] text-zinc-500">
                    {item.width}×{item.height} · {item.license}
                  </p>
                </div>
                {isPicking && (
                  <div className="absolute inset-0 bg-black/70 flex items-center justify-center">
                    <Loader2 className="h-5 w-5 text-teal-400 animate-spin" />
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
