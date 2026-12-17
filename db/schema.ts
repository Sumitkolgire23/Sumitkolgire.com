import {
  pgSchema,
  pgTable,
  text,
  uuid,
  timestamp,
  boolean,
  integer,
  jsonb,
  index,
  vector,
  real,
  unique,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

const authSchema = pgSchema("auth");
const authUsers = authSchema.table("users", {
  id: uuid("id").primaryKey(),
});

// ── USERS ─────────────────────────────────────────────────────────────────────
// Owner profile rows — 1:1 with auth.users(id)
export const users = pgTable("users", {
  id: uuid("id")
    .primaryKey()
    .references(() => authUsers.id, { onDelete: "restrict" }),
  email: text("email").notNull().unique(),
  role: text("role").notNull().default("OWNER"), // OWNER | EDITOR
  name: text("name").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  lastLoginAt: timestamp("last_login_at"),
});


// ── DIARY ENTRIES ──────────────────────────────────────────────────────────────
// Private lab diary — written daily, some optionally public
export const diaryEntries = pgTable(
  "diary_entries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => authUsers.id, { onDelete: "restrict" }),
    content: text("content").notNull(),
    mood: text("mood"), // breakthrough | chaos | stillness | reflection
    isPublic: boolean("is_public").default(false).notNull(),
    wordCount: integer("word_count").default(0).notNull(),
    writtenAt: timestamp("written_at").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
    deletedAt: timestamp("deleted_at"), // soft delete
  },
  (t) => ({
    writtenAtIdx: index("diary_written_at_idx").on(t.writtenAt),
    moodIdx: index("diary_mood_idx").on(t.mood),
    isPublicIdx: index("diary_is_public_idx").on(t.isPublic),
  })
);

// ── IDEAS ──────────────────────────────────────────────────────────────────────
// Raw idea wall — seed → sprout → ripe → published
export const ideas = pgTable(
  "ideas",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => authUsers.id, { onDelete: "restrict" }),
    content: text("content").notNull(),
    ripeness: text("ripeness").default("seed").notNull(), // seed | sprout | ripe | published
    tags: text("tags").array().default([]),
    isPublic: boolean("is_public").default(false).notNull(),
    promotedToSlug: text("promoted_to_slug"), // article slug if promoted
    plantedAt: timestamp("planted_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (t) => ({
    userIdIdx: index("ideas_user_id_idx").on(t.userId),
    ripenessIdx: index("ideas_ripeness_idx").on(t.ripeness),
    plantedAtIdx: index("ideas_planted_at_idx").on(t.plantedAt),
  })
);

// ── LAB ENTRIES ────────────────────────────────────────────────────────────────
// Unified Scriptorium / Research / Diary / Reference entries keyed by auth.users.id
export const labEntries = pgTable(
  "lab_entries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => authUsers.id, { onDelete: "restrict" }),
    type: text("type").notNull(),
    title: text("title"),
    content: jsonb("content"),
    tags: text("tags").array(),
    visibility: text("visibility").default("private").notNull(),
    pinned: boolean("pinned").default(false),
    wordCount: integer("word_count").default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => ({
    userIdIdx: index("lab_entries_user_id_idx").on(t.userId),
    typeIdx: index("lab_entries_type_idx").on(t.type),
    visibilityIdx: index("lab_entries_visibility_idx").on(t.visibility),
  })
);

// ── RESOURCES ─────────────────────────────────────────────────────────────────
// Curated library — books, papers, tools, links
export const resources = pgTable(
  "resources",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: text("title").notNull(),
    url: text("url").notNull(),
    domain: text("domain").notNull(), // AI | ML | Systems | Philosophy | Tools | Web | Research
    type: text("type"), // Added missing type column
    note: text("note").notNull(), // one-line "why this matters"
    addedAt: timestamp("added_at").defaultNow().notNull(),
    isActive: boolean("is_active").default(true).notNull(),
  },
  (t) => ({
    domainIdx: index("resources_domain_idx").on(t.domain),
    isActiveIdx: index("resources_is_active_idx").on(t.isActive),
  })
);

// ── SUBSCRIBERS ───────────────────────────────────────────────────────────────
// Newsletter signups
export const subscribers = pgTable(
  "subscribers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull().unique(),
    status: text("status").default("active").notNull(), // active | unsubscribed
    source: text("source"), // home | article | newsletter | about
    unsubToken: text("unsub_token").notNull(), // unique token for one-click unsubscribe
    subscribedAt: timestamp("subscribed_at").defaultNow().notNull(),
    unsubscribedAt: timestamp("unsubscribed_at"),
  },
  (t) => ({
    emailIdx: index("subscribers_email_idx").on(t.email),
    statusIdx: index("subscribers_status_idx").on(t.status),
  })
);

// ── REACTIONS ─────────────────────────────────────────────────────────────────
// Agree / Challenge reactions on Perspectives (POVs)
// IP is hashed — never stored raw
export const reactions = pgTable(
  "reactions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    postSlug: text("post_slug").notNull(),
    type: text("type").notNull(), // agree | challenge
    ipHash: text("ip_hash").notNull(), // SHA-256(IP + SALT) — never raw IP
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({
    slugIdx: index("reactions_slug_idx").on(t.postSlug),
    slugTypeIdx: index("reactions_slug_type_idx").on(t.postSlug, t.type),
  })
);

// ── PAGE VIEWS ────────────────────────────────────────────────────────────────
// Privacy-safe view counter (no user tracking, just slug → count)
export const pageViews = pgTable(
  "page_views",
  {
    slug: text("slug").primaryKey(),
    count: integer("count").default(0).notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  }
);

// ── AUDIT LOG ─────────────────────────────────────────────────────────────────
// Every admin action logged — immutable, append-only
export const auditLog = pgTable(
  "audit_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").references(() => authUsers.id, { onDelete: "restrict" }),
    action: text("action").notNull(), // e.g. "DELETE_SUBSCRIBER", "PUBLISH_ARTICLE"
    target: text("target"), // e.g. subscriber email (hashed) or article slug
    metadata: jsonb("metadata"), // additional context
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({
    userIdIdx: index("audit_user_id_idx").on(t.userId),
    createdAtIdx: index("audit_created_at_idx").on(t.createdAt),
  })
);

// 📐 GRAPH EDGES
// Pairwise cosine similarity edges between content items for knowledge graph visualization
export const graphEdges = pgTable(
  "graph_edges",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sourceSlug: text("source_slug").notNull(),
    targetSlug: text("target_slug").notNull(),
    similarity: real("similarity").notNull(),
    reason: text("reason"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({
    sourceIdx: index("graph_edges_source_idx").on(t.sourceSlug),
    targetIdx: index("graph_edges_target_idx").on(t.targetSlug),
    uniquePair: unique("graph_edges_unique_pair").on(t.sourceSlug, t.targetSlug),
  })
);

// 🤖 AI CACHE
// Cache for AI responses to control costs. cache_key = sha256(prompt). TTL enforced by expiresAt.
export const aiCache = pgTable(
  "ai_cache",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    cacheKey: text("cache_key").notNull().unique(),
    response: text("response").notNull(),
    model: text("model").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({
    cacheKeyIdx: index("ai_cache_key_idx").on(t.cacheKey),
    expiresAtIdx: index("ai_cache_expires_idx").on(t.expiresAt),
  })
);

// ⚙️ SITE CONFIG
// Key-value store for site-wide configuration settings and system execution health logs
export const siteConfig = pgTable("site_config", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// 🔗 RELATIONS ────────────────────────────────────────────────────────────────
export const usersRelations = relations(users, ({ many }) => ({
  diaryEntries: many(diaryEntries),
  auditLogs: many(auditLog),
}));

export const diaryEntriesRelations = relations(diaryEntries, ({ one }) => ({
  user: one(users, { fields: [diaryEntries.userId], references: [users.id] }),
}));

// ── CONTENT EMBEDDINGS ────────────────────────────────────────────────────────
// Vector search chunks and embeddings for articles, projects, diaries, ideas
export const contentEmbeddings = pgTable(
  "content_embeddings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    contentId: text("content_id").notNull(),       // e.g. "articles/hello-this-is-my-lab"
    contentType: text("content_type").notNull(),   // "article" | "perspective" | "project" | "diary"
    chunkIndex: integer("chunk_index").notNull(),
    chunkContent: text("chunk_content").notNull(),
    embedding: vector("embedding", { dimensions: 384 }).notNull(), // 384 dims for all-MiniLM-L6-v2
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({
    contentIdIdx: index("embeddings_content_id_idx").on(t.contentId),
  })
);


// ── SCHEDULED POSTS ───────────────────────────────────────────────────────────
// Posts scheduled to be published in the future
export const scheduledPosts = pgTable(
  "scheduled_posts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sanityDocId: text("sanity_doc_id").notNull(),
    publishAt: timestamp("publish_at").notNull(),
    status: text("status").default("pending").notNull(), // 'pending' | 'published' | 'failed'
    contentType: text("content_type").notNull(), // 'article' | 'perspective'
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({
    publishAtIdx: index("scheduled_posts_publish_at_idx").on(t.publishAt),
    statusIdx: index("scheduled_posts_status_idx").on(t.status),
  })
);

// ── COLLECTIONS ───────────────────────────────────────────────────────────────
// Named content collections for grouping across content types
export const collections = pgTable("collections", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ── COLLECTION ITEMS ──────────────────────────────────────────────────────────
// Many-to-many mapping table: collections ↔ content items
export const collectionItems = pgTable(
  "collection_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    collectionId: uuid("collection_id")
      .notNull()
      .references(() => collections.id, { onDelete: "cascade" }),
    itemType: text("item_type").notNull(), // 'article' | 'perspective' | 'project' | 'diary'
    itemSlug: text("item_slug").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({
    collectionIdx: index("collection_items_col_idx").on(t.collectionId),
    itemSlugIdx: index("collection_items_slug_idx").on(t.itemSlug),
  })
);

// ── GOALS ──────────────────────────────────────────────────────────────────────
// Personal milestones and content production targets
export const goals = pgTable(
  "goals",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .references(() => authUsers.id, { onDelete: "restrict" }),
    title: text("title").notNull(),
    targetDate: timestamp("target_date"),
    isCompleted: boolean("is_completed").default(false).notNull(),
    linkedType: text("linked_type"), // 'articles' | 'projects' | 'diary'
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({
    userIdIdx: index("goals_user_id_idx").on(t.userId),
    isCompletedIdx: index("goals_completed_idx").on(t.isCompleted),
  })
);

// ── WORKSPACE DRAFTS ──────────────────────────────────────────────────────────
// Content drafts active in the writing workspace
export const workspaceDrafts = pgTable(
  "workspace_drafts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => authUsers.id, { onDelete: "restrict" }),
    title: text("title").notNull(),
    content: text("content").notNull(),
    type: text("type").notNull(), // 'article' | 'perspective' | 'free_write'
    status: text("status").default("draft").notNull(), // 'draft' | 'review' | 'ready' | 'published'
    lastSavedAt: timestamp("last_saved_at").defaultNow().notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({
    userIdIdx: index("workspace_drafts_user_idx").on(t.userId),
    typeIdx: index("workspace_drafts_type_idx").on(t.type),
    statusIdx: index("workspace_drafts_status_idx").on(t.status),
  })
);

// ── DRAFT VERSIONS ────────────────────────────────────────────────────────────
// Autosave snapshots for draft tracking (last 5 kept)
export const draftVersions = pgTable(
  "draft_versions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    draftId: uuid("draft_id")
      .notNull()
      .references(() => workspaceDrafts.id, { onDelete: "cascade" }),
    content: text("content").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({
    draftIdx: index("draft_versions_draft_idx").on(t.draftId),
  })
);


