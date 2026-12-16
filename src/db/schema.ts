import {
  pgTable,
  uuid,
  text,
  boolean,
  timestamp,
  jsonb,
  integer,
  pgEnum,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const projectStatusEnum = pgEnum("project_status", [
  "online",
  "offline",
  "degraded",
  "unknown",
]);

export const auditSourceEnum = pgEnum("audit_source", [
  "admin",
  "api",
  "connector",
]);

export const taskPriorityEnum = pgEnum("task_priority", [
  "low",
  "medium",
  "high",
]);

export const taskStatusEnum = pgEnum("task_status", [
  "todo",
  "in_progress",
  "done",
]);

export const curationChannelEnum = pgEnum("curation_channel", [
  "blog",
  "youtube",
  "social",
  "other",
]);

export const blogPostStatusEnum = pgEnum("blog_post_status", [
  "pending_review",
  "draft",
  "published",
  "archived",
]);

export const triageStatusEnum = pgEnum("triage_status", [
  "inbox",
  "promoted",
  "dismissed",
]);

export const socialPlatformEnum = pgEnum("social_platform", [
  "youtube",
  "tiktok",
  "instagram",
  "x",
]);

export const socialFormatEnum = pgEnum("social_format", [
  "short",
  "video",
  "reel",
  "carousel",
  "thread",
  "post",
]);

export const socialStatusEnum = pgEnum("social_status", [
  "idea",
  "draft",
  "scheduled",
  "published",
  "archived",
]);

export const socialConnectionModeEnum = pgEnum("social_connection_mode", [
  "webhook",
  "oauth_native",
]);

export const projects = pgTable(
  "projects",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    description: text("description"),
    baseUrl: text("base_url").notNull(),
    healthEndpoint: text("health_endpoint").notNull().default("/api/health"),
    status: projectStatusEnum("status").notNull().default("unknown"),
    lastLatencyMs: integer("last_latency_ms"),
    isActive: boolean("is_active").notNull().default(true),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
    lastCheckedAt: timestamp("last_checked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("projects_slug_idx").on(table.slug)]
);

export const apiKeys = pgTable(
  "api_keys",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    keyPrefix: text("key_prefix").notNull(),
    keyHash: text("key_hash").notNull().unique(),
    scopes: text("scopes").array().notNull().default(["read", "write"]),
    lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("api_keys_project_id_idx").on(table.projectId),
    index("api_keys_key_hash_idx").on(table.keyHash),
  ]
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id").references(() => projects.id, {
      onDelete: "set null",
    }),
    source: auditSourceEnum("source").notNull(),
    action: text("action").notNull(),
    status: text("status").notNull().default("ok"),
    payload: jsonb("payload").$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("audit_logs_project_id_idx").on(table.projectId),
    index("audit_logs_created_at_idx").on(table.createdAt),
  ]
);

export const tasks = pgTable(
  "tasks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description"),
    scheduledDate: text("scheduled_date").notNull(), // YYYY-MM-DD
    priority: taskPriorityEnum("priority").notNull().default("medium"),
    status: taskStatusEnum("status").notNull().default("todo"),
    position: integer("position").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("tasks_project_date_idx").on(table.projectId, table.scheduledDate),
  ]
);

export const curatedItems = pgTable(
  "curated_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    channel: curationChannelEnum("channel").notNull(),
    title: text("title").notNull(),
    summary: text("summary"),
    url: text("url").notNull(),
    thumbnailUrl: text("thumbnail_url"),
    tags: text("tags").array().notNull().default([]),
    published: boolean("published").notNull().default(true),
    publishedAt: timestamp("published_at", { withTimezone: true }).notNull().defaultNow(),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("curated_items_project_channel_idx").on(table.projectId, table.channel),
  ]
);

export const blogPosts = pgTable(
  "blog_posts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    deck: text("deck").notNull().default(""),
    contentMd: text("content_md").notNull().default(""),
    metaDescription: text("meta_description").notNull().default(""),
    primaryKeyword: text("primary_keyword").notNull().default(""),
    secondaryKeywords: text("secondary_keywords").array().notNull().default([]),
    category: text("category").notNull().default("Editorial"),
    coverImageUrl: text("cover_image_url").notNull().default(""),
    authorName: text("author_name").notNull().default("Editorial"),
    status: blogPostStatusEnum("status").notNull().default("draft"),
    sourceType: text("source_type").notNull().default("manual"),
    sourceClipping: text("source_clipping").notNull().default(""),
    sources: jsonb("sources")
      .$type<Array<{ label: string; url: string }>>()
      .notNull()
      .default([]),
    socialSnippets: jsonb("social_snippets")
      .$type<{ x?: string; newsletter?: string }>()
      .notNull()
      .default({}),
    reviewedBy: text("reviewed_by"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("blog_posts_project_slug_uidx").on(table.projectId, table.slug),
    index("blog_posts_project_status_idx").on(table.projectId, table.status),
  ]
);

export const roadmapTriage = pgTable(
  "roadmap_triage",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    notes: text("notes"),
    priority: taskPriorityEnum("priority").notNull().default("medium"),
    status: triageStatusEnum("status").notNull().default("inbox"),
    promotedTaskId: uuid("promoted_task_id").references(() => tasks.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("roadmap_triage_project_status_idx").on(table.projectId, table.status),
  ]
);

export type SceneLayoutTemplate =
  | "full"
  | "split-left"
  | "split-right"
  | "lower-third"
  | "headline-card";

export interface ScriptSceneItem {
  startSec: number;
  endSec: number;
  narration: string;
  visualPrompt: string;
  imageSearchQuery?: string;
  onScreenText: string;
  imageDataUrl?: string;
  sceneTitle?: string;
  location?: string;
  characters?: string;
  shotType?: string;
  layoutTemplate?: SceneLayoutTemplate;
  layoutNotes?: string;
}

export const socialPosts = pgTable(
  "social_posts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    blogPostId: uuid("blog_post_id").references(() => blogPosts.id, {
      onDelete: "set null",
    }),
    platform: socialPlatformEnum("platform").notNull(),
    format: socialFormatEnum("format").notNull().default("post"),
    title: text("title").notNull(),
    caption: text("caption").notNull().default(""),
    scriptMd: text("script_md").notNull().default(""),
    hashtags: text("hashtags").array().notNull().default([]),
    mediaUrl: text("media_url").notNull().default(""),
    publishedUrl: text("published_url").notNull().default(""),
    scenesJson: jsonb("scenes_json")
      .$type<ScriptSceneItem[]>()
      .notNull()
      .default([]),
    subtitlesSrt: text("subtitles_srt").notNull().default(""),
    audioDataUrl: text("audio_data_url").notNull().default(""),
    status: socialStatusEnum("status").notNull().default("draft"),
    scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("social_posts_project_platform_idx").on(table.projectId, table.platform),
    index("social_posts_project_status_idx").on(table.projectId, table.status),
  ]
);

export const blogReports = pgTable(
  "blog_reports",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    blogPostId: uuid("blog_post_id")
      .notNull()
      .references(() => blogPosts.id, { onDelete: "cascade" }),
    reason: text("reason").notNull(),
    details: text("details").notNull().default(""),
    resolved: boolean("resolved").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("blog_reports_post_idx").on(table.blogPostId),
  ]
);

export const workAgendaEntries = pgTable(
  "work_agenda_entries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    workDate: text("work_date").notNull(), // YYYY-MM-DD
    title: text("title").notNull(),
    summary: text("summary").notNull().default(""),
    commits: jsonb("commits")
      .$type<Array<{ hash: string; message: string }>>()
      .notNull()
      .default([]),
    commitsCount: integer("commits_count").notNull().default(0),
    gitStatus: text("git_status").notNull().default("clean"),
    notes: text("notes").notNull().default(""),
    source: text("source").notNull().default("manual"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("work_agenda_project_date_uidx").on(table.projectId, table.workDate),
    index("work_agenda_work_date_idx").on(table.workDate),
  ]
);

export const socialConnections = pgTable(
  "social_connections",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    platform: socialPlatformEnum("platform").notNull(),
    mode: socialConnectionModeEnum("mode").notNull().default("webhook"),
    accountLabel: text("account_label").notNull().default(""),
    webhookUrl: text("webhook_url").notNull().default(""),
    webhookSecret: text("webhook_secret").notNull().default(""),
    externalAccountId: text("external_account_id").notNull().default(""),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("social_connections_project_platform_uidx").on(table.projectId, table.platform),
  ]
);

export type Project = typeof projects.$inferSelect;
export type NewProject = typeof projects.$inferInsert;
export type ApiKey = typeof apiKeys.$inferSelect;
export type NewApiKey = typeof apiKeys.$inferInsert;
export type AuditLog = typeof auditLogs.$inferSelect;
export type NewAuditLog = typeof auditLogs.$inferInsert;
export type Task = typeof tasks.$inferSelect;
export type NewTask = typeof tasks.$inferInsert;
export type CuratedItem = typeof curatedItems.$inferSelect;
export type NewCuratedItem = typeof curatedItems.$inferInsert;
export type BlogPost = typeof blogPosts.$inferSelect;
export type NewBlogPost = typeof blogPosts.$inferInsert;
export type RoadmapTriageItem = typeof roadmapTriage.$inferSelect;
export type NewRoadmapTriageItem = typeof roadmapTriage.$inferInsert;
export type SocialPost = typeof socialPosts.$inferSelect;
export type NewSocialPost = typeof socialPosts.$inferInsert;
export type BlogReport = typeof blogReports.$inferSelect;
export type NewBlogReport = typeof blogReports.$inferInsert;
export type WorkAgendaEntry = typeof workAgendaEntries.$inferSelect;
export type NewWorkAgendaEntry = typeof workAgendaEntries.$inferInsert;
export type SocialConnection = typeof socialConnections.$inferSelect;
export type NewSocialConnection = typeof socialConnections.$inferInsert;
