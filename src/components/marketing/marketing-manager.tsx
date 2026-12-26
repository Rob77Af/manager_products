"use client";

import { useMemo, useState, useTransition } from "react";
import {
  BarChart3,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Link2,
  Megaphone,
  Plus,
  Radar,
  Save,
  Sparkles,
  Trash2,
  Trophy,
} from "lucide-react";
import {
  deleteAdCreativeAction,
  deleteMarketingCampaignAction,
  deleteUtmLinkAction,
  saveAdCreativeAction,
  saveMarketingCampaignAction,
  saveTrackingPixelsAction,
  saveUtmLinkAction,
} from "@/app/actions/marketing";
import {
  AD_CHANNEL_OPTIONS,
  CAMPAIGN_OBJECTIVE_OPTIONS,
  CAMPAIGN_STATUS_OPTIONS,
  buildUtmUrl,
  computeCampaignKpis,
  type AdChannel,
  type AdCreative,
  type CampaignObjective,
  type CampaignStatus,
  type CreativeFormat,
  type CreativeStatus,
  type CreativeVariant,
  type MarketingCampaign,
  type ProjectMarketingState,
  type ProjectTrackingPixels,
} from "@/lib/marketing";
import type { ProjectGalleryItem } from "@/lib/project-gallery";
import type { ManagedPageConfig } from "@/lib/site-pages";
import { ImageAssetPicker } from "@/components/pages/image-asset-picker";

interface MarketingManagerProps {
  projectId: string;
  projectName: string;
  projectSlug: string;
  projectBaseUrl: string;
  initialState: ProjectMarketingState;
  sitePages: ManagedPageConfig[];
  galleryItems: ProjectGalleryItem[];
}

type MarketingTab = "campaigns" | "utm" | "creatives" | "pixels" | "guide";

export function MarketingManager({
  projectId,
  projectName,
  projectSlug,
  projectBaseUrl,
  initialState,
  sitePages,
  galleryItems,
}: MarketingManagerProps) {
  const [state, setState] = useState<ProjectMarketingState>(initialState);
  const [tab, setTab] = useState<MarketingTab>("campaigns");
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Campaign form state
  const [showCampaignForm, setShowCampaignForm] = useState(false);
  const [editingCampaignId, setEditingCampaignId] = useState<string | undefined>(undefined);
  const [cmpName, setCmpName] = useState("");
  const [cmpChannel, setCmpChannel] = useState<AdChannel>("meta_ads");
  const [cmpObjective, setCmpObjective] = useState<CampaignObjective>("leads");
  const [cmpStatus, setCmpStatus] = useState<CampaignStatus>("active");
  const [cmpBudgetTotal, setCmpBudgetTotal] = useState("500");
  const [cmpBudgetDaily, setCmpBudgetDaily] = useState("30");
  const [cmpSpent, setCmpSpent] = useState("0");
  const [cmpLandingPath, setCmpLandingPath] = useState(sitePages[0]?.path ?? "/");
  const [cmpUtmCampaign, setCmpUtmCampaign] = useState("");
  const [cmpImpressions, setCmpImpressions] = useState("0");
  const [cmpClicks, setCmpClicks] = useState("0");
  const [cmpConversions, setCmpConversions] = useState("0");
  const [cmpRevenue, setCmpRevenue] = useState("0");
  const [cmpNotes, setCmpNotes] = useState("");

  // UTM Builder state
  const [utmLabel, setUtmLabel] = useState("");
  const [utmPath, setUtmPath] = useState(sitePages[0]?.path ?? "/");
  const [utmSource, setUtmSource] = useState("meta");
  const [utmMedium, setUtmMedium] = useState("paid_social");
  const [utmCampaign, setUtmCampaign] = useState("lancamento-2026");
  const [utmContent, setUtmContent] = useState("criativo-a");
  const [utmTerm, setUtmTerm] = useState("");

  // Creative form state
  const [showCreativeForm, setShowCreativeForm] = useState(false);
  const [crName, setCrName] = useState("");
  const [crCampaignId, setCrCampaignId] = useState("");
  const [crFormat, setCrFormat] = useState<CreativeFormat>("feed_4_5");
  const [crVariant, setCrVariant] = useState<CreativeVariant>("A");
  const [crStatus, setCrStatus] = useState<CreativeStatus>("testing");
  const [crImageUrl, setCrImageUrl] = useState("");
  const [crHeadline, setCrHeadline] = useState("");
  const [crPrimaryText, setCrPrimaryText] = useState("");
  const [crCtaText, setCrCtaText] = useState("ALISTAR-SE");
  const [crDestUrl, setCrDestUrl] = useState("");

  // Pixels state
  const [pixels, setPixels] = useState<ProjectTrackingPixels>(initialState.tracking);

  const totals = useMemo(() => {
    const spent = state.campaigns.reduce((s, c) => s + c.spent, 0);
    const impressions = state.campaigns.reduce((s, c) => s + c.impressions, 0);
    const clicks = state.campaigns.reduce((s, c) => s + c.clicks, 0);
    const conversions = state.campaigns.reduce((s, c) => s + c.conversions, 0);
    const ctr = impressions > 0 ? (clicks / impressions) * 100 : 0;
    const cpa = conversions > 0 ? spent / conversions : 0;
    return { spent, impressions, clicks, conversions, ctr, cpa };
  }, [state.campaigns]);

  const previewUtmUrl = useMemo(
    () =>
      buildUtmUrl({
        baseUrl: projectBaseUrl,
        path: utmPath,
        utmSource,
        utmMedium,
        utmCampaign,
        utmContent,
        utmTerm,
      }),
    [projectBaseUrl, utmPath, utmSource, utmMedium, utmCampaign, utmContent, utmTerm]
  );

  function copyText(id: string, text: string) {
    void navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
  }

  function openNewCampaign() {
    setEditingCampaignId(undefined);
    setCmpName("");
    setCmpChannel("meta_ads");
    setCmpObjective("leads");
    setCmpStatus("active");
    setCmpBudgetTotal("500");
    setCmpBudgetDaily("30");
    setCmpSpent("0");
    setCmpLandingPath(sitePages[0]?.path ?? "/");
    setCmpUtmCampaign("");
    setCmpImpressions("0");
    setCmpClicks("0");
    setCmpConversions("0");
    setCmpRevenue("0");
    setCmpNotes("");
    setShowCampaignForm(true);
  }

  function openEditCampaign(c: MarketingCampaign) {
    setEditingCampaignId(c.id);
    setCmpName(c.name);
    setCmpChannel(c.channel);
    setCmpObjective(c.objective);
    setCmpStatus(c.status);
    setCmpBudgetTotal(String(c.budgetTotal));
    setCmpBudgetDaily(String(c.budgetDaily));
    setCmpSpent(String(c.spent));
    setCmpLandingPath(c.landingPath);
    setCmpUtmCampaign(c.utmCampaign);
    setCmpImpressions(String(c.impressions));
    setCmpClicks(String(c.clicks));
    setCmpConversions(String(c.conversions));
    setCmpRevenue(String(c.revenue));
    setCmpNotes(c.notes);
    setShowCampaignForm(true);
  }

  function handleSaveCampaign() {
    setFeedback(null);
    startTransition(async () => {
      const res = await saveMarketingCampaignAction(projectId, {
        id: editingCampaignId,
        name: cmpName || "Campanha",
        channel: cmpChannel,
        objective: cmpObjective,
        status: cmpStatus,
        budgetTotal: Number(cmpBudgetTotal) || 0,
        budgetDaily: Number(cmpBudgetDaily) || 0,
        spent: Number(cmpSpent) || 0,
        startDate: "",
        endDate: "",
        landingPath: cmpLandingPath,
        utmCampaign:
          cmpUtmCampaign.trim() ||
          cmpName
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, ""),
        impressions: Number(cmpImpressions) || 0,
        clicks: Number(cmpClicks) || 0,
        conversions: Number(cmpConversions) || 0,
        revenue: Number(cmpRevenue) || 0,
        notes: cmpNotes,
      });
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        return;
      }
      setState(res.marketing);
      setShowCampaignForm(false);
      setFeedback({ type: "ok", text: "Campanha salva com sucesso." });
    });
  }

  function handleDeleteCampaign(id: string) {
    startTransition(async () => {
      const res = await deleteMarketingCampaignAction(projectId, id);
      if (res.ok) setState(res.marketing);
    });
  }

  function handleSaveUtm() {
    setFeedback(null);
    startTransition(async () => {
      const res = await saveUtmLinkAction(projectId, {
        label: utmLabel.trim() || `${utmSource} · ${utmCampaign}`,
        path: utmPath,
        utmSource,
        utmMedium,
        utmCampaign,
        utmContent,
        utmTerm,
        fullUrl: previewUtmUrl,
      });
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        return;
      }
      setState(res.marketing);
      setUtmLabel("");
      setFeedback({ type: "ok", text: "Link UTM salvo no histórico." });
    });
  }

  function handleSaveCreative() {
    setFeedback(null);
    startTransition(async () => {
      const res = await saveAdCreativeAction(projectId, {
        campaignId: crCampaignId,
        name: crName || `Criativo ${crVariant}`,
        format: crFormat,
        imageUrl: crImageUrl,
        headline: crHeadline,
        primaryText: crPrimaryText,
        ctaText: crCtaText || "SAIBA MAIS",
        destinationUrl: crDestUrl || previewUtmUrl,
        variant: crVariant,
        status: crStatus,
      });
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        return;
      }
      setState(res.marketing);
      setShowCreativeForm(false);
      setCrName("");
      setCrHeadline("");
      setCrPrimaryText("");
      setFeedback({ type: "ok", text: "Criativo salvo na biblioteca A/B." });
    });
  }

  function handleSavePixels() {
    setFeedback(null);
    startTransition(async () => {
      const res = await saveTrackingPixelsAction(projectId, pixels);
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        return;
      }
      setState(res.marketing);
      setPixels(res.marketing.tracking);
      setFeedback({
        type: "ok",
        text: "Pixels salvos e publicados na API site-config do projeto.",
      });
    });
  }

  const tabs: Array<{ id: MarketingTab; label: string; icon: typeof Megaphone; count?: number }> = [
    { id: "campaigns", label: "Campanhas & KPIs", icon: BarChart3, count: state.campaigns.length },
    { id: "utm", label: "Gerador de UTMs", icon: Link2, count: state.utmLinks.length },
    { id: "creatives", label: "Criativos A/B", icon: Sparkles, count: state.creatives.length },
    { id: "pixels", label: "Pixels & Tracking", icon: Radar },
    { id: "guide", label: "Tutorial & Guia", icon: BookOpen },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
        <div>
          <h1 className="text-lg font-semibold text-zinc-100 flex items-center gap-2">
            <Megaphone className="h-5 w-5 text-amber-400" />
            Marketing &amp; Anúncios Pagos — {projectName}
          </h1>
          <p className="text-xs text-zinc-400 mt-1">
            Gerencie campanhas pagas, links UTM ligados às suas Landing Pages (
            <code className="text-amber-300">/p/[slug]</code>), criativos A/B e pixels de rastreamento via{" "}
            <code className="text-zinc-300">/api/v1/projects/{projectSlug}/site-config</code>.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setTab("campaigns");
            openNewCampaign();
          }}
          className="inline-flex items-center gap-1.5 bg-amber-400 px-3.5 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-300 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Nova Campanha
        </button>
      </div>

      {feedback && (
        <div
          className={`border px-3.5 py-2.5 text-xs ${
            feedback.type === "ok"
              ? "border-emerald-500/40 bg-emerald-950/40 text-emerald-200"
              : "border-red-500/40 bg-red-950/40 text-red-200"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {[
          { label: "Investido", value: `R$ ${totals.spent.toFixed(2)}` },
          { label: "Impressões", value: totals.impressions.toLocaleString("pt-BR") },
          { label: "Cliques", value: totals.clicks.toLocaleString("pt-BR") },
          { label: "CTR Médio", value: `${totals.ctr.toFixed(2)}%` },
          { label: "Conversões", value: totals.conversions.toLocaleString("pt-BR") },
          { label: "CPA Médio", value: `R$ ${totals.cpa.toFixed(2)}` },
        ].map((kpi) => (
          <div key={kpi.label} className="border border-zinc-800 bg-zinc-900/50 p-3">
            <div className="text-[10px] uppercase tracking-wider text-zinc-400">{kpi.label}</div>
            <div className="text-base font-bold text-zinc-100 mt-1 tabular-nums">{kpi.value}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-zinc-800 pb-2">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                active
                  ? "border-amber-400 bg-amber-400/15 text-amber-200"
                  : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{t.label}</span>
              {typeof t.count === "number" && t.count > 0 && (
                <span className="text-[10px] bg-zinc-800 px-1.5 text-zinc-200">{t.count}</span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: CAMPAIGNS */}
      {tab === "campaigns" && (
        <div className="space-y-4">
          {showCampaignForm && (
            <div className="border border-amber-400/40 bg-zinc-900/70 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                  {editingCampaignId ? "Editar Campanha" : "Nova Campanha Paga"}
                </h2>
                <button
                  type="button"
                  onClick={() => setShowCampaignForm(false)}
                  className="text-xs text-zinc-400 hover:text-zinc-200 cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <input
                  type="text"
                  value={cmpName}
                  onChange={(e) => setCmpName(e.target.value)}
                  placeholder="Nome da campanha (ex: GP Mônaco Leads)"
                  className="md:col-span-2 border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100"
                />
                <select
                  aria-label="Canal de anúncio"
                  value={cmpChannel}
                  onChange={(e) => setCmpChannel(e.target.value as AdChannel)}
                  className="border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100"
                >
                  {AD_CHANNEL_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Status da campanha"
                  value={cmpStatus}
                  onChange={(e) => setCmpStatus(e.target.value as CampaignStatus)}
                  className="border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100"
                >
                  {CAMPAIGN_STATUS_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                <select
                  aria-label="Objetivo"
                  value={cmpObjective}
                  onChange={(e) => setCmpObjective(e.target.value as CampaignObjective)}
                  className="border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-xs text-zinc-100"
                >
                  {CAMPAIGN_OBJECTIVE_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Landing Page destino"
                  value={cmpLandingPath}
                  onChange={(e) => setCmpLandingPath(e.target.value)}
                  className="border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-xs text-zinc-100"
                >
                  {sitePages.map((p) => (
                    <option key={p.path} value={p.path}>
                      {p.label} ({p.path})
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  value={cmpBudgetTotal}
                  onChange={(e) => setCmpBudgetTotal(e.target.value)}
                  placeholder="Orçamento total (R$)"
                  className="border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-xs text-zinc-100"
                />
                <input
                  type="number"
                  value={cmpBudgetDaily}
                  onChange={(e) => setCmpBudgetDaily(e.target.value)}
                  placeholder="Orçamento diário (R$)"
                  className="border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-xs text-zinc-100"
                />
                <input
                  type="number"
                  value={cmpSpent}
                  onChange={(e) => setCmpSpent(e.target.value)}
                  placeholder="Gasto atual (R$)"
                  className="border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-xs text-zinc-100"
                />
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <label className="space-y-1 text-[10px] text-zinc-400">
                  <span>Impressões</span>
                  <input
                    type="number"
                    value={cmpImpressions}
                    onChange={(e) => setCmpImpressions(e.target.value)}
                    className="w-full border border-zinc-700 bg-zinc-950 px-2 py-1 text-xs text-zinc-100"
                  />
                </label>
                <label className="space-y-1 text-[10px] text-zinc-400">
                  <span>Cliques</span>
                  <input
                    type="number"
                    value={cmpClicks}
                    onChange={(e) => setCmpClicks(e.target.value)}
                    className="w-full border border-zinc-700 bg-zinc-950 px-2 py-1 text-xs text-zinc-100"
                  />
                </label>
                <label className="space-y-1 text-[10px] text-zinc-400">
                  <span>Conversões / Leads</span>
                  <input
                    type="number"
                    value={cmpConversions}
                    onChange={(e) => setCmpConversions(e.target.value)}
                    className="w-full border border-zinc-700 bg-zinc-950 px-2 py-1 text-xs text-zinc-100"
                  />
                </label>
                <label className="space-y-1 text-[10px] text-zinc-400">
                  <span>utm_campaign</span>
                  <input
                    type="text"
                    value={cmpUtmCampaign}
                    onChange={(e) => setCmpUtmCampaign(e.target.value)}
                    placeholder="gp-monaco-2026"
                    className="w-full border border-zinc-700 bg-zinc-950 px-2 py-1 text-xs text-zinc-100"
                  />
                </label>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={isPending}
                  onClick={handleSaveCampaign}
                  className="inline-flex items-center gap-1.5 bg-amber-400 px-4 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-amber-300 cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" />
                  Salvar Campanha
                </button>
              </div>
            </div>
          )}

          {state.campaigns.length === 0 ? (
            <div className="border border-dashed border-zinc-800 bg-zinc-950/60 p-8 text-center text-xs text-zinc-400">
              Nenhuma campanha cadastrada ainda. Clique em{" "}
              <strong className="text-amber-300">Nova Campanha</strong> para organizar mídia paga,
              orçamento, landing page e métricas.
            </div>
          ) : (
            <div className="overflow-x-auto border border-zinc-800">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-zinc-800 bg-zinc-900/70 text-[10px] uppercase tracking-wider text-zinc-400">
                  <tr>
                    <th className="px-3 py-2">Campanha</th>
                    <th className="px-3 py-2">Canal</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">Landing</th>
                    <th className="px-3 py-2 text-right">Gasto</th>
                    <th className="px-3 py-2 text-right">Cliques / CTR</th>
                    <th className="px-3 py-2 text-right">Conv. / CPA</th>
                    <th className="px-3 py-2 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/80 bg-zinc-950/40">
                  {state.campaigns.map((c) => {
                    const kpi = computeCampaignKpis(c);
                    const ch = AD_CHANNEL_OPTIONS.find((o) => o.value === c.channel);
                    return (
                      <tr key={c.id} className="hover:bg-zinc-900/40">
                        <td className="px-3 py-2.5 font-semibold text-zinc-100">{c.name}</td>
                        <td className="px-3 py-2.5 text-zinc-300">{ch?.label || c.channel}</td>
                        <td className="px-3 py-2.5">
                          <span
                            className={`px-1.5 py-0.5 text-[10px] uppercase border ${
                              c.status === "active"
                                ? "border-emerald-500/40 text-emerald-300"
                                : c.status === "paused"
                                  ? "border-amber-500/40 text-amber-300"
                                  : "border-zinc-700 text-zinc-400"
                            }`}
                          >
                            {c.status}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-amber-300">{c.landingPath}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums text-zinc-200">
                          R$ {c.spent.toFixed(2)}
                        </td>
                        <td className="px-3 py-2.5 text-right tabular-nums text-zinc-200">
                          {c.clicks} ({kpi.ctr.toFixed(1)}%)
                        </td>
                        <td className="px-3 py-2.5 text-right tabular-nums text-zinc-200">
                          {c.conversions} (R$ {kpi.cpa.toFixed(2)})
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openEditCampaign(c)}
                              className="text-amber-300 hover:underline cursor-pointer"
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteCampaign(c.id)}
                              className="text-zinc-500 hover:text-red-400 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: UTM BUILDER */}
      {tab === "utm" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-6 border border-zinc-800 bg-zinc-900/40 p-4 space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-amber-300">
              Construtor de Link UTM
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: "Meta Stories", src: "meta", med: "paid_social", cnt: "stories-9x16" },
                { label: "Google Search", src: "google", med: "cpc", cnt: "search-ad" },
                { label: "TikTok Ads", src: "tiktok", med: "paid_social", cnt: "video-hook" },
                { label: "Instagram Bio", src: "instagram", med: "bio", cnt: "link-bio" },
              ].map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setUtmSource(p.src);
                    setUtmMedium(p.med);
                    setUtmContent(p.cnt);
                  }}
                  className="border border-zinc-700 bg-zinc-950 px-2 py-1 text-[10px] text-zinc-300 hover:border-amber-400 cursor-pointer"
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-[10px] uppercase text-zinc-400">Página Destino</label>
                <select
                  aria-label="Página destino UTM"
                  value={utmPath}
                  onChange={(e) => setUtmPath(e.target.value)}
                  className="w-full border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-xs text-zinc-100"
                >
                  {sitePages.map((p) => (
                    <option key={p.path} value={p.path}>
                      {p.label} ({p.path})
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] uppercase text-zinc-400">Rótulo Interno</label>
                <input
                  type="text"
                  value={utmLabel}
                  onChange={(e) => setUtmLabel(e.target.value)}
                  placeholder="Ex: Anúncio GP Bahrein"
                  className="w-full border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-xs text-zinc-100"
                />
              </div>
              <input
                type="text"
                value={utmSource}
                onChange={(e) => setUtmSource(e.target.value)}
                placeholder="utm_source (meta, google...)"
                className="border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-xs text-zinc-100"
              />
              <input
                type="text"
                value={utmMedium}
                onChange={(e) => setUtmMedium(e.target.value)}
                placeholder="utm_medium (cpc, paid_social...)"
                className="border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-xs text-zinc-100"
              />
              <input
                type="text"
                value={utmCampaign}
                onChange={(e) => setUtmCampaign(e.target.value)}
                placeholder="utm_campaign"
                className="border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-xs text-zinc-100"
              />
              <input
                type="text"
                value={utmContent}
                onChange={(e) => setUtmContent(e.target.value)}
                placeholder="utm_content (criativo-a)"
                className="border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-xs text-zinc-100"
              />
            </div>

            <div className="border border-zinc-800 bg-zinc-950 p-2.5 text-[11px] text-amber-300 break-all">
              {previewUtmUrl}
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => copyText("preview-utm", previewUtmUrl)}
                className="inline-flex items-center gap-1 border border-zinc-700 px-3 py-1.5 text-xs text-zinc-200 hover:border-amber-400 cursor-pointer"
              >
                {copiedId === "preview-utm" ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copiedId === "preview-utm" ? "Copiado!" : "Copiar Link"}
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={handleSaveUtm}
                className="inline-flex items-center gap-1 bg-amber-400 px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-amber-300 cursor-pointer"
              >
                <Save className="h-3.5 w-3.5" />
                Salvar no Histórico
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 border border-zinc-800 bg-zinc-900/40 p-4 space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
              Links Salvos ({state.utmLinks.length})
            </h2>
            {state.utmLinks.length === 0 ? (
              <p className="text-xs text-zinc-500">Nenhum link UTM salvo ainda.</p>
            ) : (
              <div className="space-y-2 max-h-[420px] overflow-y-auto">
                {state.utmLinks.map((u) => (
                  <div
                    key={u.id}
                    className="border border-zinc-800 bg-zinc-950 p-2.5 space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-zinc-100">{u.label}</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => copyText(u.id, u.fullUrl)}
                          className="text-amber-300 hover:underline text-[11px] cursor-pointer"
                        >
                          {copiedId === u.id ? "Copiado!" : "Copiar"}
                        </button>
                        <a
                          href={u.fullUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-zinc-400 hover:text-zinc-200"
                        >
                          <ExternalLink className="h-3 w-3" />
                        </a>
                        <button
                          type="button"
                          onClick={() =>
                            startTransition(async () => {
                              const res = await deleteUtmLinkAction(projectId, u.id);
                              if (res.ok) setState(res.marketing);
                            })
                          }
                          className="text-zinc-500 hover:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                    <div className="text-[10px] text-zinc-400 break-all">{u.fullUrl}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: A/B CREATIVES */}
      {tab === "creatives" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setShowCreativeForm((v) => !v)}
              className="inline-flex items-center gap-1.5 bg-amber-400 px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-amber-300 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Novo Criativo A/B
            </button>
          </div>

          {showCreativeForm && (
            <div className="border border-amber-400/40 bg-zinc-900/70 p-4 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
                <input
                  type="text"
                  value={crName}
                  onChange={(e) => setCrName(e.target.value)}
                  placeholder="Nome do criativo"
                  className="border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-xs text-zinc-100"
                />
                <select
                  aria-label="Variante A/B"
                  value={crVariant}
                  onChange={(e) => setCrVariant(e.target.value as CreativeVariant)}
                  className="border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-xs text-zinc-100"
                >
                  <option value="A">Variante A</option>
                  <option value="B">Variante B</option>
                  <option value="C">Variante C</option>
                </select>
                <select
                  aria-label="Formato"
                  value={crFormat}
                  onChange={(e) => setCrFormat(e.target.value as CreativeFormat)}
                  className="border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-xs text-zinc-100"
                >
                  <option value="feed_4_5">Feed 4:5</option>
                  <option value="stories_9_16">Stories/Reels 9:16</option>
                  <option value="landscape_16_9">Landscape 16:9</option>
                  <option value="square_1_1">Quadrado 1:1</option>
                </select>
                <select
                  aria-label="Status do criativo"
                  value={crStatus}
                  onChange={(e) => setCrStatus(e.target.value as CreativeStatus)}
                  className="border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-xs text-zinc-100"
                >
                  <option value="testing">Em Teste</option>
                  <option value="winner">Campeão (Winner)</option>
                  <option value="paused">Pausado</option>
                </select>
              </div>
              <ImageAssetPicker
                label="Arte do Anúncio (Galeria / Upload / URL)"
                value={crImageUrl}
                onChange={setCrImageUrl}
                galleryItems={galleryItems}
              />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={crHeadline}
                  onChange={(e) => setCrHeadline(e.target.value)}
                  placeholder="Headline do anúncio"
                  className="border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-xs text-zinc-100"
                />
                <input
                  type="text"
                  value={crCtaText}
                  onChange={(e) => setCrCtaText(e.target.value)}
                  placeholder="Texto do CTA (ex: ALISTAR-SE)"
                  className="border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-xs text-zinc-100"
                />
              </div>
              <textarea
                rows={2}
                value={crPrimaryText}
                onChange={(e) => setCrPrimaryText(e.target.value)}
                placeholder="Texto principal / Copy do anúncio..."
                className="w-full border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-xs text-zinc-100"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={isPending}
                  onClick={handleSaveCreative}
                  className="bg-amber-400 px-4 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-amber-300 cursor-pointer"
                >
                  Salvar Criativo
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {state.creatives.map((cr) => (
              <div
                key={cr.id}
                className="border border-zinc-800 bg-zinc-950 overflow-hidden flex flex-col"
              >
                {cr.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={cr.imageUrl} alt={cr.name} className="w-full aspect-video object-cover" />
                ) : (
                  <div className="w-full aspect-video bg-zinc-900 flex items-center justify-center text-xs text-zinc-600">
                    Sem imagem
                  </div>
                )}
                <div className="p-3 space-y-1.5 flex-1 flex flex-col">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 bg-amber-400/15 text-amber-300 border border-amber-400/30">
                      Variante {cr.variant} · {cr.format}
                    </span>
                    {cr.status === "winner" && (
                      <span className="inline-flex items-center gap-1 text-[10px] text-emerald-300 font-semibold">
                        <Trophy className="h-3 w-3" />
                        Winner
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-bold text-zinc-100">{cr.headline || cr.name}</div>
                  <p className="text-[11px] text-zinc-400 flex-1">{cr.primaryText}</p>
                  <div className="pt-2 border-t border-zinc-800 flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase text-amber-300">
                      {cr.ctaText}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        startTransition(async () => {
                          const res = await deleteAdCreativeAction(projectId, cr.id);
                          if (res.ok) setState(res.marketing);
                        })
                      }
                      className="text-zinc-500 hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: TRACKING PIXELS */}
      {tab === "pixels" && (
        <div className="max-w-2xl border border-zinc-800 bg-zinc-900/40 p-5 space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-zinc-100">
              Pixels &amp; Rastreamento Automático ({projectName})
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Os IDs salvos aqui são entregues via{" "}
              <code className="text-amber-300">site-config.tracking</code> e injetados
              automaticamente nas páginas do projeto administrado.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1 text-[11px] text-zinc-300">
              <span>Meta Pixel ID (Facebook / Instagram)</span>
              <input
                type="text"
                value={pixels.metaPixelId}
                onChange={(e) => setPixels((p) => ({ ...p, metaPixelId: e.target.value }))}
                placeholder="Ex: 123456789012345"
                className="w-full border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100"
              />
            </label>
            <label className="space-y-1 text-[11px] text-zinc-300">
              <span>Google Analytics 4 (Measurement ID)</span>
              <input
                type="text"
                value={pixels.ga4MeasurementId}
                onChange={(e) => setPixels((p) => ({ ...p, ga4MeasurementId: e.target.value }))}
                placeholder="Ex: G-XXXXXXXXXX"
                className="w-full border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100"
              />
            </label>
            <label className="space-y-1 text-[11px] text-zinc-300">
              <span>Google Ads Conversion ID</span>
              <input
                type="text"
                value={pixels.googleAdsId}
                onChange={(e) => setPixels((p) => ({ ...p, googleAdsId: e.target.value }))}
                placeholder="Ex: AW-123456789"
                className="w-full border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100"
              />
            </label>
            <label className="space-y-1 text-[11px] text-zinc-300">
              <span>TikTok Pixel ID</span>
              <input
                type="text"
                value={pixels.tiktokPixelId}
                onChange={(e) => setPixels((p) => ({ ...p, tiktokPixelId: e.target.value }))}
                placeholder="Ex: CXXXXXXXXXXXX"
                className="w-full border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100"
              />
            </label>
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              disabled={isPending}
              onClick={handleSavePixels}
              className="inline-flex items-center gap-1.5 bg-amber-400 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-300 cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" />
              Salvar Pixels
            </button>
          </div>
        </div>
      )}

      {/* TAB 5: TUTORIAL & GUIA */}
      {tab === "guide" && (
        <div className="space-y-5">
          {/* Fluxo em 5 passos */}
          <div className="border border-zinc-800 bg-zinc-900/40 p-5 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-amber-400" />
                Tutorial Passo a Passo — Do Zero ao Primeiro Anúncio no Ar
              </h2>
              <p className="text-xs text-zinc-400 mt-1">
                Siga esta ordem para lançar campanhas pagas ou orgânicas integradas ao{" "}
                <strong className="text-zinc-200">{projectName}</strong> sem precisar de deploy.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
              {[
                {
                  step: "01",
                  title: "Landing Page",
                  desc: "Crie ou ajuste a página de destino em /pages (ex.: /p/campanha-gp) com CTA claro para /invite ou #login.",
                  actionLabel: "Abrir /pages",
                  href: "/pages",
                },
                {
                  step: "02",
                  title: "Pixels",
                  desc: "Cadastre Meta Pixel, GA4, Google Ads ou TikTok Pixel. Eles são injetados automaticamente via site-config.",
                  actionLabel: "Configurar Pixels",
                  onClick: () => setTab("pixels"),
                },
                {
                  step: "03",
                  title: "Links UTM",
                  desc: "Gere a URL com utm_source, utm_medium, utm_campaign e utm_content para rastrear cada anúncio.",
                  actionLabel: "Gerar UTM",
                  onClick: () => setTab("utm"),
                },
                {
                  step: "04",
                  title: "Criativos A/B",
                  desc: "Suba ou selecione artes da Galeria, escreva Headline + Copy + CTA e teste variantes A e B.",
                  actionLabel: "Montar Criativos",
                  onClick: () => setTab("creatives"),
                },
                {
                  step: "05",
                  title: "Campanha & KPIs",
                  desc: "Registre orçamento, gasto, cliques e conversões para acompanhar CTR, CPC e CPA automaticamente.",
                  actionLabel: "Nova Campanha",
                  onClick: () => {
                    setTab("campaigns");
                    openNewCampaign();
                  },
                },
              ].map((s) => (
                <div
                  key={s.step}
                  className="border border-zinc-800 bg-zinc-950/70 p-3.5 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-amber-400">
                      PASSO {s.step}
                    </span>
                    <h3 className="text-xs font-bold text-zinc-100">{s.title}</h3>
                    <p className="text-[11px] text-zinc-400 leading-relaxed">{s.desc}</p>
                  </div>
                  {s.href ? (
                    <a
                      href={s.href}
                      className="text-[11px] font-semibold text-amber-300 hover:underline"
                    >
                      {s.actionLabel} →
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={s.onClick}
                      className="text-left text-[11px] font-semibold text-amber-300 hover:underline cursor-pointer"
                    >
                      {s.actionLabel} →
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Glossário de Métricas */}
            <div className="border border-zinc-800 bg-zinc-900/40 p-5 space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                Glossário Rápido de Métricas (KPIs)
              </h3>
              <div className="space-y-2.5 text-xs">
                {[
                  {
                    term: "CTR (Taxa de Cliques)",
                    formula: "(Cliques ÷ Impressões) × 100",
                    tip: "Mede se a imagem e a headline chamam atenção. Acima de 1,5% em redes sociais ou 4% no Google Search é um bom sinal.",
                  },
                  {
                    term: "CPC (Custo por Clique)",
                    formula: "Gasto ÷ Cliques",
                    tip: "Quanto você paga por cada visita na Landing Page. Se subir muito, teste novos criativos (Variante B/C).",
                  },
                  {
                    term: "CPA (Custo por Aquisição / Lead)",
                    formula: "Gasto ÷ Conversões",
                    tip: "Métrica mais importante: quanto custa cada cadastro/alistamento real.",
                  },
                  {
                    term: "Parâmetros UTM",
                    formula: "source · medium · campaign · content",
                    tip: "Identificam no Google Analytics exatamente qual anúncio e qual criativo trouxe cada visitante.",
                  },
                ].map((m) => (
                  <div key={m.term} className="border border-zinc-800 bg-zinc-950 p-3 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-zinc-100">{m.term}</span>
                      <code className="text-[10px] text-amber-300">{m.formula}</code>
                    </div>
                    <p className="text-[11px] text-zinc-400">{m.tip}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Onde encontrar os IDs de Pixel + Checklist */}
            <div className="space-y-5">
              <div className="border border-zinc-800 bg-zinc-900/40 p-5 space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                  Onde encontrar os IDs dos Pixels
                </h3>
                <ul className="space-y-2 text-[11px] text-zinc-300">
                  <li>
                    <strong className="text-zinc-100">Meta Pixel (Instagram/Facebook):</strong>{" "}
                    Gerenciador de Eventos → Fontes de Dados → Configurações → copie o{" "}
                    <code className="text-amber-300">ID do conjunto de dados</code> (só números).
                  </li>
                  <li>
                    <strong className="text-zinc-100">Google Analytics 4 (GA4):</strong>{" "}
                    Administrador → Fluxos de Dados → Web → copie o{" "}
                    <code className="text-amber-300">ID da métrica (G-...)</code>.
                  </li>
                  <li>
                    <strong className="text-zinc-100">Google Ads:</strong> Ferramentas → Tag do
                    Google → copie o código <code className="text-amber-300">AW-...</code>.
                  </li>
                  <li>
                    <strong className="text-zinc-100">TikTok Pixel:</strong> TikTok Ads Manager →
                    Ativos → Eventos → Eventos da Web → copie o ID do Pixel.
                  </li>
                </ul>
              </div>

              <div className="border border-emerald-500/30 bg-emerald-950/20 p-5 space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                  Checklist Antes de Ligar o Orçamento
                </h3>
                {[
                  "Landing Page testada no celular (Preview Mobile no /pages).",
                  "Botão CTA principal funcionando e levando ao destino certo.",
                  "Pixel salvo na aba Pixels & Tracking (injetado sem deploy).",
                  "URL do anúncio montada com parâmetros UTM.",
                  "Pelo menos 2 criativos (Variante A e B) prontos para comparar.",
                ].map((item) => (
                  <div key={item} className="flex items-start gap-2 text-[11px] text-zinc-200">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
