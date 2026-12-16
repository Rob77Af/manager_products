"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Clapperboard,
  Copy,
  FileText,
  Film,
  Image as ImageIcon,
  LayoutGrid,
  ListOrdered,
  Plus,
  Save,
  Search,
  Sparkles,
  Trash2,
  Wand2,
} from "lucide-react";
import type {
  Project,
  SceneLayoutTemplate,
  ScriptSceneItem,
  SocialPost,
} from "@/db/schema";
import { buildEnglishVisualPrompt } from "@/lib/media/image-utils";
import {
  deleteScriptAction,
  duplicateScriptAction,
  saveScriptAction,
} from "@/app/actions/scripts";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { EmptyState } from "@/components/ui/empty-state";

interface ScriptsWorkbenchProps {
  project: Project;
  initialScripts: SocialPost[];
  studioEnabled: boolean;
  socialEnabled: boolean;
}

type EditorTab = "roteiro" | "cenas" | "diagramacao";

interface EditableScene {
  localId: string;
  durationSec: number;
  sceneTitle: string;
  location: string;
  characters: string;
  shotType: string;
  layoutTemplate: SceneLayoutTemplate;
  layoutNotes: string;
  narration: string;
  onScreenText: string;
  visualPrompt: string;
  imageDataUrl?: string;
}

const SHOT_TYPE_OPTIONS = [
  "Plano aberto",
  "Plano médio",
  "Close-up",
  "Câmera na mão",
  "Split-screen",
  "Telemetria / GC",
  "Drone / Externa",
];

const LAYOUT_TEMPLATE_OPTIONS: Array<{
  id: SceneLayoutTemplate;
  label: string;
  hint: string;
}> = [
  { id: "full", label: "Quadro Cheio", hint: "Imagem 100% + GC discreto" },
  { id: "lower-third", label: "Tarja Inferior", hint: "Cena limpa + tarja de identificação" },
  { id: "split-left", label: "Dividido Esq.", hint: "Arte à esquerda + dados à direita" },
  { id: "split-right", label: "Dividido Dir.", hint: "Dados à esquerda + arte à direita" },
  { id: "headline-card", label: "Cartela / Manchete", hint: "Fundo escuro com destaque tipográfico" },
];

interface StarterTemplate {
  id: string;
  label: string;
  subtitle: string;
  platform: "youtube" | "tiktok" | "instagram" | "x";
  format: "short" | "video" | "reel" | "carousel" | "thread" | "post";
  title: string;
  synopsis: string;
  tags: string;
  scriptMd: string;
  scenes: Omit<EditableScene, "localId">[];
}

const STARTER_TEMPLATES: StarterTemplate[] = [
  {
    id: "webserie-4-atos",
    label: "Episódio Websérie (4 Atos)",
    subtitle: "TS1 · VoltGrid · TS1 Broadcast · FIA",
    platform: "youtube",
    format: "video",
    title: "EP01 — O Dossiê das Alianças",
    synopsis:
      "Enquanto as Alianças dos Motores fecham as portas para testes sigilosos, a dupla da TS1 Broadcast intercepta uma entrega suspeita e cruza com um veterano da VoltGrid sob o olhar atento dos fiscais da FIA.",
    tags: "#webserie #TS1 #VoltGrid #TS1Broadcast #FIA",
    scriptMd: [
      "CENA: Ato 1 — O Mistério no Paddock",
      "LOCAÇÃO: EXT. PADDOCK NOTURNO / ÁREA DE CARGA — CHUVA FINA",
      "NARRAÇÃO: Todo mundo assiste aos carros na pista. Quase ninguém enxerga o mercado que existe atrás das garagens.",
      "",
      "CENA: Ato 2 — Furo da TS1 Broadcast",
      "LOCAÇÃO: EXT. CORREDOR DE HOSPITALITY — MADRUGADA",
      "NARRAÇÃO: Os dois repórteres da TS1 Broadcast registram a movimentação de contêineres de uma das Alianças dos Motores fora do horário oficial.",
      "",
      "CENA: Ato 3 — Sombra da VoltGrid & Cerco da FIA",
      "LOCAÇÃO: INT. SALA DE TELEMETRIA / CORREDOR DE INSPEÇÃO",
      "NARRAÇÃO: Um informante antigo da VoltGrid tenta desviar a pista enquanto fiscais da FIA fecham o acesso e exigem credenciais.",
      "",
      "CENA: Ato 4 — Decisão dos Estrategistas",
      "LOCAÇÃO: INT. PITWALL TS1 — MONITORES DE TELEMETRIA",
      "NARRAÇÃO: O dossiê chega à mesa da TS1. Agora a escolha final é dos estrategistas antes das luzes apagarem.",
    ].join("\n"),
    scenes: [
      {
        durationSec: 15,
        sceneTitle: "Ato 1 · O Paddock Invisível",
        location: "EXT. PADDOCK NOTURNO — ÁREA DE CARGA",
        characters: "Narrador TS1, Agente de Campo",
        shotType: "Plano aberto",
        layoutTemplate: "headline-card",
        layoutNotes: "Entrada com trilha tensa e som de chuva no asfalto.",
        narration:
          "Todo mundo assiste aos carros na pista. Quase ninguém enxerga a guerra silenciosa atrás das garagens.",
        onScreenText: "EP01 · O MERCADO INVISÍVEL",
        visualPrompt:
          "Nighttime Formula 1 paddock under rain, dark moody lighting, silhouettes near cargo crates, Pitwall Broadcast Noir aesthetic",
      },
      {
        durationSec: 18,
        sceneTitle: "Ato 2 · A Dupla da TS1 Broadcast",
        location: "EXT. HOSPITALITY DAS ALIANÇAS — MADRUGADA",
        characters: "Repórter 1, Repórter 2 (TS1 Broadcast)",
        shotType: "Câmera na mão",
        layoutTemplate: "lower-third",
        layoutNotes: "Corte rápido entre microfone discreto e zoom nos contêineres.",
        narration:
          "Os dois repórteres da TS1 Broadcast flagram caminhões descarregando mapas de motor fora da janela oficial.",
        onScreenText: "TS1 BROADCAST · FURO DE BASTIDORES",
        visualPrompt:
          "Two investigative motorsport journalists whispering near illuminated garage doors at night, handheld documentary frame, noir contrast",
      },
      {
        durationSec: 18,
        sceneTitle: "Ato 3 · VoltGrid & Perseguição da FIA",
        location: "INT. CORREDOR PARQUE FECHADO",
        characters: "Agente VoltGrid, Comissários FIA, TS1 Broadcast",
        shotType: "Split-screen",
        layoutTemplate: "split-left",
        layoutNotes: "Lado esquerdo: agente da VoltGrid. Lado direito: fiscal da FIA fechando portão.",
        narration:
          "A VoltGrid já tinha olhos dentro da aliança — mas os fiscais da FIA cercam o corredor e ameaçam cassar credenciais.",
        onScreenText: "VOLTGRID vs TS1 · ALERTA FIA",
        visualPrompt:
          "Split screen motorsport thriller, veteran rival operative in dark coat on left, FIA scrutineer checking paddock passes on right, dramatic lighting",
      },
      {
        durationSec: 14,
        sceneTitle: "Ato 4 · Mesa Tática dos Estrategistas",
        location: "INT. SALA FECHADA TS1 — PITWALL",
        characters: "Diretor TS1, Estrategistas",
        shotType: "Telemetria / GC",
        layoutTemplate: "split-right",
        layoutNotes: "Encerramento em suspense chamando para a rodada do GP.",
        narration:
          "O furo chegou à TS1. Agora, os melhores estrategistas do mundo decidem onde colocar as fichas antes da largada.",
        onScreenText: "QUEM LÊ A PISTA ANTES DA LARGADA?",
        visualPrompt:
          "Dark pitwall war room with telemetry monitors glowing warm gold on black background, confidential dossier on desk, broadcast noir",
      },
    ],
  },
  {
    id: "short-9-16",
    label: "Short / Reel 9:16 (60s)",
    subtitle: "Gancho + 3 cenas rápidas + CTA",
    platform: "tiktok",
    format: "short",
    title: "Pílula 9:16 — Bastidor do Paddock",
    synopsis: "Roteiro vertical ágil de 60 segundos para TikTok, Reels e YouTube Shorts.",
    tags: "#F1 #Shorts #TS1 #PitwallNoir",
    scriptMd: [
      "CENA: Gancho (0-5s)",
      "NARRAÇÃO: Esse detalhe escondido no assoalho mudou a leitura de corrida antes mesmo do treino livre.",
      "",
      "CENA: Investigação (5-40s)",
      "NARRAÇÃO: Enquanto a VoltGrid apostava no histórico antigo, a TS1 Broadcast cruzou a informação direto da garagem.",
      "",
      "CENA: Fechamento & CTA (40-60s)",
      "NARRAÇÃO: E você: acompanha a telemetria ou confia no palpite? Comente sua leitura para o GP.",
    ].join("\n"),
    scenes: [
      {
        durationSec: 5,
        sceneTitle: "Gancho",
        location: "PITLANE — CLOSE NO ASSOALHO",
        characters: "Repórter TS1 Broadcast",
        shotType: "Close-up",
        layoutTemplate: "headline-card",
        layoutNotes: "Texto grande nos 3 primeiros segundos.",
        narration:
          "Esse detalhe escondido no assoalho mudou a leitura da corrida antes do treino livre.",
        onScreenText: "O SEGREDO FORA DA TELEMETRIA",
        visualPrompt:
          "Vertical 9:16 close up of Formula 1 car floor edge in dark garage with subtle gold rim light",
      },
      {
        durationSec: 35,
        sceneTitle: "Desenvolvimento",
        location: "GARAGEM / PADDOCK",
        characters: "TS1 Broadcast, Agente VoltGrid",
        shotType: "Plano médio",
        layoutTemplate: "lower-third",
        layoutNotes: "Ritmo acelerado com cortes a cada 5s.",
        narration:
          "Enquanto a VoltGrid confiava nos contatos antigos, a TS1 Broadcast cruzou dados reais de pista e clima.",
        onScreenText: "TS1 vs VOLTGRID",
        visualPrompt:
          "Vertical 9:16 moody motorsport pitwall screens and mechanics moving in shadows, high contrast noir",
      },
      {
        durationSec: 20,
        sceneTitle: "Fechamento / CTA",
        location: "PITWALL TS1",
        characters: "Narrador TS1",
        shotType: "Telemetria / GC",
        layoutTemplate: "full",
        layoutNotes: "Card final com chamada para comentários.",
        narration:
          "Agora a decisão está na mesa dos estrategistas. Qual é a sua leitura para o domingo?",
        onScreenText: "DEIXE SUA LEITURA NOS COMENTÁRIOS",
        visualPrompt:
          "Vertical 9:16 black and gold F1 timing tower graphic aesthetic, dark pitwall ambiance",
      },
    ],
  },
  {
    id: "boletim-broadcast",
    label: "Boletim TS1 Broadcast",
    subtitle: "Nota investigativa da dupla de repórteres",
    platform: "instagram",
    format: "reel",
    title: "Boletim TS1 Broadcast — Alerta no Grid",
    synopsis: "Boletim rápido com os dois repórteres entrando ao vivo de fora da área restrita.",
    tags: "#TS1Broadcast #Paddock #F1",
    scriptMd:
      "CENA: Entrada ao vivo\nNARRAÇÃO: Estamos do lado de fora do cordão da FIA. O que acabou de acontecer nos boxes explica a queda de ritmo.\n\nCENA: Evidência\nNARRAÇÃO: Confira os três sinais observados antes do Parque Fechado.",
    scenes: [
      {
        durationSec: 15,
        sceneTitle: "Entrada ao Vivo",
        location: "EXT. PORTÃO DE ACESSO FIA",
        characters: "Repórter 1 e Repórter 2",
        shotType: "Câmera na mão",
        layoutTemplate: "lower-third",
        layoutNotes: "Identificação de local no canto inferior.",
        narration:
          "Estamos do lado de fora do cordão da FIA. O que acabou de acontecer nos boxes explica a queda de ritmo.",
        onScreenText: "AO VIVO · TS1 BROADCAST",
        visualPrompt:
          "Two reporters outside motorsport circuit fence at dusk, documentary camera look, dark moody tones",
      },
      {
        durationSec: 20,
        sceneTitle: "Evidência Técnica",
        location: "ZONA MISTA / BOXES",
        characters: "Repórter 2",
        shotType: "Split-screen",
        layoutTemplate: "split-left",
        layoutNotes: "Foto de detalhe técnico à esquerda e 3 bullets à direita.",
        narration:
          "Três sinais antes do Parque Fechado: troca de acerto traseiro, alerta térmico e visita discreta de comissários.",
        onScreenText: "3 SINAIS ANTES DO PARQUE FECHADO",
        visualPrompt:
          "Formula 1 rear wing mechanics under night garage lights, dramatic shadows, editorial photography",
      },
    ],
  },
  {
    id: "blank",
    label: "Roteiro em Branco",
    subtitle: "Começar do zero com 1 cena",
    platform: "youtube",
    format: "video",
    title: "",
    synopsis: "",
    tags: "#roteiro #TS1",
    scriptMd: "",
    scenes: [
      {
        durationSec: 10,
        sceneTitle: "Cena 1",
        location: "",
        characters: "",
        shotType: "Plano aberto",
        layoutTemplate: "full",
        layoutNotes: "",
        narration: "",
        onScreenText: "",
        visualPrompt: "",
      },
    ],
  },
];

function makeLocalId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function formatTimecode(totalSec: number): string {
  const safe = Math.max(0, Math.round(totalSec));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function toEditableScenes(raw: ScriptSceneItem[] | undefined): EditableScene[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return [
      {
        localId: makeLocalId(),
        durationSec: 10,
        sceneTitle: "Cena 1",
        location: "",
        characters: "",
        shotType: "Plano aberto",
        layoutTemplate: "full",
        layoutNotes: "",
        narration: "",
        onScreenText: "",
        visualPrompt: "",
      },
    ];
  }
  return raw.map((s, idx) => ({
    localId: makeLocalId(),
    durationSec: Math.max(2, Math.round((s.endSec ?? 10) - (s.startSec ?? 0)) || 10),
    sceneTitle: s.sceneTitle || `Cena ${idx + 1}`,
    location: s.location || "",
    characters: s.characters || "",
    shotType: s.shotType || "Plano aberto",
    layoutTemplate: s.layoutTemplate || "full",
    layoutNotes: s.layoutNotes || "",
    narration: s.narration || "",
    onScreenText: s.onScreenText || "",
    visualPrompt: s.visualPrompt || "",
    imageDataUrl: s.imageDataUrl,
  }));
}

function parseScriptTextToScenes(scriptText: string): EditableScene[] {
  const clean = scriptText.replace(/\r\n/g, "\n").trim();
  if (!clean) return [];

  // Divide por marcadores CENA: / ## / # ou blocos separados por linhas duplas
  const hasExplicitSceneMarkers = /^(?:CENA\s*\d*\s*:|#{1,3}\s+)/im.test(clean);
  const blocks = hasExplicitSceneMarkers
    ? clean
        .split(/\n(?=CENA\s*\d*\s*:|#{1,3}\s+)/i)
        .map((b) => b.trim())
        .filter(Boolean)
    : clean
        .split(/\n{2,}/)
        .map((b) => b.trim())
        .filter(Boolean);

  return blocks.map((block, idx) => {
    const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
    let sceneTitle = `Cena ${idx + 1}`;
    let location = "";
    let characters = "";
    let onScreenText = "";
    const narrationLines: string[] = [];

    for (const line of lines) {
      if (/^(?:CENA\s*\d*\s*:|#{1,3}\s+)/i.test(line)) {
        sceneTitle = line.replace(/^(?:CENA\s*\d*\s*:|#{1,3}\s+)/i, "").trim() || sceneTitle;
      } else if (/^(?:LOCA[ÇC][ÃA]O|CEN[ÁA]RIO)\s*:/i.test(line)) {
        location = line.replace(/^(?:LOCA[ÇC][ÃA]O|CEN[ÁA]RIO)\s*:/i, "").trim();
      } else if (/^(?:PERSONAGENS?|ELENCO)\s*:/i.test(line)) {
        characters = line.replace(/^(?:PERSONAGENS?|ELENCO)\s*:/i, "").trim();
      } else if (/^(?:GC|TEXTO NA TELA|TELA)\s*:/i.test(line)) {
        onScreenText = line.replace(/^(?:GC|TEXTO NA TELA|TELA)\s*:/i, "").trim();
      } else if (/^(?:NARRA[ÇC][ÃA]O|FALA|VOZ)\s*:/i.test(line)) {
        narrationLines.push(line.replace(/^(?:NARRA[ÇC][ÃA]O|FALA|VOZ)\s*:/i, "").trim());
      } else {
        narrationLines.push(line);
      }
    }

    const narration = narrationLines.join(" ").trim();
    const wordCount = narration.split(/\s+/).filter(Boolean).length;
    const durationSec = Math.max(6, Math.min(45, Math.round(wordCount / 2.2) || 10));

    return {
      localId: makeLocalId(),
      durationSec,
      sceneTitle,
      location,
      characters,
      shotType: idx === 0 ? "Plano aberto" : "Plano médio",
      layoutTemplate: idx === 0 ? "headline-card" : "lower-third",
      layoutNotes: "",
      narration,
      onScreenText: onScreenText || sceneTitle.toUpperCase().slice(0, 60),
      visualPrompt: buildEnglishVisualPrompt({
        visualPrompt: `${sceneTitle} ${location} ${narration.slice(0, 100)}`,
        aspectRatio: "9:16",
      }),
    };
  });
}

function buildMarkdownFromScenes(
  title: string,
  synopsis: string,
  scenes: EditableScene[]
): string {
  const parts: string[] = [];
  if (title.trim()) parts.push(`# ${title.trim()}`);
  if (synopsis.trim()) parts.push(`> ${synopsis.trim()}`);

  let cursor = 0;
  scenes.forEach((scene, idx) => {
    const start = formatTimecode(cursor);
    cursor += Math.max(2, scene.durationSec);
    const end = formatTimecode(cursor);
    parts.push("");
    parts.push(`CENA: ${scene.sceneTitle || `Cena ${idx + 1}`} (${start} - ${end})`);
    if (scene.location.trim()) parts.push(`LOCAÇÃO: ${scene.location.trim()}`);
    if (scene.characters.trim()) parts.push(`PERSONAGENS: ${scene.characters.trim()}`);
    if (scene.onScreenText.trim()) parts.push(`GC: ${scene.onScreenText.trim()}`);
    if (scene.narration.trim()) parts.push(`NARRAÇÃO: ${scene.narration.trim()}`);
    if (scene.layoutNotes.trim()) parts.push(`NOTAS: ${scene.layoutNotes.trim()}`);
  });

  return parts.join("\n");
}

function resolveAspectClass(format: string, platform: string): {
  ratioLabel: string;
  boxClass: string;
} {
  if (format === "short" || format === "reel" || platform === "tiktok") {
    return { ratioLabel: "9:16 Vertical", boxClass: "aspect-[9/16] max-h-[340px] mx-auto" };
  }
  if (format === "carousel") {
    return { ratioLabel: "4:5 Retrato", boxClass: "aspect-[4/5] max-h-[320px] mx-auto" };
  }
  return { ratioLabel: "16:9 Widescreen", boxClass: "aspect-video w-full" };
}

function LayoutSchematicFrame({
  scene,
  index,
  aspectClass,
}: {
  scene: EditableScene;
  index: number;
  aspectClass: string;
}) {
  const tpl = scene.layoutTemplate;

  return (
    <div
      className={`relative border border-zinc-700 bg-zinc-950 overflow-hidden select-none ${aspectClass}`}
    >
      {scene.imageDataUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={scene.imageDataUrl}
          alt={scene.sceneTitle || `Cena ${index + 1}`}
          className="w-full h-full object-cover opacity-85"
        />
      ) : (
        <div className="w-full h-full flex">
          {tpl === "split-left" && (
            <>
              <div className="w-1/2 h-full bg-indigo-950/50 border-r border-amber-400/40 flex items-center justify-center p-2 text-center">
                <span className="text-[10px] uppercase tracking-wider text-indigo-300">
                  Cena / Arte
                </span>
              </div>
              <div className="w-1/2 h-full bg-zinc-900 p-2 flex flex-col justify-center gap-1">
                <span className="h-1.5 w-3/4 bg-amber-400/70" />
                <span className="h-1 w-full bg-zinc-700" />
                <span className="h-1 w-4/5 bg-zinc-700" />
              </div>
            </>
          )}
          {tpl === "split-right" && (
            <>
              <div className="w-1/2 h-full bg-zinc-900 p-2 flex flex-col justify-center gap-1">
                <span className="h-1.5 w-3/4 bg-amber-400/70" />
                <span className="h-1 w-full bg-zinc-700" />
                <span className="h-1 w-4/5 bg-zinc-700" />
              </div>
              <div className="w-1/2 h-full bg-indigo-950/50 border-l border-amber-400/40 flex items-center justify-center p-2 text-center">
                <span className="text-[10px] uppercase tracking-wider text-indigo-300">
                  Cena / Arte
                </span>
              </div>
            </>
          )}
          {tpl === "headline-card" && (
            <div className="w-full h-full bg-gradient-to-b from-zinc-900 via-black to-zinc-950 flex flex-col items-center justify-center p-3 text-center gap-1.5">
              <span className="text-[9px] uppercase tracking-widest text-amber-400 font-bold">
                {scene.shotType || "CARTELA"}
              </span>
              <span className="text-xs font-bold text-zinc-100 line-clamp-2">
                {scene.onScreenText || scene.sceneTitle}
              </span>
            </div>
          )}
          {(tpl === "full" || tpl === "lower-third") && (
            <div className="w-full h-full bg-gradient-to-br from-zinc-900 via-zinc-950 to-indigo-950/30 flex items-center justify-center p-3 text-center">
              <span className="text-[10px] uppercase tracking-wider text-zinc-500">
                {scene.shotType || "Quadro"} · {scene.location || "Sem locação"}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Badge superior esquerdo: número da cena */}
      <div className="absolute top-1.5 left-1.5 bg-black/80 border border-zinc-700 px-1.5 py-0.5 text-[10px] font-bold text-zinc-200">
        C{String(index + 1).padStart(2, "0")}
      </div>

      {/* Sobreposição GC / Lower-third */}
      {scene.onScreenText && tpl !== "headline-card" && (
        <div
          className={`absolute left-2 right-2 ${
            tpl === "lower-third"
              ? "bottom-2 border-l-2 border-amber-400 bg-black/85 px-2 py-1"
              : "bottom-2 bg-black/75 px-2 py-1 text-center"
          }`}
        >
          <p className="text-[10px] font-bold uppercase tracking-wide text-amber-300 truncate">
            {scene.onScreenText}
          </p>
        </div>
      )}
    </div>
  );
}

export function ScriptsWorkbench({
  project,
  initialScripts,
  studioEnabled,
  socialEnabled,
}: ScriptsWorkbenchProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<EditorTab>("roteiro");
  const [showTemplates, setShowTemplates] = useState(initialScripts.length === 0);

  const firstScript = initialScripts[0] ?? null;
  const [editingId, setEditingId] = useState<string | undefined>(firstScript?.id);
  const [title, setTitle] = useState(firstScript?.title ?? "EP01 — Novo Roteiro");
  const [synopsis, setSynopsis] = useState(firstScript?.caption ?? "");
  const [platform, setPlatform] = useState<"youtube" | "tiktok" | "instagram" | "x">(
    firstScript?.platform ?? "youtube"
  );
  const [format, setFormat] = useState<
    "short" | "video" | "reel" | "carousel" | "thread" | "post"
  >(firstScript?.format ?? "video");
  const [status, setStatus] = useState<
    "idea" | "draft" | "scheduled" | "published" | "archived"
  >(firstScript?.status ?? "draft");
  const [tags, setTags] = useState(
    firstScript?.hashtags?.join(" ") || "#webserie #TS1"
  );
  const [scriptMd, setScriptMd] = useState(firstScript?.scriptMd ?? "");
  const [scenes, setScenes] = useState<EditableScene[]>(() =>
    toEditableScenes(firstScript?.scenesJson)
  );

  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const filteredScripts = useMemo(() => {
    return initialScripts.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          item.title.toLowerCase().includes(q) ||
          item.caption.toLowerCase().includes(q) ||
          item.hashtags.some((h) => h.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [initialScripts, statusFilter, searchQuery]);

  const sceneTimings = useMemo(() => {
    let cursor = 0;
    return scenes.map((scene) => {
      const start = cursor;
      const dur = Math.max(2, Math.round(scene.durationSec || 10));
      const end = start + dur;
      cursor = end;
      return { start, end, dur };
    });
  }, [scenes]);

  const totalDurationSec =
    sceneTimings.length > 0 ? sceneTimings[sceneTimings.length - 1].end : 0;

  const aspectInfo = resolveAspectClass(format, platform);

  function loadScript(item: SocialPost) {
    setEditingId(item.id);
    setTitle(item.title);
    setSynopsis(item.caption);
    setPlatform(item.platform);
    setFormat(item.format);
    setStatus(item.status);
    setTags(item.hashtags.join(" ") || "#roteiro #TS1");
    setScriptMd(item.scriptMd);
    setScenes(toEditableScenes(item.scenesJson));
    setShowTemplates(false);
    setError(null);
    setNotice(null);
  }

  function applyTemplate(tpl: StarterTemplate) {
    setEditingId(undefined);
    setTitle(tpl.title);
    setSynopsis(tpl.synopsis);
    setPlatform(tpl.platform);
    setFormat(tpl.format);
    setStatus("draft");
    setTags(tpl.tags);
    setScriptMd(tpl.scriptMd);
    setScenes(
      tpl.scenes.map((s) => ({
        ...s,
        localId: makeLocalId(),
      }))
    );
    setShowTemplates(false);
    setActiveTab("roteiro");
    setError(null);
    setNotice(`Modelo "${tpl.label}" carregado. Edite e clique em Salvar Roteiro.`);
  }

  function handleConvertTextToScenes() {
    const parsed = parseScriptTextToScenes(scriptMd);
    if (parsed.length === 0) {
      setError("Escreva algum texto ou blocos CENA: no roteiro antes de converter.");
      return;
    }
    setError(null);
    setScenes(parsed);
    setActiveTab("cenas");
    setNotice(`${parsed.length} cenas extraídas do texto do roteiro.`);
  }

  function handleSyncScenesToText() {
    const md = buildMarkdownFromScenes(title, synopsis, scenes);
    setScriptMd(md);
    setActiveTab("roteiro");
    setNotice("Texto do roteiro atualizado a partir da escaleta de cenas.");
  }

  function updateScene(index: number, patch: Partial<EditableScene>) {
    setScenes((prev) =>
      prev.map((scene, idx) => (idx === index ? { ...scene, ...patch } : scene))
    );
  }

  function addScene() {
    setScenes((prev) => [
      ...prev,
      {
        localId: makeLocalId(),
        durationSec: 12,
        sceneTitle: `Cena ${prev.length + 1}`,
        location: "",
        characters: "",
        shotType: "Plano médio",
        layoutTemplate: "lower-third",
        layoutNotes: "",
        narration: "",
        onScreenText: "",
        visualPrompt: "",
      },
    ]);
  }

  function duplicateScene(index: number) {
    setScenes((prev) => {
      const target = prev[index];
      if (!target) return prev;
      const copy: EditableScene = {
        ...target,
        localId: makeLocalId(),
        sceneTitle: `${target.sceneTitle} (Cópia)`,
        imageDataUrl: undefined,
      };
      return [...prev.slice(0, index + 1), copy, ...prev.slice(index + 1)];
    });
  }

  function moveScene(index: number, direction: -1 | 1) {
    setScenes((prev) => {
      const targetIdx = index + direction;
      if (targetIdx < 0 || targetIdx >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(targetIdx, 0, moved);
      return next;
    });
  }

  function removeScene(index: number) {
    setScenes((prev) => (prev.length <= 1 ? prev : prev.filter((_, i) => i !== index)));
  }

  function handleSave() {
    setError(null);
    setNotice(null);
    startTransition(async () => {
      const res = await saveScriptAction({
        id: editingId,
        projectId: project.id,
        title,
        synopsis,
        platform,
        format,
        status,
        tags,
        scriptMd,
        scenes: scenes.map((s) => ({
          durationSec: s.durationSec,
          sceneTitle: s.sceneTitle,
          location: s.location,
          characters: s.characters,
          shotType: s.shotType,
          layoutTemplate: s.layoutTemplate,
          layoutNotes: s.layoutNotes,
          narration: s.narration,
          onScreenText: s.onScreenText,
          visualPrompt: s.visualPrompt,
          imageDataUrl: s.imageDataUrl,
        })),
      });

      if (!res.ok) {
        setError(res.error);
        return;
      }

      if (res.id) setEditingId(res.id);
      setNotice("Roteiro e escaleta salvos com sucesso.");
      router.refresh();
    });
  }

  function handleDuplicateScript() {
    if (!editingId) return;
    setError(null);
    startTransition(async () => {
      const res = await duplicateScriptAction(editingId);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setNotice("Cópia do roteiro criada na lista.");
      router.refresh();
    });
  }

  function handleDeleteScript(scriptId: string) {
    if (!confirm("Remover este roteiro e suas cenas?")) return;
    setError(null);
    startTransition(async () => {
      const res = await deleteScriptAction(scriptId);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      if (editingId === scriptId) {
        setEditingId(undefined);
        setShowTemplates(true);
      }
      setNotice("Roteiro removido.");
      router.refresh();
    });
  }

  function handleCopyEscaletaMarkdown() {
    const md = buildMarkdownFromScenes(title, synopsis, scenes);
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(md);
      setNotice("Escaleta copiada em Markdown para a área de transferência.");
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Roteiros & Cenas"
        description="Crie roteiros simples, organize a escaleta cena a cena e monte a diagramação preliminar (storyboard) antes de produzir artes no Estúdio Gráfico."
        projectBadge={{ name: project.name, slug: project.slug, status: project.status }}
        actions={
          <>
            <button
              type="button"
              onClick={() => setShowTemplates((v) => !v)}
              className="inline-flex items-center gap-2 border border-indigo-500/40 bg-indigo-500/15 px-3.5 py-2 text-xs font-semibold text-indigo-200 hover:bg-indigo-500/25 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Novo Roteiro / Modelos
            </button>
            {socialEnabled && (
              <Link
                href="/social"
                className="inline-flex items-center gap-2 border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
              >
                <Film className="h-3.5 w-3.5 text-amber-400" />
                Ir para Social Hub
              </Link>
            )}
          </>
        }
      />

      {error && (
        <p className="text-sm text-red-300 bg-red-500/10 border border-red-500/30 px-4 py-2.5">
          {error}
        </p>
      )}

      {notice && (
        <p className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 px-4 py-2.5 flex items-center gap-2">
          <Check className="h-3.5 w-3.5 shrink-0" />
          <span>{notice}</span>
        </p>
      )}

      {showTemplates && (
        <section className="border border-indigo-500/30 bg-indigo-500/5 p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-400" />
                Escolha um modelo inicial para o roteiro
              </h2>
              <p className="text-xs text-zinc-400">
                Os modelos já vêm com estrutura de cenas e diagramação preliminar pronta para editar.
              </p>
            </div>
            {initialScripts.length > 0 && (
              <button
                type="button"
                onClick={() => setShowTemplates(false)}
                className="text-xs text-zinc-400 hover:text-zinc-200 cursor-pointer"
              >
                Fechar modelos
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {STARTER_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => applyTemplate(tpl)}
                className="border border-zinc-800 bg-zinc-950/90 p-3.5 text-left hover:border-indigo-500/60 hover:bg-zinc-900 transition-colors space-y-1.5 cursor-pointer"
              >
                <p className="text-xs font-semibold text-zinc-100">{tpl.label}</p>
                <p className="text-[11px] text-amber-300">{tpl.subtitle}</p>
                <p className="text-[11px] text-zinc-500">
                  {tpl.scenes.length} cena{tpl.scenes.length > 1 ? "s" : ""} ·{" "}
                  {tpl.format.toUpperCase()}
                </p>
              </button>
            ))}
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Coluna Esquerda: Lista de Roteiros */}
        <aside className="lg:col-span-4 border border-zinc-800 bg-zinc-900/40 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
              Roteiros do Projeto ({initialScripts.length})
            </h2>
          </div>

          <div className="relative">
            <Search className="h-3.5 w-3.5 text-zinc-500 absolute left-2.5 top-2.5" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar episódio ou cena..."
              className="w-full border border-zinc-800 bg-zinc-950 pl-8 pr-3 py-1.5 text-xs text-zinc-100"
            />
          </div>

          <div className="flex flex-wrap gap-1">
            {[
              { id: "all", label: "Todos" },
              { id: "idea", label: "Ideia" },
              { id: "draft", label: "Rascunho" },
              { id: "scheduled", label: "Agendado" },
              { id: "published", label: "Publicado" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-2 py-1 text-[11px] font-medium border cursor-pointer ${
                  statusFilter === tab.id
                    ? "border-indigo-500/60 bg-indigo-500/20 text-indigo-200"
                    : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {filteredScripts.length === 0 ? (
            <EmptyState
              icon={<Clapperboard className="h-5 w-5" />}
              title="Nenhum roteiro encontrado"
              description="Use 'Novo Roteiro / Modelos' acima para criar seu primeiro episódio ou pílula."
            />
          ) : (
            <div className="space-y-2 max-h-[640px] overflow-y-auto pr-1">
              {filteredScripts.map((item) => {
                const isSelected = editingId === item.id;
                const itemScenes = Array.isArray(item.scenesJson) ? item.scenesJson : [];
                const itemDur =
                  itemScenes.length > 0
                    ? itemScenes[itemScenes.length - 1]?.endSec ?? 0
                    : 0;
                return (
                  <div
                    key={item.id}
                    className={`border p-3 transition-colors space-y-1.5 ${
                      isSelected
                        ? "border-indigo-500/60 bg-indigo-500/10"
                        : "border-zinc-800 bg-zinc-950/70 hover:border-zinc-700"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => loadScript(item)}
                      className="w-full text-left space-y-1 cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-zinc-100 line-clamp-1">
                          {item.title}
                        </span>
                        <StatusBadge status={item.status} />
                      </div>
                      {item.caption && (
                        <p className="text-[11px] text-zinc-400 line-clamp-2">{item.caption}</p>
                      )}
                      <div className="flex items-center gap-2 text-[10px] text-zinc-500 uppercase tracking-wider">
                        <span>{item.format}</span>
                        <span>·</span>
                        <span>{itemScenes.length} cenas</span>
                        {itemDur > 0 && (
                          <>
                            <span>·</span>
                            <span>{formatTimecode(itemDur)}</span>
                          </>
                        )}
                      </div>
                    </button>
                    <div className="flex items-center justify-end gap-2 pt-1 border-t border-zinc-800/80">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleDeleteScript(item.id)}
                        className="text-[11px] text-red-400 hover:text-red-300 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                        Excluir
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </aside>

        {/* Coluna Direita: Estúdio de Roteiro */}
        <section className="lg:col-span-8 border border-zinc-800 bg-zinc-900/50 p-5 space-y-5">
          {/* Barra superior de metadados + salvar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-indigo-300">
                {editingId ? "Editando Roteiro" : "Novo Roteiro"}
              </span>
              <span className="text-[11px] bg-zinc-800 px-2 py-0.5 text-zinc-300">
                {scenes.length} cena{scenes.length > 1 ? "s" : ""} · {formatTimecode(totalDurationSec)}
              </span>
              <span className="text-[11px] bg-zinc-800 px-2 py-0.5 text-amber-300">
                {aspectInfo.ratioLabel}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {editingId && (
                <button
                  type="button"
                  disabled={isPending}
                  onClick={handleDuplicateScript}
                  className="inline-flex items-center gap-1.5 border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-200 hover:bg-zinc-800 cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Duplicar
                </button>
              )}
              <button
                type="button"
                disabled={isPending}
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50 cursor-pointer"
              >
                <Save className="h-3.5 w-3.5" />
                {isPending ? "Salvando..." : "Salvar Roteiro"}
              </button>
            </div>
          </div>

          {/* Campos base */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-6">
              <label className="block text-xs text-zinc-400 mb-1">Título do Episódio / Roteiro</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: EP01 — O Dossiê das Alianças"
                className="w-full border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs text-zinc-400 mb-1">Formato</label>
              <select
                value={format}
                onChange={(e) =>
                  setFormat(
                    e.target.value as
                      | "short"
                      | "video"
                      | "reel"
                      | "carousel"
                      | "thread"
                      | "post"
                  )
                }
                className="w-full border border-zinc-700 bg-zinc-950 px-2.5 py-2 text-xs text-zinc-100"
              >
                <option value="video">Vídeo 16:9</option>
                <option value="short">Short 9:16</option>
                <option value="reel">Reel 9:16</option>
                <option value="carousel">Carrossel 4:5</option>
                <option value="thread">Thread</option>
                <option value="post">Post</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs text-zinc-400 mb-1">Canal</label>
              <select
                value={platform}
                onChange={(e) =>
                  setPlatform(e.target.value as "youtube" | "tiktok" | "instagram" | "x")
                }
                className="w-full border border-zinc-700 bg-zinc-950 px-2.5 py-2 text-xs text-zinc-100"
              >
                <option value="youtube">YouTube</option>
                <option value="tiktok">TikTok</option>
                <option value="instagram">Instagram</option>
                <option value="x">X</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs text-zinc-400 mb-1">Status</label>
              <select
                value={status}
                onChange={(e) =>
                  setStatus(
                    e.target.value as
                      | "idea"
                      | "draft"
                      | "scheduled"
                      | "published"
                      | "archived"
                  )
                }
                className="w-full border border-zinc-700 bg-zinc-950 px-2.5 py-2 text-xs text-zinc-100"
              >
                <option value="idea">Ideia</option>
                <option value="draft">Rascunho</option>
                <option value="scheduled">Agendado</option>
                <option value="published">Publicado</option>
                <option value="archived">Arquivado</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Sinopse / Logline</label>
              <input
                value={synopsis}
                onChange={(e) => setSynopsis(e.target.value)}
                placeholder="Resumo do conflito e objetivo do episódio..."
                className="w-full border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-zinc-100"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                Tags / Personagens-chave
              </label>
              <input
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="#webserie #TS1 #VoltGrid #FIA"
                className="w-full border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-zinc-100"
              />
            </div>
          </div>

          {/* Abas do workspace */}
          <div className="flex flex-wrap gap-1 border-b border-zinc-800 pb-2">
            <button
              type="button"
              onClick={() => setActiveTab("roteiro")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                activeTab === "roteiro"
                  ? "bg-indigo-600 text-white"
                  : "bg-zinc-950 text-zinc-400 hover:text-zinc-200 border border-zinc-800"
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              1. Roteirização Simples
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("cenas")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                activeTab === "cenas"
                  ? "bg-indigo-600 text-white"
                  : "bg-zinc-950 text-zinc-400 hover:text-zinc-200 border border-zinc-800"
              }`}
            >
              <ListOrdered className="h-3.5 w-3.5" />
              2. Escaleta / Cenas ({scenes.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("diagramacao")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                activeTab === "diagramacao"
                  ? "bg-indigo-600 text-white"
                  : "bg-zinc-950 text-zinc-400 hover:text-zinc-200 border border-zinc-800"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              3. Diagramação Preliminar
            </button>
          </div>

          {/* ABA 1: Roteirização Simples */}
          {activeTab === "roteiro" && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-zinc-950/70 border border-zinc-800 px-3 py-2">
                <p className="text-[11px] text-zinc-400">
                  Escreva livremente ou use blocos <strong className="text-zinc-200">CENA:</strong>,{" "}
                  <strong className="text-zinc-200">LOCAÇÃO:</strong>,{" "}
                  <strong className="text-zinc-200">PERSONAGENS:</strong> e{" "}
                  <strong className="text-zinc-200">NARRAÇÃO:</strong> para quebrar automaticamente.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleConvertTextToScenes}
                    className="inline-flex items-center gap-1.5 border border-amber-500/40 bg-amber-500/15 px-3 py-1 text-xs font-medium text-amber-200 hover:bg-amber-500/25 cursor-pointer"
                  >
                    <Wand2 className="h-3.5 w-3.5" />
                    Converter texto em cenas
                  </button>
                  <button
                    type="button"
                    onClick={handleSyncScenesToText}
                    className="inline-flex items-center gap-1.5 border border-zinc-700 bg-zinc-900 px-3 py-1 text-xs text-zinc-200 hover:bg-zinc-800 cursor-pointer"
                  >
                    Montar texto das cenas
                  </button>
                </div>
              </div>

              <textarea
                rows={16}
                value={scriptMd}
                onChange={(e) => setScriptMd(e.target.value)}
                placeholder="CENA: Abertura no Paddock&#10;LOCAÇÃO: EXT. PADDOCK — NOITE&#10;NARRAÇÃO: Todo mundo assiste aos carros na pista..."
                className="w-full border border-zinc-700 bg-zinc-950 p-3 text-sm text-zinc-100 leading-relaxed"
              />
            </div>
          )}

          {/* ABA 2: Escaleta / Cenas */}
          {activeTab === "cenas" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-zinc-400">
                  Organize cada cena com locação, personagens, enquadramento, GC e layout preliminar.
                </p>
                <button
                  type="button"
                  onClick={addScene}
                  className="inline-flex items-center gap-1.5 border border-indigo-500/40 bg-indigo-500/15 px-3 py-1.5 text-xs font-semibold text-indigo-200 hover:bg-indigo-500/25 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Adicionar Cena
                </button>
              </div>

              <div className="space-y-3">
                {scenes.map((scene, idx) => {
                  const timing = sceneTimings[idx];
                  return (
                    <div
                      key={scene.localId}
                      className="border border-zinc-800 bg-zinc-950/80 p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/80 pb-2">
                        <div className="flex items-center gap-2">
                          <span className="bg-indigo-500/20 border border-indigo-500/40 px-2 py-0.5 text-[11px] font-bold text-indigo-200">
                            CENA {idx + 1}
                          </span>
                          <span className="text-xs text-zinc-400 tabular-nums">
                            {formatTimecode(timing.start)} – {formatTimecode(timing.end)} (
                            {timing.dur}s)
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {editingId && studioEnabled && (
                            <Link
                              href={`/graphic-studio?focus=social-${editingId}-${idx}`}
                              className="inline-flex items-center gap-1 border border-teal-500/40 bg-teal-500/10 px-2 py-1 text-[11px] text-teal-300 hover:bg-teal-500/20"
                            >
                              <ImageIcon className="h-3 w-3" />
                              Arte no Estúdio
                            </Link>
                          )}
                          <button
                            type="button"
                            onClick={() => moveScene(idx, -1)}
                            disabled={idx === 0}
                            title="Mover para cima"
                            className="border border-zinc-700 p-1 text-zinc-300 hover:bg-zinc-800 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveScene(idx, 1)}
                            disabled={idx === scenes.length - 1}
                            title="Mover para baixo"
                            className="border border-zinc-700 p-1 text-zinc-300 hover:bg-zinc-800 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => duplicateScene(idx)}
                            title="Duplicar cena"
                            className="border border-zinc-700 p-1 text-zinc-300 hover:bg-zinc-800 cursor-pointer"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeScene(idx)}
                            disabled={scenes.length <= 1}
                            title="Remover cena"
                            className="border border-red-500/30 p-1 text-red-400 hover:bg-red-500/20 disabled:opacity-30 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
                        <div className="md:col-span-5">
                          <label className="block text-[11px] text-zinc-400 mb-1">
                            Título da Cena
                          </label>
                          <input
                            value={scene.sceneTitle}
                            onChange={(e) => updateScene(idx, { sceneTitle: e.target.value })}
                            className="w-full border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <label className="block text-[11px] text-zinc-400 mb-1">
                            Duração (s)
                          </label>
                          <input
                            type="number"
                            min={2}
                            max={600}
                            value={scene.durationSec}
                            onChange={(e) =>
                              updateScene(idx, {
                                durationSec: Number(e.target.value) || 10,
                              })
                            }
                            className="w-full border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <label className="block text-[11px] text-zinc-400 mb-1">
                            Enquadramento
                          </label>
                          <select
                            value={scene.shotType}
                            onChange={(e) => updateScene(idx, { shotType: e.target.value })}
                            className="w-full border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100"
                          >
                            {SHOT_TYPE_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="md:col-span-3">
                          <label className="block text-[11px] text-zinc-400 mb-1">
                            Diagramação do Quadro
                          </label>
                          <select
                            value={scene.layoutTemplate}
                            onChange={(e) =>
                              updateScene(idx, {
                                layoutTemplate: e.target.value as SceneLayoutTemplate,
                              })
                            }
                            className="w-full border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100"
                          >
                            {LAYOUT_TEMPLATE_OPTIONS.map((opt) => (
                              <option key={opt.id} value={opt.id}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11px] text-zinc-400 mb-1">
                            Locação / Cenário
                          </label>
                          <input
                            value={scene.location}
                            onChange={(e) => updateScene(idx, { location: e.target.value })}
                            placeholder="Ex: EXT. PADDOCK — MADRUGADA"
                            className="w-full border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-zinc-400 mb-1">
                            Personagens em Cena
                          </label>
                          <input
                            value={scene.characters}
                            onChange={(e) => updateScene(idx, { characters: e.target.value })}
                            placeholder="Ex: Repórter 1, Repórter 2, Fiscal FIA"
                            className="w-full border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11px] text-zinc-400 mb-1">
                            Fala / Narração
                          </label>
                          <textarea
                            rows={2}
                            value={scene.narration}
                            onChange={(e) => updateScene(idx, { narration: e.target.value })}
                            className="w-full border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-zinc-400 mb-1">
                            Direção Visual / Prompt de Arte
                          </label>
                          <textarea
                            rows={2}
                            value={scene.visualPrompt}
                            onChange={(e) => updateScene(idx, { visualPrompt: e.target.value })}
                            className="w-full border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11px] text-zinc-400 mb-1">
                            Texto na Tela (GC / Tarja)
                          </label>
                          <input
                            value={scene.onScreenText}
                            onChange={(e) => updateScene(idx, { onScreenText: e.target.value })}
                            className="w-full border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-zinc-400 mb-1">
                            Notas de Diagramação / Áudio
                          </label>
                          <input
                            value={scene.layoutNotes}
                            onChange={(e) => updateScene(idx, { layoutNotes: e.target.value })}
                            placeholder="Ex: Trilha tensa + corte seco ao entrar o logo"
                            className="w-full border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ABA 3: Diagramação Preliminar (Storyboard) */}
          {activeTab === "diagramacao" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-zinc-950/70 border border-zinc-800 px-3 py-2">
                <div className="text-xs text-zinc-300">
                  Prévia visual da escaleta em <strong>{aspectInfo.ratioLabel}</strong> ·{" "}
                  {scenes.length} quadro{scenes.length > 1 ? "s" : ""} · Duração total{" "}
                  <strong>{formatTimecode(totalDurationSec)}</strong>
                </div>
                <button
                  type="button"
                  onClick={handleCopyEscaletaMarkdown}
                  className="inline-flex items-center gap-1.5 border border-zinc-700 bg-zinc-900 px-3 py-1 text-xs text-zinc-200 hover:bg-zinc-800 cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copiar Escaleta Markdown
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {scenes.map((scene, idx) => {
                  const timing = sceneTimings[idx];
                  return (
                    <div
                      key={scene.localId}
                      className="border border-zinc-800 bg-zinc-950/80 p-3.5 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-zinc-100 truncate">
                          {idx + 1}. {scene.sceneTitle || `Cena ${idx + 1}`}
                        </span>
                        <span className="text-[11px] text-amber-300 tabular-nums shrink-0">
                          {formatTimecode(timing.start)} – {formatTimecode(timing.end)}
                        </span>
                      </div>

                      <LayoutSchematicFrame
                        scene={scene}
                        index={idx}
                        aspectClass={aspectInfo.boxClass}
                      />

                      <div className="space-y-1.5 text-xs">
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-400">
                          {scene.location && (
                            <span className="bg-zinc-900 border border-zinc-800 px-1.5 py-0.5">
                              {scene.location}
                            </span>
                          )}
                          {scene.characters && (
                            <span className="bg-zinc-900 border border-zinc-800 px-1.5 py-0.5 text-indigo-300">
                              {scene.characters}
                            </span>
                          )}
                        </div>
                        {scene.narration && (
                          <p className="text-zinc-200 leading-snug">{scene.narration}</p>
                        )}
                        {scene.layoutNotes && (
                          <p className="text-[11px] text-zinc-400 italic">
                            Nota: {scene.layoutNotes}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-zinc-800/80">
                        <select
                          aria-label={`Layout da cena ${idx + 1}`}
                          value={scene.layoutTemplate}
                          onChange={(e) =>
                            updateScene(idx, {
                              layoutTemplate: e.target.value as SceneLayoutTemplate,
                            })
                          }
                          className="border border-zinc-700 bg-zinc-900 px-2 py-1 text-[11px] text-zinc-200"
                        >
                          {LAYOUT_TEMPLATE_OPTIONS.map((opt) => (
                            <option key={opt.id} value={opt.id}>
                              Layout: {opt.label}
                            </option>
                          ))}
                        </select>

                        {editingId && studioEnabled && (
                          <Link
                            href={`/graphic-studio?focus=social-${editingId}-${idx}`}
                            className="inline-flex items-center gap-1 text-[11px] text-teal-300 hover:underline"
                          >
                            <ImageIcon className="h-3 w-3" />
                            Abrir no Estúdio
                          </Link>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
