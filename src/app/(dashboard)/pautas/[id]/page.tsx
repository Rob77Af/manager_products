import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { getDb, isDatabaseConfigured } from "@/db";
import { musePautas } from "@/db/schema";
import { SafeMarkdownPreview } from "@/components/pautas/safe-markdown-preview";

export const dynamic = "force-dynamic";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const DATETIME_FORMATTER = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export default async function PautaDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  if (!isDatabaseConfigured()) {
    return (
      <div className="text-sm text-amber-300">
        Configure DATABASE_URL para acessar os detalhes da pauta.
      </div>
    );
  }

  const { id } = await params;
  if (!UUID_REGEX.test(id)) {
    notFound();
  }

  const db = getDb();
  const [pauta] = await db
    .select()
    .from(musePautas)
    .where(eq(musePautas.id, id))
    .limit(1);

  if (!pauta) {
    notFound();
  }

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/pautas"
          className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-100"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar para Pautas Muse
        </Link>

        <div className="flex items-center gap-2 text-xs text-zinc-400">
          <span className="border border-indigo-500/40 bg-indigo-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase text-indigo-300">
            Origem: Muse
          </span>
          <span className="border border-zinc-700 bg-zinc-950 px-2 py-0.5 text-[10px] uppercase text-zinc-200">
            Slot: {pauta.slot}
          </span>
          <span className="border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] uppercase text-amber-300">
            Prioridade P{pauta.priority}
          </span>
          <span className="border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-[10px] uppercase text-zinc-300">
            {pauta.status}
          </span>
        </div>
      </div>

      <header className="border border-zinc-800 bg-zinc-900/60 p-5 space-y-2.5">
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-500">
          <span className="font-mono">{pauta.externalId}</span>
          <span>·</span>
          <span>Categoria: {pauta.category}</span>
          <span>·</span>
          <span>Gerado em: {DATETIME_FORMATTER.format(pauta.generatedAt)}</span>
          <span>·</span>
          <span>Recebido em: {DATETIME_FORMATTER.format(pauta.receivedAt)}</span>
        </div>

        <h1 className="text-xl font-bold text-zinc-100">{pauta.title}</h1>

        {pauta.titleSuggestions.length > 1 && (
          <div className="space-y-1 pt-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              Sugestões alternativas de título
            </p>
            <ul className="list-disc pl-5 text-xs text-zinc-300 space-y-0.5">
              {pauta.titleSuggestions.slice(1).map((t, idx) => (
                <li key={idx}>{t}</li>
              ))}
            </ul>
          </div>
        )}

        {pauta.angle && (
          <p className="text-sm text-indigo-200/90 pt-1">
            <strong className="text-zinc-200">Ângulo:</strong> {pauta.angle}
          </p>
        )}
        {pauta.summary && (
          <p className="text-sm text-zinc-300 leading-relaxed">{pauta.summary}</p>
        )}
        {pauta.whyNow && (
          <p className="text-xs text-amber-200/90 bg-amber-500/10 border border-amber-500/20 px-3 py-2">
            <strong>Por que agora:</strong> {pauta.whyNow}
          </p>
        )}
      </header>

      {pauta.facts.length > 0 && (
        <section className="border border-zinc-800 bg-zinc-900/40 p-4 space-y-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Fatos Verificados
          </h2>
          <ul className="list-disc pl-5 space-y-1 text-sm text-zinc-300">
            {pauta.facts.map((fact, idx) => (
              <li key={idx}>{fact}</li>
            ))}
          </ul>
        </section>
      )}

      {pauta.quotes.length > 0 && (
        <section className="border border-zinc-800 bg-zinc-900/40 p-4 space-y-2.5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Citações
          </h2>
          {pauta.quotes.map((q, idx) => (
            <blockquote
              key={idx}
              className="border-l-2 border-indigo-500/50 pl-3 text-sm text-zinc-300 space-y-1"
            >
              <p>&ldquo;{q.text}&rdquo;</p>
              <footer className="text-xs text-zinc-500 flex items-center gap-2">
                {q.author && <span>— {q.author}</span>}
                {q.source_url && (
                  <a
                    href={q.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-indigo-400 hover:underline inline-flex items-center gap-1"
                  >
                    Fonte <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </footer>
            </blockquote>
          ))}
        </section>
      )}

      {pauta.outline.length > 0 && (
        <section className="border border-zinc-800 bg-zinc-900/40 p-4 space-y-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Estrutura (Outline)
          </h2>
          <ol className="list-decimal pl-5 space-y-1 text-sm text-zinc-300">
            {pauta.outline.map((step, idx) => (
              <li key={idx}>{step}</li>
            ))}
          </ol>
        </section>
      )}

      <section className="border border-zinc-800 bg-zinc-900/40 p-4 space-y-2.5">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
          Rascunho Markdown (sanitizado)
        </h2>
        <SafeMarkdownPreview markdown={pauta.draftMarkdown} />
      </section>

      {pauta.sources.length > 0 && (
        <section className="border border-zinc-800 bg-zinc-900/40 p-4 space-y-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Fontes
          </h2>
          <ul className="space-y-1.5">
            {pauta.sources.map((src, idx) => (
              <li key={idx} className="text-xs text-zinc-300 flex flex-wrap items-center gap-2">
                <a
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-indigo-400 hover:underline inline-flex items-center gap-1 font-medium"
                >
                  {src.title}
                  <ExternalLink className="h-3 w-3" />
                </a>
                {src.publisher && <span className="text-zinc-500">({src.publisher})</span>}
                {src.published_at && (
                  <span className="text-zinc-500 font-mono">{src.published_at}</span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {(pauta.seo?.slug || pauta.seo?.meta_description || (pauta.seo?.keywords?.length ?? 0) > 0) && (
        <section className="border border-zinc-800 bg-zinc-900/40 p-4 space-y-1.5 text-xs text-zinc-300">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            SEO
          </h2>
          {pauta.seo?.slug && (
            <p>
              <strong className="text-zinc-400">Slug sugerido:</strong>{" "}
              <code className="font-mono text-indigo-300">{pauta.seo.slug}</code>
            </p>
          )}
          {pauta.seo?.meta_description && (
            <p>
              <strong className="text-zinc-400">Meta description:</strong>{" "}
              {pauta.seo.meta_description}
            </p>
          )}
          {pauta.seo?.keywords && pauta.seo.keywords.length > 0 && (
            <p>
              <strong className="text-zinc-400">Keywords:</strong>{" "}
              {pauta.seo.keywords.join(", ")}
            </p>
          )}
        </section>
      )}

      {((pauta.images?.search_queries?.length ?? 0) > 0 ||
        (pauta.images?.candidates?.length ?? 0) > 0) && (
        <section className="border border-zinc-800 bg-zinc-900/40 p-4 space-y-2 text-xs text-zinc-300">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Sugestões de Imagens (somente links — sem download automático)
          </h2>
          {pauta.images?.search_queries && pauta.images.search_queries.length > 0 && (
            <p>
              <strong className="text-zinc-400">Buscas:</strong>{" "}
              {pauta.images.search_queries.join(" · ")}
            </p>
          )}
          {pauta.images?.candidates && pauta.images.candidates.length > 0 && (
            <ul className="space-y-1.5">
              {pauta.images.candidates.map((cand, idx) => (
                <li key={idx} className="flex flex-wrap items-center gap-2">
                  {cand.page_url && (
                    <a
                      href={cand.page_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-indigo-400 hover:underline inline-flex items-center gap-1"
                    >
                      Página <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  {cand.image_url && (
                    <a
                      href={cand.image_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-zinc-300 hover:underline inline-flex items-center gap-1"
                    >
                      URL da imagem <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  {cand.credit && <span className="text-zinc-500">Crédito: {cand.credit}</span>}
                  {cand.license_status && (
                    <span className="border border-zinc-700 bg-zinc-950 px-1.5 py-0.5 text-[10px] uppercase text-zinc-300">
                      Licença: {cand.license_status}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {(pauta.social?.post || (pauta.social?.hashtags?.length ?? 0) > 0) && (
        <section className="border border-zinc-800 bg-zinc-900/40 p-4 space-y-1.5 text-xs text-zinc-300">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Social
          </h2>
          {pauta.social?.post && <p>{pauta.social.post}</p>}
          {pauta.social?.hashtags && pauta.social.hashtags.length > 0 && (
            <p className="text-indigo-300">{pauta.social.hashtags.join(" ")}</p>
          )}
        </section>
      )}
    </div>
  );
}
