import { NextRequest, NextResponse } from "next/server";
import { ADAPTERS } from "@/lib/ai/providers.server";
import {
  ARTISTIC_PRESETS,
  sanitizeBlocks,
  sanitizeHeroActions,
  sanitizePageStyle,
  type ManagedHeroAction,
  type ManagedPageBlock,
  type ManagedPageStyle,
} from "@/lib/site-pages";

interface AiDesignPatch {
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  heroActions?: ManagedHeroAction[];
  style?: Partial<ManagedPageStyle>;
  addBlocks?: ManagedPageBlock[];
  summary: string;
  provider: string;
}

function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

function buildDeterministicPatch(prompt: string): AiDesignPatch {
  const lower = prompt.toLowerCase();
  const stylePatch: Partial<ManagedPageStyle> = {};
  const addBlocks: ManagedPageBlock[] = [];
  const heroActions: ManagedHeroAction[] = [];
  const notes: string[] = [];

  if (lower.includes("cinema") || lower.includes("poster") || lower.includes("pôster")) {
    Object.assign(stylePatch, ARTISTIC_PRESETS.find((p) => p.id === "cinema-poster")?.style);
    notes.push("Preset Cinema Pôster");
  } else if (lower.includes("gala") || lower.includes("luxo") || lower.includes("serif")) {
    Object.assign(stylePatch, ARTISTIC_PRESETS.find((p) => p.id === "editorial-luxury")?.style);
    notes.push("Preset Editorial Gala");
  } else if (lower.includes("minimal") || lower.includes("clean")) {
    Object.assign(stylePatch, ARTISTIC_PRESETS.find((p) => p.id === "clean-minimal")?.style);
    notes.push("Preset Minimalista Clean");
  } else if (lower.includes("noir") || lower.includes("pitwall")) {
    Object.assign(stylePatch, ARTISTIC_PRESETS.find((p) => p.id === "pitwall-noir")?.style);
    notes.push("Preset Pitwall Noir");
  }

  if (lower.includes("fade") || lower.includes("suave")) {
    stylePatch.heroAnimation = "fade-in";
    stylePatch.heroEasing = "ease-out";
    notes.push("Animação Fade In");
  } else if (lower.includes("slide") || lower.includes("subir")) {
    stylePatch.heroAnimation = "slide-up";
    stylePatch.heroEasing = "cubic-smooth";
    notes.push("Animação Slide Up");
  } else if (lower.includes("zoom")) {
    stylePatch.heroAnimation = "zoom-in";
    notes.push("Animação Zoom In");
  } else if (lower.includes("blur")) {
    stylePatch.heroAnimation = "blur-in";
    notes.push("Animação Blur In");
  }

  if (lower.includes("ken burns") || lower.includes("movimento no fundo")) {
    stylePatch.backgroundAnimation = "ken-burns";
    notes.push("Fundo Ken Burns");
  }
  if (lower.includes("preto e branco") || lower.includes("grayscale") || lower.includes("p&b")) {
    stylePatch.backgroundFilter = "grayscale";
    notes.push("Fundo Preto & Branco");
  }

  if (lower.includes("sombra") || lower.includes("glow") || lower.includes("brilho")) {
    stylePatch.titleShadow = lower.includes("glow") || lower.includes("brilho") ? "accent-glow" : "layered";
    notes.push("Text-shadow estilizado");
  }

  if (
    lower.includes("link") ||
    lower.includes("botão") ||
    lower.includes("botao") ||
    lower.includes("entrar") ||
    lower.includes("universo")
  ) {
    if (lower.includes("universo") || lower.includes("lore")) {
      heroActions.push({ id: uid("ha"), label: "UNIVERSO TS1", href: "/lore", style: "link" });
    }
    if (lower.includes("entrar") || lower.includes("login")) {
      heroActions.push({ id: uid("ha"), label: "ENTRAR", href: "#login", style: "outline" });
    }
    if (lower.includes("alistar") || lower.includes("cadastro") || lower.includes("invite")) {
      heroActions.push({ id: uid("ha"), label: "ALISTAR-SE", href: "/invite", style: "primary" });
    }
    if (lower.includes("news") || lower.includes("notícia") || lower.includes("noticia")) {
      heroActions.push({ id: uid("ha"), label: "PADDOCK NEWS", href: "/news", style: "link" });
    }
    if (heroActions.length === 0) {
      heroActions.push(
        { id: uid("ha"), label: "UNIVERSO TS1", href: "/lore", style: "link" },
        { id: uid("ha"), label: "ENTRAR", href: "#login", style: "outline" },
        { id: uid("ha"), label: "ALISTAR-SE", href: "/invite", style: "primary" }
      );
    }
    notes.push(`${heroActions.length} links no Hero`);
  }

  if (lower.includes("marquee") || lower.includes("faixa rolante") || lower.includes("letreiro")) {
    addBlocks.push({
      id: uid("blk"),
      type: "marquee",
      data: {
        items: ["THE STRATEGIST ONE", "TEMPORADA 2026", "PITWALL NOIR", "24 GRANDES PRÊMIOS", "ESTRATÉGIA AO VIVO"],
        speed: "normal",
        backgroundColor: "#0A0A0A",
        textColor: "#FFFFFF",
        uppercase: true,
      },
    });
    notes.push("Bloco Marquee adicionado");
  }

  if (lower.includes("bento")) {
    addBlocks.push({
      id: uid("blk"),
      type: "bento",
      data: {
        eyebrow: "DESTAQUES 2027",
        heading: "Experiência em Grade Bento",
        backgroundColor: "#000000",
        cardBgColor: "#0C0C0E",
        items: [
          {
            id: uid("bento"),
            span: "wide",
            imageUrl: "",
            eyebrow: "PRINCIPAL",
            title: "Telemetria e Estratégia em Tempo Real",
            description: "Destaque amplo ocupando duas colunas com narrativa visual de alto impacto.",
            ctaLabel: "EXPLORAR",
            ctaHref: "/lore",
          },
          {
            id: uid("bento"),
            span: "normal",
            imageUrl: "",
            eyebrow: "RANKING",
            title: "Superlicença Global",
            description: "Dispute ponto a ponto cada classificação e corrida.",
            ctaLabel: "VER REGRAS",
            ctaHref: "/rules",
          },
          {
            id: uid("bento"),
            span: "normal",
            imageUrl: "",
            eyebrow: "PADDOCK",
            title: "Notícias e Bastidores",
            description: "Cobertura editorial contínua da temporada.",
            ctaLabel: "LER NEWS",
            ctaHref: "/news",
          },
          {
            id: uid("bento"),
            span: "wide",
            imageUrl: "",
            eyebrow: "COMUNIDADE",
            title: "Monte Sua Equipe no Pitwall",
            description: "Entre gratuitamente e comece sua jornada antes da próxima largada.",
            ctaLabel: "ALISTAR-SE",
            ctaHref: "/invite",
          },
        ],
      },
    });
    notes.push("Bloco Bento Grid adicionado");
  }

  return {
    ...(heroActions.length > 0 ? { heroActions } : {}),
    ...(Object.keys(stylePatch).length > 0 ? { style: stylePatch } : {}),
    ...(addBlocks.length > 0 ? { addBlocks } : {}),
    summary:
      notes.length > 0
        ? `Aplicado: ${notes.join(" · ")}`
        : "Dica: mencione links (ex: Universo TS1, Entrar), estilos (Cinema, Minimalista, Fade In, Ken Burns) ou blocos (Bento, Marquee).",
    provider: "deterministic",
  };
}

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as {
    prompt?: string;
    currentTitle?: string;
    currentPath?: string;
  } | null;

  const prompt = (body?.prompt ?? "").trim();
  if (!prompt || prompt.length < 3) {
    return NextResponse.json({ error: "Descreva o ajuste visual desejado." }, { status: 400 });
  }

  // Try free OpenRouter or NVIDIA model first if configured
  const hasOpenRouter = Boolean(process.env.OPENROUTER_API_KEY?.trim());
  const hasNvidia = Boolean(process.env.NVIDIA_API_KEY?.trim());

  if (hasOpenRouter || hasNvidia) {
    try {
      const adapter = hasOpenRouter ? ADAPTERS.openrouter : ADAPTERS.nvidia;
      const model = hasOpenRouter
        ? "google/gemini-2.0-flash-exp:free"
        : "meta/llama-3.3-70b-instruct";

      const systemPrompt = `You are a 2027 web art director for a visual page builder.
Return ONLY valid JSON (no markdown fences) with optional keys:
- "eyebrow": string
- "title": string
- "subtitle": string
- "heroActions": array of { "id": string, "label": string, "href": string, "style": "primary"|"outline"|"link" } (use href "#login" for Entrar/Login, "/lore" for Universo TS1, "/invite" for Alistar-se, "/news" for News, "/rules" for Regulamento)
- "style": partial object with any of: headingFont ("Play"|"Oswald"|"Anton"|"Bebas Neue"|"Rajdhani"|"Barlow Condensed"|"Space Grotesk"|"Cinzel"|"Playfair Display"|"Montserrat"|"Inter"), bodyFont, titleSize ("sm"|"md"|"lg"|"xl"|"2xl"), titleItalic (boolean), titleUppercase (boolean), titleColor (hex), accentColor (hex), titleShadow ("broadcast"|"soft"|"deep"|"hard-offset"|"accent-glow"|"layered"|"none"), heroAnimation ("none"|"fade-in"|"slide-up"|"slide-down"|"slide-left"|"slide-right"|"zoom-in"|"blur-in"), heroEasing ("ease-out"|"ease-in-out"|"cubic-smooth"|"spring"|"linear"), backgroundFilter ("none"|"grayscale"|"cinematic"|"blur-sm"|"blur-md"|"sepia"|"vivid"|"dark-moody"), backgroundAnimation ("none"|"ken-burns"|"slow-zoom-out"|"pan-horizontal"|"subtle-pulse"|"fade-in")
- "addBlocks": optional array of new blocks to append. Supported types: "marquee" ({ items: string[], speed: "slow"|"normal"|"fast", backgroundColor, textColor, uppercase }), "bento" ({ eyebrow, heading, backgroundColor, cardBgColor, items: [{ id, span: "wide"|"normal", eyebrow, title, description, ctaLabel, ctaHref }] }), "text", "cta", "stats", "banner", "cards", "faq".
- "summary": concise Portuguese description of what you changed.`;

      const raw = await adapter.chat(model, [
        { role: "system", content: systemPrompt },
        {
          role: "user",
          content: `Página atual: ${body?.currentPath || "/"} (título: "${body?.currentTitle || ""}").\nPedido do usuário: ${prompt}`,
        },
      ]);

      const cleaned = raw
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/\s*```$/, "")
        .trim();
      const parsed = JSON.parse(cleaned) as Record<string, unknown>;

      const patch: AiDesignPatch = {
        ...(typeof parsed.eyebrow === "string" ? { eyebrow: parsed.eyebrow } : {}),
        ...(typeof parsed.title === "string" ? { title: parsed.title } : {}),
        ...(typeof parsed.subtitle === "string" ? { subtitle: parsed.subtitle } : {}),
        ...(Array.isArray(parsed.heroActions)
          ? { heroActions: sanitizeHeroActions(parsed.heroActions) }
          : {}),
        ...(parsed.style && typeof parsed.style === "object"
          ? { style: sanitizePageStyle(parsed.style) }
          : {}),
        ...(Array.isArray(parsed.addBlocks)
          ? { addBlocks: sanitizeBlocks(parsed.addBlocks) }
          : {}),
        summary:
          typeof parsed.summary === "string" && parsed.summary.trim()
            ? parsed.summary.trim()
            : "Ajuste artístico aplicado via IA.",
        provider: hasOpenRouter ? "openrouter-free" : "nvidia",
      };

      return NextResponse.json({ ok: true, patch });
    } catch {
      // Silent fallback to deterministic engine below
    }
  }

  return NextResponse.json({ ok: true, patch: buildDeterministicPatch(prompt) });
}
