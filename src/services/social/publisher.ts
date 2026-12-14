import crypto from "node:crypto";
import { and, eq, lte } from "drizzle-orm";
import { getDb } from "@/db";
import { auditLogs, socialConnections, socialPosts } from "@/db/schema";

export interface PublishResult {
  ok: boolean;
  publishedUrl?: string;
  error?: string;
}

export async function publishSocialPost(postId: string): Promise<PublishResult> {
  const db = getDb();
  const [post] = await db
    .select()
    .from(socialPosts)
    .where(eq(socialPosts.id, postId))
    .limit(1);

  if (!post) {
    return { ok: false, error: "Post social não encontrado." };
  }

  const isVideoKit =
    Boolean(post.audioDataUrl) ||
    (Array.isArray(post.scenesJson) && post.scenesJson.length > 0);
  const mediaUrlTrimmed = post.mediaUrl.trim();
  const isGitHubRunHtml =
    mediaUrlTrimmed.startsWith("https://github.com/") &&
    mediaUrlTrimmed.includes("/actions/runs/");
  if (isVideoKit && (!mediaUrlTrimmed || isGitHubRunHtml)) {
    return {
      ok: false,
      error: isGitHubRunHtml
        ? "O link salvo aponta para a página do GitHub Actions e não para um .mp4 no Cloudflare R2. Cadastre os 5 secrets R2_* no GitHub Actions e rode Renderizar MP4 novamente."
        : "Este Video Kit ainda não possui arquivo .mp4 renderizado no R2. Clique em Renderizar MP4 antes de enviar para a rede.",
    };
  }

  const [conn] = await db
    .select()
    .from(socialConnections)
    .where(
      and(
        eq(socialConnections.projectId, post.projectId),
        eq(socialConnections.platform, post.platform),
        eq(socialConnections.isActive, true)
      )
    )
    .limit(1);

  if (!conn || !conn.webhookUrl.trim()) {
    return {
      ok: false,
      error: `Nenhuma conexão ativa (Webhook) configurada para ${post.platform.toUpperCase()} neste projeto.`,
    };
  }

  const payload = {
    event: "social.publish",
    postId: post.id,
    projectId: post.projectId,
    platform: post.platform,
    format: post.format,
    title: post.title,
    caption: post.caption,
    hashtags: post.hashtags,
    fullCaption: [post.caption, post.hashtags.join(" ")].filter(Boolean).join("\n\n"),
    mediaUrl: post.mediaUrl,
    subtitlesSrt: post.subtitlesSrt,
    accountLabel: conn.accountLabel,
    externalAccountId: conn.externalAccountId,
    sentAt: new Date().toISOString(),
  };

  const bodyStr = JSON.stringify(payload);
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "User-Agent": "ManagerProductsPublisher/1.0",
  };

  if (conn.webhookSecret.trim()) {
    const signature = crypto
      .createHmac("sha256", conn.webhookSecret.trim())
      .update(bodyStr)
      .digest("hex");
    headers["x-manager-signature"] = `sha256=${signature}`;
  }

  try {
    const res = await fetch(conn.webhookUrl.trim(), {
      method: "POST",
      headers,
      body: bodyStr,
      cache: "no-store",
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      await db.insert(auditLogs).values({
        projectId: post.projectId,
        source: "api",
        action: "social_publish_failed",
        status: "error",
        payload: { postId: post.id, platform: post.platform, httpStatus: res.status, errText: errText.slice(0, 200) },
      });
      return { ok: false, error: `Webhook retornou HTTP ${res.status}.` };
    }

    const resJson = (await res.json().catch(() => ({}))) as { publishedUrl?: string; url?: string };
    const publishedUrl = resJson.publishedUrl || resJson.url || post.publishedUrl || "";

    await db
      .update(socialPosts)
      .set({
        status: "published",
        publishedUrl,
        publishedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(socialPosts.id, post.id));

    await db.insert(auditLogs).values({
      projectId: post.projectId,
      source: "api",
      action: "social_published_via_webhook",
      status: "ok",
      payload: { postId: post.id, platform: post.platform, publishedUrl },
    });

    return { ok: true, publishedUrl };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Erro de rede ao chamar Webhook.",
    };
  }
}

export async function runScheduledSocialPublishing(): Promise<{
  checked: number;
  published: number;
  failed: number;
}> {
  const db = getDb();
  const duePosts = await db
    .select()
    .from(socialPosts)
    .where(and(eq(socialPosts.status, "scheduled"), lte(socialPosts.scheduledAt, new Date())));

  let published = 0;
  let failed = 0;

  for (const post of duePosts) {
    const res = await publishSocialPost(post.id);
    if (res.ok) published += 1;
    else failed += 1;
  }

  return { checked: duePosts.length, published, failed };
}
