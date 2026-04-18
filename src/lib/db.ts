import Database from "better-sqlite3";
import { and, asc, desc, eq, inArray, like, or, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { bookmarkInputSchema, categoryInputSchema, type BookmarkInput, type CategoryInput } from "@/lib/validators";
import { getHostname, slugify } from "@/lib/utils";
import { bookmarkTags, bookmarks, categories, importItems, importJobs, tags } from "@/db/schema";

const configuredDatabaseUrl = process.env.DATABASE_URL ?? "./data/app.db";
const databasePath = configuredDatabaseUrl.startsWith("/")
  ? configuredDatabaseUrl
  : join(process.cwd(), "data", configuredDatabaseUrl.replace(/^\.\/data\//, "").replace(/^\.\//, ""));
const databaseDir = dirname(databasePath);

if (!existsSync(databaseDir)) {
  mkdirSync(databaseDir, { recursive: true });
}

const sqlite = new Database(databasePath);
sqlite.pragma("journal_mode = WAL");
const db = drizzle(sqlite);

export type BookmarkRecord = {
  id: number;
  title: string;
  url: string;
  type: "site" | "article";
  summary: string;
  note: string;
  coverImageUrl: string;
  faviconUrl: string;
  isPinned: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
  categoryId: number;
  categoryName: string;
  categoryColor: string;
  categoryIcon: string;
  hostname: string;
  tags: string[];
};

function now() {
  return new Date();
}

function normalizeTags(input: string[]) {
  return [...new Set(input.map((tag) => tag.trim()).filter(Boolean))];
}

export function initializeDatabase() {
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      color TEXT NOT NULL DEFAULT '#64748b',
      icon TEXT NOT NULL DEFAULT 'folder',
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_hidden INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000),
      updated_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
    );

    CREATE TABLE IF NOT EXISTS bookmarks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      url TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'site',
      category_id INTEGER NOT NULL,
      summary TEXT NOT NULL DEFAULT '',
      note TEXT NOT NULL DEFAULT '',
      cover_image_url TEXT NOT NULL DEFAULT '',
      favicon_url TEXT NOT NULL DEFAULT '',
      is_pinned INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000),
      updated_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000),
      FOREIGN KEY(category_id) REFERENCES categories(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS tags (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      slug TEXT NOT NULL UNIQUE
    );

    CREATE TABLE IF NOT EXISTS bookmark_tags (
      bookmark_id INTEGER NOT NULL,
      tag_id INTEGER NOT NULL,
      PRIMARY KEY (bookmark_id, tag_id),
      FOREIGN KEY(bookmark_id) REFERENCES bookmarks(id) ON DELETE CASCADE,
      FOREIGN KEY(tag_id) REFERENCES tags(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS import_jobs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      source TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'uploaded',
      file_name TEXT NOT NULL,
      total_count INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000),
      updated_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
    );

    CREATE TABLE IF NOT EXISTS import_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      job_id INTEGER NOT NULL,
      raw_title TEXT NOT NULL,
      raw_url TEXT NOT NULL,
      raw_folder_path TEXT NOT NULL DEFAULT '',
      raw_add_date TEXT,
      suggested_category_name TEXT NOT NULL DEFAULT '',
      suggested_category_id INTEGER,
      suggested_tags TEXT NOT NULL DEFAULT '[]',
      suggested_by TEXT NOT NULL DEFAULT 'rule',
      confidence INTEGER NOT NULL DEFAULT 0,
      reason TEXT NOT NULL DEFAULT '',
      duplicate_bookmark_id INTEGER,
      selected_category_id INTEGER,
      selected_tags TEXT NOT NULL DEFAULT '[]',
      decision TEXT NOT NULL DEFAULT 'pending',
      created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000),
      updated_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000),
      FOREIGN KEY(job_id) REFERENCES import_jobs(id) ON DELETE CASCADE
    );
  `);

  const existingCategory = db.select({ count: sql<number>`count(*)` }).from(categories).get();
  if ((existingCategory?.count ?? 0) > 0) {
    return;
  }

  const createdAt = now();
  const insertedCategories = [
    { name: "开发", slug: "development", color: "#6366f1", icon: "code", sortOrder: 0, isHidden: false, createdAt, updatedAt: createdAt },
    { name: "设计", slug: "design", color: "#ec4899", icon: "palette", sortOrder: 1, isHidden: false, createdAt, updatedAt: createdAt },
    { name: "资讯", slug: "news", color: "#14b8a6", icon: "newspaper", sortOrder: 2, isHidden: false, createdAt, updatedAt: createdAt },
  ];
  db.insert(categories).values(insertedCategories).run();

  const allCategories = db.select().from(categories).all();
  const categoryMap = new Map(allCategories.map((item) => [item.slug, item.id]));

  const insertedBookmarks = [
    {
      title: "GitHub",
      url: "https://github.com/",
      type: "site" as const,
      categoryId: categoryMap.get("development")!,
      summary: "代码托管、Issue 和开源项目的第一入口。",
      note: "适合放常用仓库、Stars 和待处理任务。",
      coverImageUrl: "",
      faviconUrl: "https://github.com/favicon.ico",
      isPinned: true,
      sortOrder: 0,
      createdAt,
      updatedAt: createdAt,
    },
    {
      title: "Figma",
      url: "https://www.figma.com/",
      type: "site" as const,
      categoryId: categoryMap.get("design")!,
      summary: "收纳设计灵感、界面稿和组件库。",
      note: "适合和导航站一起管理设计参考。",
      coverImageUrl: "",
      faviconUrl: "https://static.figma.com/app/icon/1/favicon.png",
      isPinned: true,
      sortOrder: 1,
      createdAt,
      updatedAt: createdAt,
    },
    {
      title: "少数派精选",
      url: "https://sspai.com/",
      type: "article" as const,
      categoryId: categoryMap.get("news")!,
      summary: "适合收藏效率工具和数字生活文章。",
      note: "后续可以把真正想读的文章单独录入。",
      coverImageUrl: "",
      faviconUrl: "https://cdn-static.sspai.com/favicon/sspai.ico",
      isPinned: false,
      sortOrder: 2,
      createdAt,
      updatedAt: createdAt,
    },
  ];
  db.insert(bookmarks).values(insertedBookmarks).run();

  const tagsToInsert = ["常用", "灵感", "阅读"];
  for (const tagName of tagsToInsert) {
    db.insert(tags).values({ name: tagName, slug: slugify(tagName) }).onConflictDoNothing().run();
  }

  const allBookmarks = db.select().from(bookmarks).all();
  const allTags = db.select().from(tags).all();
  const tagMap = new Map(allTags.map((item) => [item.name, item.id]));
  const bookmarkMap = new Map(allBookmarks.map((item) => [item.title, item.id]));

  const seedPairs: Array<[string, string]> = [
    ["GitHub", "常用"],
    ["Figma", "灵感"],
    ["少数派精选", "阅读"],
  ];

  for (const [bookmarkTitle, tagName] of seedPairs) {
    const bookmarkId = bookmarkMap.get(bookmarkTitle);
    const tagId = tagMap.get(tagName);
    if (bookmarkId && tagId) {
      db.insert(bookmarkTags).values({ bookmarkId, tagId }).onConflictDoNothing().run();
    }
  }
}

function attachTags(rows: Array<typeof bookmarks.$inferSelect & { categoryName: string; categoryColor: string; categoryIcon: string }>) {
  const ids = rows.map((row) => row.id);
  if (ids.length === 0) {
    return [] as BookmarkRecord[];
  }

  const tagRows = db
    .select({ bookmarkId: bookmarkTags.bookmarkId, tagName: tags.name })
    .from(bookmarkTags)
    .innerJoin(tags, eq(bookmarkTags.tagId, tags.id))
    .where(inArray(bookmarkTags.bookmarkId, ids))
    .all();

  const tagsByBookmark = new Map<number, string[]>();
  for (const row of tagRows) {
    const list = tagsByBookmark.get(row.bookmarkId) ?? [];
    list.push(row.tagName);
    tagsByBookmark.set(row.bookmarkId, list);
  }

  return rows.map((row) => ({
    ...row,
    hostname: getHostname(row.url),
    tags: tagsByBookmark.get(row.id) ?? [],
  }));
}

export function getCategories() {
  initializeDatabase();
  return db.select().from(categories).orderBy(asc(categories.sortOrder), asc(categories.id)).all();
}

export function getBookmarks(options?: { categoryId?: number; query?: string; includeHiddenCategories?: boolean }) {
  initializeDatabase();

  const filters = [];
  if (!options?.includeHiddenCategories) {
    filters.push(eq(categories.isHidden, false));
  }
  if (options?.categoryId) {
    filters.push(eq(bookmarks.categoryId, options.categoryId));
  }
  if (options?.query) {
    const keyword = `%${options.query.trim()}%`;
    filters.push(
      or(like(bookmarks.title, keyword), like(bookmarks.summary, keyword), like(bookmarks.note, keyword), like(bookmarks.url, keyword))!,
    );
  }

  const whereClause = filters.length === 0 ? undefined : filters.length === 1 ? filters[0] : and(...filters);
  const rows = db
    .select({
      id: bookmarks.id,
      title: bookmarks.title,
      url: bookmarks.url,
      type: bookmarks.type,
      categoryId: bookmarks.categoryId,
      summary: bookmarks.summary,
      note: bookmarks.note,
      coverImageUrl: bookmarks.coverImageUrl,
      faviconUrl: bookmarks.faviconUrl,
      isPinned: bookmarks.isPinned,
      sortOrder: bookmarks.sortOrder,
      createdAt: bookmarks.createdAt,
      updatedAt: bookmarks.updatedAt,
      categoryName: categories.name,
      categoryColor: categories.color,
      categoryIcon: categories.icon,
    })
    .from(bookmarks)
    .innerJoin(categories, eq(bookmarks.categoryId, categories.id))
    .where(whereClause)
    .orderBy(desc(bookmarks.isPinned), asc(bookmarks.sortOrder), desc(bookmarks.createdAt))
    .all();

  return attachTags(rows);
}

export function createCategory(input: CategoryInput) {
  initializeDatabase();
  const parsed = categoryInputSchema.parse(input);
  const timestamp = now();
  const result = db
    .insert(categories)
    .values({
      ...parsed,
      slug: slugify(parsed.name),
      createdAt: timestamp,
      updatedAt: timestamp,
    })
    .run();
  return result.lastInsertRowid;
}

export function updateCategory(id: number, input: Partial<CategoryInput>) {
  initializeDatabase();
  const existing = db.select().from(categories).where(eq(categories.id, id)).get();
  if (!existing) {
    throw new Error("分类不存在");
  }
  const parsed = categoryInputSchema.parse({ ...existing, ...input });
  db.update(categories)
    .set({ ...parsed, slug: slugify(parsed.name), updatedAt: now() })
    .where(eq(categories.id, id))
    .run();
}

export function deleteCategory(id: number) {
  initializeDatabase();
  db.delete(categories).where(eq(categories.id, id)).run();
}

function syncBookmarkTags(bookmarkId: number, inputTags: string[]) {
  const normalized = normalizeTags(inputTags);
  db.delete(bookmarkTags).where(eq(bookmarkTags.bookmarkId, bookmarkId)).run();

  for (const tagName of normalized) {
    const slug = slugify(tagName);
    db.insert(tags).values({ name: tagName, slug }).onConflictDoNothing().run();
    const tag = db.select().from(tags).where(eq(tags.slug, slug)).get();
    if (tag) {
      db.insert(bookmarkTags).values({ bookmarkId, tagId: tag.id }).onConflictDoNothing().run();
    }
  }
}

export function createBookmark(input: BookmarkInput) {
  initializeDatabase();
  const parsed = bookmarkInputSchema.parse(input);
  const timestamp = now();
  const result = db
    .insert(bookmarks)
    .values({
      title: parsed.title,
      url: parsed.url,
      type: parsed.type,
      categoryId: parsed.categoryId,
      summary: parsed.summary,
      note: parsed.note,
      coverImageUrl: parsed.coverImageUrl,
      faviconUrl: parsed.faviconUrl,
      isPinned: parsed.isPinned,
      sortOrder: parsed.sortOrder,
      createdAt: timestamp,
      updatedAt: timestamp,
    })
    .run();
  const bookmarkId = Number(result.lastInsertRowid);
  syncBookmarkTags(bookmarkId, parsed.tags);
  return bookmarkId;
}

export function updateBookmark(id: number, input: Partial<BookmarkInput>) {
  initializeDatabase();
  const existing = db.select().from(bookmarks).where(eq(bookmarks.id, id)).get();
  if (!existing) {
    throw new Error("收藏项不存在");
  }

  const currentTags = db
    .select({ name: tags.name })
    .from(bookmarkTags)
    .innerJoin(tags, eq(bookmarkTags.tagId, tags.id))
    .where(eq(bookmarkTags.bookmarkId, id))
    .all()
    .map((item) => item.name);

  const parsed = bookmarkInputSchema.parse({ ...existing, ...input, tags: input.tags ?? currentTags });
  db.update(bookmarks)
    .set({
      title: parsed.title,
      url: parsed.url,
      type: parsed.type,
      categoryId: parsed.categoryId,
      summary: parsed.summary,
      note: parsed.note,
      coverImageUrl: parsed.coverImageUrl,
      faviconUrl: parsed.faviconUrl,
      isPinned: parsed.isPinned,
      sortOrder: parsed.sortOrder,
      updatedAt: now(),
    })
    .where(eq(bookmarks.id, id))
    .run();
  syncBookmarkTags(id, parsed.tags);
}

export function deleteBookmark(id: number) {
  initializeDatabase();
  db.delete(bookmarks).where(eq(bookmarks.id, id)).run();
}

export type CreateImportJobInput = {
  source: "edge_html";
  fileName: string;
  totalCount: number;
};

export type CreateImportItemInput = {
  jobId: number;
  rawTitle: string;
  rawUrl: string;
  rawFolderPath?: string;
  rawAddDate?: string;
  suggestedCategoryName?: string;
  suggestedCategoryId?: number | null;
  suggestedTags?: string;
  suggestedBy?: "rule" | "ai" | "mixed";
  confidence?: number;
  reason?: string;
  duplicateBookmarkId?: number | null;
  selectedCategoryId?: number | null;
  selectedTags?: string;
  decision?: "pending" | "import" | "skip";
};

export function createImportJob(input: CreateImportJobInput) {
  initializeDatabase();
  const timestamp = now();
  const result = db
    .insert(importJobs)
    .values({
      source: input.source,
      status: "uploaded",
      fileName: input.fileName,
      totalCount: input.totalCount,
      createdAt: timestamp,
      updatedAt: timestamp,
    })
    .run();
  return Number(result.lastInsertRowid);
}

export function createImportItems(items: CreateImportItemInput[]) {
  initializeDatabase();
  if (items.length === 0) {
    return;
  }

  const timestamp = now();
  db.insert(importItems)
    .values(
      items.map((item) => ({
        jobId: item.jobId,
        rawTitle: item.rawTitle,
        rawUrl: item.rawUrl,
        rawFolderPath: item.rawFolderPath ?? "",
        rawAddDate: item.rawAddDate ?? null,
        suggestedCategoryName: item.suggestedCategoryName ?? "",
        suggestedCategoryId: item.suggestedCategoryId ?? null,
        suggestedTags: item.suggestedTags ?? "[]",
        suggestedBy: item.suggestedBy ?? "rule",
        confidence: item.confidence ?? 0,
        reason: item.reason ?? "",
        duplicateBookmarkId: item.duplicateBookmarkId ?? null,
        selectedCategoryId: item.selectedCategoryId ?? null,
        selectedTags: item.selectedTags ?? "[]",
        decision: item.decision ?? "pending",
        createdAt: timestamp,
        updatedAt: timestamp,
      })),
    )
    .run();
}

export function getImportJob(id: number) {
  initializeDatabase();
  return db.select().from(importJobs).where(eq(importJobs.id, id)).get() ?? null;
}

export function getImportItemsByJobId(jobId: number) {
  initializeDatabase();
  return db.select().from(importItems).where(eq(importItems.jobId, jobId)).orderBy(asc(importItems.id)).all();
}

export function getImportItem(id: number) {
  initializeDatabase();
  return db.select().from(importItems).where(eq(importItems.id, id)).get() ?? null;
}

export function updateImportItem(id: number, input: Partial<CreateImportItemInput>) {
  initializeDatabase();
  db.update(importItems)
    .set({
      rawTitle: input.rawTitle,
      rawUrl: input.rawUrl,
      rawFolderPath: input.rawFolderPath,
      rawAddDate: input.rawAddDate,
      suggestedCategoryName: input.suggestedCategoryName,
      suggestedCategoryId: input.suggestedCategoryId ?? undefined,
      suggestedTags: input.suggestedTags,
      suggestedBy: input.suggestedBy,
      confidence: input.confidence,
      reason: input.reason,
      duplicateBookmarkId: input.duplicateBookmarkId ?? undefined,
      selectedCategoryId: input.selectedCategoryId ?? undefined,
      selectedTags: input.selectedTags,
      decision: input.decision,
      updatedAt: now(),
    })
    .where(eq(importItems.id, id))
    .run();
}

export function updateImportJobStatus(id: number, status: "uploaded" | "classified" | "reviewing" | "finalized" | "failed") {
  initializeDatabase();
  db.update(importJobs).set({ status, updatedAt: now() }).where(eq(importJobs.id, id)).run();
}

export function findBookmarkByUrl(url: string) {
  initializeDatabase();
  return db.select().from(bookmarks).where(eq(bookmarks.url, url)).get() ?? null;
}

export function getBookmarkById(id: number) {
  initializeDatabase();
  return db.select().from(bookmarks).where(eq(bookmarks.id, id)).get() ?? null;
}

export function getTagBySlug(slug: string) {
  initializeDatabase();
  return db.select().from(tags).where(eq(tags.slug, slug)).get() ?? null;
}

export function getDb() {
  initializeDatabase();
  return db;
}

export function getSqlite() {
  initializeDatabase();
  return sqlite;
}
