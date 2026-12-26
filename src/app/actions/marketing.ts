"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { auditLogs, projects } from "@/db/schema";
import {
  getProjectMarketingState,
  sanitizeTrackingPixels,
  type AdCreative,
  type MarketingCampaign,
  type ProjectMarketingState,
  type ProjectTrackingPixels,
  type SavedUtmLink,
} from "@/lib/marketing";

async function updateProjectMarketing(
  projectId: string,
  actionName: string,
  updater: (current: ProjectMarketingState) => ProjectMarketingState
) {
  if (!isDatabaseConfigured()) {
    return { ok: false as const, error: "DATABASE_URL não configurada." };
  }
  const db = getDb();
  const [project] = await db
    .select()
    .from(projects)
    .where(eq(projects.id, projectId))
    .limit(1);

  if (!project) {
    return { ok: false as const, error: "Projeto não encontrado." };
  }

  const existingMeta =
    project.metadata && typeof project.metadata === "object"
      ? (project.metadata as Record<string, unknown>)
      : {};
  const current = getProjectMarketingState(existingMeta);
  const next = updater(current);

  await db
    .update(projects)
    .set({
      metadata: { ...existingMeta, marketing: next },
      updatedAt: new Date(),
    })
    .where(eq(projects.id, project.id));

  await db.insert(auditLogs).values({
    projectId: project.id,
    source: "admin",
    action: actionName,
    status: "ok",
    payload: {
      campaigns: next.campaigns.length,
      utmLinks: next.utmLinks.length,
      creatives: next.creatives.length,
    },
  });

  revalidatePath("/marketing");
  return { ok: true as const, marketing: next };
}

export async function saveMarketingCampaignAction(
  projectId: string,
  campaign: Omit<MarketingCampaign, "id" | "updatedAt"> & { id?: string }
) {
  const now = new Date().toISOString();
  const id = campaign.id?.trim() || `cmp_${Date.now().toString(36)}`;
  const item: MarketingCampaign = {
    ...campaign,
    id,
    name: campaign.name.trim() || "Nova Campanha",
    updatedAt: now,
  };

  return updateProjectMarketing(projectId, "marketing_campaign_saved", (curr) => {
    const exists = curr.campaigns.some((c) => c.id === id);
    return {
      ...curr,
      campaigns: exists
        ? curr.campaigns.map((c) => (c.id === id ? item : c))
        : [item, ...curr.campaigns],
    };
  });
}

export async function deleteMarketingCampaignAction(projectId: string, campaignId: string) {
  return updateProjectMarketing(projectId, "marketing_campaign_deleted", (curr) => ({
    ...curr,
    campaigns: curr.campaigns.filter((c) => c.id !== campaignId),
  }));
}

export async function saveUtmLinkAction(
  projectId: string,
  utm: Omit<SavedUtmLink, "id" | "createdAt">
) {
  const item: SavedUtmLink = {
    ...utm,
    id: `utm_${Date.now().toString(36)}`,
    createdAt: new Date().toISOString(),
  };
  return updateProjectMarketing(projectId, "marketing_utm_saved", (curr) => ({
    ...curr,
    utmLinks: [item, ...curr.utmLinks].slice(0, 60),
  }));
}

export async function deleteUtmLinkAction(projectId: string, utmId: string) {
  return updateProjectMarketing(projectId, "marketing_utm_deleted", (curr) => ({
    ...curr,
    utmLinks: curr.utmLinks.filter((u) => u.id !== utmId),
  }));
}

export async function saveAdCreativeAction(
  projectId: string,
  creative: Omit<AdCreative, "id" | "updatedAt"> & { id?: string }
) {
  const now = new Date().toISOString();
  const id = creative.id?.trim() || `cr_${Date.now().toString(36)}`;
  const item: AdCreative = {
    ...creative,
    id,
    name: creative.name.trim() || "Novo Criativo",
    updatedAt: now,
  };
  return updateProjectMarketing(projectId, "marketing_creative_saved", (curr) => {
    const exists = curr.creatives.some((c) => c.id === id);
    return {
      ...curr,
      creatives: exists
        ? curr.creatives.map((c) => (c.id === id ? item : c))
        : [item, ...curr.creatives],
    };
  });
}

export async function deleteAdCreativeAction(projectId: string, creativeId: string) {
  return updateProjectMarketing(projectId, "marketing_creative_deleted", (curr) => ({
    ...curr,
    creatives: curr.creatives.filter((c) => c.id !== creativeId),
  }));
}

export async function saveTrackingPixelsAction(
  projectId: string,
  tracking: ProjectTrackingPixels
) {
  const clean = sanitizeTrackingPixels(tracking);
  return updateProjectMarketing(projectId, "marketing_pixels_saved", (curr) => ({
    ...curr,
    tracking: clean,
  }));
}
