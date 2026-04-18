"use client";

import { useMemo, useState } from "react";
import type { BookmarkRecord } from "@/lib/db";
import { BookmarkCard } from "@/components/bookmark-card";
import { CategoryNav } from "@/components/category-nav";
import { SearchBar } from "@/components/search-bar";

export function BookmarkGrid({
  categories,
  bookmarks,
}: {
  categories: Array<{ id: number; name: string; color: string }>;
  bookmarks: BookmarkRecord[];
}) {
  const [query, setQuery] = useState("");
  const [categoryId, setCategoryId] = useState<number | null>(null);

  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return bookmarks.filter((bookmark) => {
      const categoryMatch = categoryId === null || bookmark.categoryId === categoryId;
      const queryMatch =
        keyword.length === 0 ||
        [bookmark.title, bookmark.summary, bookmark.note, bookmark.url, bookmark.hostname, ...bookmark.tags]
          .join(" ")
          .toLowerCase()
          .includes(keyword);
      return categoryMatch && queryMatch;
    });
  }, [bookmarks, categoryId, query]);

  const pinned = filtered.filter((bookmark) => bookmark.isPinned);
  const regular = filtered.filter((bookmark) => !bookmark.isPinned);

  return (
    <div className="space-y-8">
      <div className="grid gap-4 lg:grid-cols-[1.2fr_auto] lg:items-center">
        <SearchBar value={query} onChange={setQuery} />
        <div className="text-sm text-zinc-400">共 {filtered.length} 条内容</div>
      </div>

      <CategoryNav categories={categories} activeCategoryId={categoryId} onChange={setCategoryId} />

      {pinned.length > 0 ? (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white">置顶</h2>
            <span className="text-sm text-zinc-500">优先展示最常用入口</span>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {pinned.map((bookmark) => (
              <BookmarkCard key={bookmark.id} bookmark={bookmark} />
            ))}
          </div>
        </section>
      ) : null}

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">全部内容</h2>
          <span className="text-sm text-zinc-500">网站与文章统一收纳</span>
        </div>
        {filtered.length === 0 ? (
          <div className="rounded-[28px] border border-dashed border-white/12 bg-white/4 p-10 text-center text-zinc-400">
            没有匹配内容，试试切换分类或缩短搜索关键词。
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {regular.map((bookmark) => (
              <BookmarkCard key={bookmark.id} bookmark={bookmark} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
