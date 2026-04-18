"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Download, FolderPlus, LogOut, Pencil, Plus, Trash2 } from "lucide-react";
import type { BookmarkRecord } from "@/lib/db";
import { BookmarkForm } from "@/components/bookmark-form";
import { CategoryForm } from "@/components/category-form";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SearchBar } from "@/components/search-bar";
import { useRouter } from "next/navigation";

export function AdminPanel({
  categories,
  bookmarks,
}: {
  categories: Array<{ id: number; name: string; color: string; icon: string; sortOrder: number; isHidden: boolean }>;
  bookmarks: BookmarkRecord[];
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [editingBookmark, setEditingBookmark] = useState<BookmarkRecord | null>(null);
  const [editingCategory, setEditingCategory] = useState<(typeof categories)[number] | null>(null);

  const visibleBookmarks = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    if (!keyword) {
      return bookmarks;
    }
    return bookmarks.filter((bookmark) =>
      [bookmark.title, bookmark.summary, bookmark.note, bookmark.url, bookmark.categoryName, ...bookmark.tags]
        .join(" ")
        .toLowerCase()
        .includes(keyword),
    );
  }, [bookmarks, query]);

  async function deleteBookmark(id: number) {
    const confirmed = window.confirm("确认删除这个收藏项吗？");
    if (!confirmed) {
      return;
    }
    await fetch(`/api/bookmarks/${id}`, { method: "DELETE" });
    router.refresh();
  }

  async function deleteCategory(id: number) {
    const confirmed = window.confirm("删除分类会连同该分类下的收藏一起删除，确认继续吗？");
    if (!confirmed) {
      return;
    }
    await fetch(`/api/categories/${id}`, { method: "DELETE" });
    router.refresh();
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <div className="grid gap-8 xl:grid-cols-[320px_minmax(0,1fr)]">
      <aside className="rounded-[32px] border border-white/10 bg-white/6 p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-white">分类管理</h2>
            <p className="text-sm text-zinc-400">维护首页展示分组</p>
          </div>
          <Dialog>
            <DialogTrigger asChild>
              <Button size="icon" variant="secondary">
                <FolderPlus className="size-4" />
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>新增分类</DialogTitle>
                <DialogDescription>设置颜色、排序和是否在首页隐藏。</DialogDescription>
              </DialogHeader>
              <CategoryForm onSaved={() => router.refresh()} />
            </DialogContent>
          </Dialog>
        </div>

        <div className="space-y-3">
          {categories.map((category) => (
            <div key={category.id} className="rounded-3xl border border-white/8 bg-black/10 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="size-3 rounded-full" style={{ backgroundColor: category.color }} />
                    <h3 className="font-medium text-white">{category.name}</h3>
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs text-zinc-400">
                    <Badge>{category.icon}</Badge>
                    <Badge>排序 {category.sortOrder}</Badge>
                    {category.isHidden ? <Badge>已隐藏</Badge> : null}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Dialog open={editingCategory?.id === category.id} onOpenChange={(open) => setEditingCategory(open ? category : null)}>
                    <DialogTrigger asChild>
                      <Button size="icon" variant="ghost">
                        <Pencil className="size-4" />
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>编辑分类</DialogTitle>
                        <DialogDescription>调整名称、颜色和首页显示状态。</DialogDescription>
                      </DialogHeader>
                      <CategoryForm initialValues={category} onSaved={() => { setEditingCategory(null); router.refresh(); }} />
                    </DialogContent>
                  </Dialog>
                  <Button size="icon" variant="ghost" onClick={() => deleteCategory(category.id)}>
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </aside>

      <section className="rounded-[32px] border border-white/10 bg-white/6 p-5">
        <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-white">收藏管理</h2>
            <p className="text-sm text-zinc-400">维护网站、文章、置顶和标签信息</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/admin/import">
              <Button variant="secondary">
                <Download className="size-4" />
                导入 Edge 收藏夹
              </Button>
            </Link>
            <Button variant="ghost" onClick={logout}>
              <LogOut className="size-4" />
              退出管理
            </Button>
            <Dialog>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="size-4" />
                  新增收藏
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>新增收藏项</DialogTitle>
                  <DialogDescription>可先快速录入链接，再慢慢补摘要和备注。</DialogDescription>
                </DialogHeader>
                <BookmarkForm categories={categories} onSaved={() => router.refresh()} />
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <div className="mb-6">
          <SearchBar value={query} onChange={setQuery} />
        </div>

        <div className="space-y-3">
          {visibleBookmarks.map((bookmark) => (
            <div key={bookmark.id} className="rounded-3xl border border-white/8 bg-black/10 p-4">
              <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-semibold text-white">{bookmark.title}</h3>
                    <Badge>{bookmark.type === "article" ? "文章" : "网站"}</Badge>
                    <Badge style={{ backgroundColor: `${bookmark.categoryColor}26` }}>{bookmark.categoryName}</Badge>
                    {bookmark.isPinned ? <Badge>置顶</Badge> : null}
                  </div>
                  <a href={bookmark.url} target="_blank" rel="noreferrer" className="block text-sm text-indigo-300 hover:text-indigo-200">
                    {bookmark.url}
                  </a>
                  <p className="text-sm text-zinc-300">{bookmark.summary || "暂无摘要"}</p>
                  {bookmark.tags.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {bookmark.tags.map((tag) => (
                        <Badge key={tag}>{tag}</Badge>
                      ))}
                    </div>
                  ) : null}
                </div>
                <div className="flex shrink-0 gap-2">
                  <Dialog open={editingBookmark?.id === bookmark.id} onOpenChange={(open) => setEditingBookmark(open ? bookmark : null)}>
                    <DialogTrigger asChild>
                      <Button variant="ghost">
                        <Pencil className="size-4" />
                        编辑
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>编辑收藏项</DialogTitle>
                        <DialogDescription>调整展示信息、分类、标签和置顶状态。</DialogDescription>
                      </DialogHeader>
                      <BookmarkForm
                        categories={categories}
                        initialValues={{ ...bookmark, tags: bookmark.tags }}
                        onSaved={() => { setEditingBookmark(null); router.refresh(); }}
                      />
                    </DialogContent>
                  </Dialog>
                  <Button variant="ghost" onClick={() => deleteBookmark(bookmark.id)}>
                    <Trash2 className="size-4" />
                    删除
                  </Button>
                </div>
              </div>
            </div>
          ))}

          {visibleBookmarks.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-white/10 bg-black/10 p-10 text-center text-zinc-400">
              当前没有匹配的收藏内容。
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
