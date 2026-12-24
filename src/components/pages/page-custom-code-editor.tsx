"use client";

import { useRef, useState } from "react";
import { Code2, FileCode2, ShieldCheck, Sparkles, Trash2, Upload } from "lucide-react";
import type { ManagedPageCustomCode } from "@/lib/site-pages";

interface PageCustomCodeEditorProps {
  value: ManagedPageCustomCode;
  onChange: (next: ManagedPageCustomCode) => void;
}

const SAMPLE_HTML = `<section class="hero">
  <span class="badge">MODO CÓDIGO LIVRE · TEMPORÁRIO</span>
  <h1>PÁGINA HTML + CSS + JS PURO</h1>
  <p>Edite livremente e publique em 1 clique sem precisar de deploy.</p>
  <button id="demo-btn" type="button">Testar JavaScript (0)</button>
</section>`;

const SAMPLE_CSS = `.hero {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 40px 24px;
  background: radial-gradient(circle at top, #1f1b0d 0%, #000000 70%);
  color: #ffffff;
}
.badge {
  font-size: 11px;
  letter-spacing: 0.2em;
  color: #f5c518;
  font-weight: 700;
  margin-bottom: 12px;
}
h1 {
  font-size: clamp(2rem, 6vw, 4.5rem);
  margin: 0 0 12px;
  letter-spacing: 0.04em;
}
p {
  max-width: 520px;
  color: #d4d4d8;
  margin: 0 0 24px;
}
button {
  background: #f5c518;
  color: #000000;
  border: 0;
  padding: 12px 24px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.12em;
  cursor: pointer;
}`;

const SAMPLE_JS = `let clicks = 0;
const btn = document.getElementById("demo-btn");
if (btn) {
  btn.addEventListener("click", () => {
    clicks += 1;
    btn.textContent = "JavaScript ativo (" + clicks + ")";
  });
}`;

export function PageCustomCodeEditor({ value, onChange }: PageCustomCodeEditorProps) {
  const [codeTab, setCodeTab] = useState<"html" | "css" | "js">("html");
  const fileRef = useRef<HTMLInputElement | null>(null);

  const patch = (partial: Partial<ManagedPageCustomCode>) => {
    onChange({ ...value, ...partial });
  };

  const handleImportHtmlFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    patch({ enabled: true, html: text.slice(0, 250_000) });
    setCodeTab("html");
    if (fileRef.current) fileRef.current.value = "";
  };

  return (
    <div className="space-y-3.5">
      {/* Master Switch */}
      <div
        className={`border p-3 space-y-2 ${
          value.enabled
            ? "border-amber-400/60 bg-amber-400/10"
            : "border-zinc-800 bg-zinc-950/70"
        }`}
      >
        <label className="flex items-center justify-between gap-3 cursor-pointer">
          <div>
            <div className="text-xs font-semibold text-zinc-100 flex items-center gap-1.5">
              <Code2 className="h-4 w-4 text-amber-400" />
              Ativar modo HTML / CSS / JS puro (temporário)
            </div>
            <p className="text-[11px] text-zinc-400 mt-0.5">
              Quando ativo, esta página renderiza o código abaixo em iframe isolado. Ao desativar,
              seu layout visual (Hero + Blocos) volta intacto.
            </p>
          </div>
          <input
            type="checkbox"
            checked={value.enabled}
            onChange={(e) => patch({ enabled: e.target.checked })}
            className="accent-amber-400 h-4 w-4 shrink-0"
          />
        </label>
      </div>

      {/* Quick actions */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex border border-zinc-800 bg-zinc-950">
          {(["html", "css", "js"] as const).map((tab) => {
            const active = codeTab === tab;
            const len = value[tab]?.length ?? 0;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setCodeTab(tab)}
                className={`px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider cursor-pointer transition-colors ${
                  active
                    ? "bg-amber-400 text-zinc-950"
                    : "text-zinc-400 hover:text-zinc-100"
                }`}
              >
                {tab} {len > 0 ? `(${len})` : ""}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          <input
            ref={fileRef}
            type="file"
            accept=".html,.htm,text/html"
            onChange={handleImportHtmlFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1 border border-zinc-700 bg-zinc-950 px-2 py-1 text-[10px] text-zinc-200 hover:border-amber-400 cursor-pointer"
          >
            <Upload className="h-3 w-3 text-amber-400" />
            Importar .html
          </button>
          <button
            type="button"
            onClick={() =>
              onChange({
                enabled: true,
                html: SAMPLE_HTML,
                css: SAMPLE_CSS,
                js: SAMPLE_JS,
              })
            }
            className="inline-flex items-center gap-1 border border-zinc-700 bg-zinc-950 px-2 py-1 text-[10px] text-zinc-200 hover:border-amber-400 cursor-pointer"
          >
            <Sparkles className="h-3 w-3 text-amber-400" />
            Exemplo
          </button>
          <button
            type="button"
            onClick={() => patch({ html: "", css: "", js: "" })}
            className="inline-flex items-center gap-1 border border-zinc-800 px-2 py-1 text-[10px] text-zinc-400 hover:text-red-300 hover:border-red-500/40 cursor-pointer"
          >
            <Trash2 className="h-3 w-3" />
            Limpar
          </button>
        </div>
      </div>

      {/* Code Textarea */}
      {codeTab === "html" && (
        <div className="space-y-1">
          <label className="text-[10px] uppercase tracking-wider text-zinc-400 flex items-center gap-1">
            <FileCode2 className="h-3 w-3 text-amber-400" />
            HTML (aceita trecho ou documento completo &lt;!DOCTYPE html&gt;)
          </label>
          <textarea
            rows={14}
            spellCheck={false}
            value={value.html}
            onChange={(e) => patch({ html: e.target.value })}
            placeholder="Cole seu HTML aqui (ou importe um arquivo .html completo)..."
            className="w-full border border-zinc-800 bg-zinc-950 p-3 text-xs text-zinc-100 leading-relaxed outline-none focus:border-amber-400"
          />
        </div>
      )}

      {codeTab === "css" && (
        <div className="space-y-1">
          <label className="text-[10px] uppercase tracking-wider text-zinc-400">
            CSS (injetado em &lt;style&gt; dentro do iframe isolado)
          </label>
          <textarea
            rows={14}
            spellCheck={false}
            value={value.css}
            onChange={(e) => patch({ css: e.target.value })}
            placeholder="body { background: #000; color: #fff; }"
            className="w-full border border-zinc-800 bg-zinc-950 p-3 text-xs text-zinc-100 leading-relaxed outline-none focus:border-amber-400"
          />
        </div>
      )}

      {codeTab === "js" && (
        <div className="space-y-1">
          <label className="text-[10px] uppercase tracking-wider text-zinc-400">
            JavaScript (executado no sandbox do iframe, sem acesso à sessão do usuário)
          </label>
          <textarea
            rows={14}
            spellCheck={false}
            value={value.js}
            onChange={(e) => patch({ js: e.target.value })}
            placeholder="console.log('Página temporária ativa');"
            className="w-full border border-zinc-800 bg-zinc-950 p-3 text-xs text-zinc-100 leading-relaxed outline-none focus:border-amber-400"
          />
        </div>
      )}

      <div className="flex items-start gap-2 border border-zinc-800/80 bg-zinc-950/60 p-2.5 text-[11px] text-zinc-400">
        <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
        <span>
          Isolamento ativo: o código roda em <code className="text-zinc-300">iframe sandbox</code>{" "}
          sem <code className="text-zinc-300">allow-same-origin</code>, protegendo cookies e
          sessões de login do projeto.
        </span>
      </div>
    </div>
  );
}
