import { integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

export const categories = sqliteTable("categories", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  color: text("color").notNull().default("#64748b"),
  icon: text("icon").notNull().default("folder"),
  sortOrder: integer("sort_order").notNull().default(0),
  isHidden: integer("is_hidden", { mode: "boolean" }).notNull().default(false),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().default(sql`(unixepoch() * 1000)`),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().default(sql`(unixepoch() * 1000)`),
});

export const bookmarks = sqliteTable("bookmarks", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  url: text("url").notNull(),
  type: text("type", { enum: ["site", "article"] }).notNull().default("site"),
  categoryId: integer("category_id").notNull().references(() => categories.id, { onDelete: "cascade" }),
  summary: text("summary").notNull().default(""),
  note: text("note").notNull().default(""),
  coverImageUrl: text("cover_image_url").notNull().default(""),
  faviconUrl: text("favicon_url").notNull().default(""),
  isPinned: integer("is_pinned", { mode: "boolean" }).notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().default(sql`(unixepoch() * 1000)`),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().default(sql`(unixepoch() * 1000)`),
});

export const tags = sqliteTable("tags", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull().unique(),
  slug: text("slug").notNull().unique(),
});

export const bookmarkTags = sqliteTable(
  "bookmark_tags",
  {
    bookmarkId: integer("bookmark_id").notNull().references(() => bookmarks.id, { onDelete: "cascade" }),
    tagId: integer("tag_id").notNull().references(() => tags.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.bookmarkId, table.tagId] })],
);

export const importJobs = sqliteTable("import_jobs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  source: text("source", { enum: ["edge_html"] }).notNull(),
  status: text("status", { enum: ["uploaded", "classified", "reviewing", "finalized", "failed"] })
    .notNull()
    .default("uploaded"),
  fileName: text("file_name").notNull(),
  totalCount: integer("total_count").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().default(sql`(unixepoch() * 1000)`),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().default(sql`(unixepoch() * 1000)`),
});

export const importItems = sqliteTable("import_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  jobId: integer("job_id").notNull().references(() => importJobs.id, { onDelete: "cascade" }),
  rawTitle: text("raw_title").notNull(),
  rawUrl: text("raw_url").notNull(),
  rawFolderPath: text("raw_folder_path").notNull().default(""),
  rawAddDate: text("raw_add_date"),
  suggestedCategoryName: text("suggested_category_name").notNull().default(""),
  suggestedCategoryId: integer("suggested_category_id"),
  suggestedTags: text("suggested_tags").notNull().default("[]"),
  suggestedBy: text("suggested_by", { enum: ["rule", "ai", "mixed"] }).notNull().default("rule"),
  confidence: integer("confidence").notNull().default(0),
  reason: text("reason").notNull().default(""),
  duplicateBookmarkId: integer("duplicate_bookmark_id"),
  selectedCategoryId: integer("selected_category_id"),
  selectedTags: text("selected_tags").notNull().default("[]"),
  decision: text("decision", { enum: ["pending", "import", "skip"] }).notNull().default("pending"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().default(sql`(unixepoch() * 1000)`),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().default(sql`(unixepoch() * 1000)`),
});

export type Category = typeof categories.$inferSelect;
export type Bookmark = typeof bookmarks.$inferSelect;
export type Tag = typeof tags.$inferSelect;
export type ImportJob = typeof importJobs.$inferSelect;
export type ImportItem = typeof importItems.$inferSelect;
