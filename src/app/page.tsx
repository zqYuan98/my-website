import Link from "next/link";
import { ArrowRight, FolderKanban, Sparkles } from "lucide-react";
import { BookmarkGrid } from "@/components/bookmark-grid";
import { ThemeToggle } from "@/components/theme-toggle";
import { getBookmarks, getCategories, initializeDatabase } from "@/lib/db";

export default function Home() {
  initializeDatabase();
  const categories = getCategories().filter((category) => !category.isHidden);
  const bookmarks = getBookmarks();

  return (
    <main className="min-h-screen px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-8">
        <section className="overflow-hidden rounded-[36px] border border-white/10 bg-white/6 p-6 shadow-2xl shadow-indigo-950/10 backdrop-blur xl:p-8">
          <div className="flex flex-col gap-8 xl:flex-row xl:items-end xl:justify-between">
            <div className="max-w-3xl space-y-5">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/20 bg-indigo-500/10 px-4 py-2 text-sm text-indigo-200">
                <Sparkles className="size-4" />
                替代 Edge 收藏夹的个人导航站
              </div>
              <div className="space-y-3">
                <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-5xl">把零散收藏整理成真正顺手的首页。</h1>
                <p className="max-w-2xl text-base leading-7 text-zinc-300 sm:text-lg">
                  统一管理网站、文章、灵感和常用工具，支持分类、标签、置顶和摘要备注；既适合自己高频打开，也适合少量共享给家人或同事。
                </p>
              </div>
              <div className="flex flex-wrap gap-3 text-sm text-zinc-300">
                <div className="rounded-full border border-white/10 bg-black/10 px-4 py-2">{categories.length} 个分类</div>
                <div className="rounded-full border border-white/10 bg-black/10 px-4 py-2">{bookmarks.length} 条导航内容</div>
                <div className="rounded-full border border-white/10 bg-black/10 px-4 py-2">深色优先界面</div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <ThemeToggle />
              <Link
                href="/admin"
                className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-medium text-slate-950 transition hover:bg-zinc-100"
              >
                进入管理后台
                <ArrowRight className="size-4" />
              </Link>
            </div>
          </div>
        </section>

        <section className="grid gap-4 lg:grid-cols-3">
          <div className="rounded-[32px] border border-white/10 bg-white/6 p-5">
            <div className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-200">
              <FolderKanban className="size-5" />
            </div>
            <h2 className="mb-2 text-lg font-semibold text-white">分类与标签统一管理</h2>
            <p className="text-sm leading-6 text-zinc-400">把“网站”和“文章”放进同一套分类体系，不再混在浏览器书签树里。</p>
          </div>
          <div className="rounded-[32px] border border-white/10 bg-white/6 p-5">
            <div className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-200">
              <Sparkles className="size-5" />
            </div>
            <h2 className="mb-2 text-lg font-semibold text-white">快速录入，也能补充细节</h2>
            <p className="text-sm leading-6 text-zinc-400">先保存链接，之后再补摘要、备注、封面图和置顶状态，不打断收藏节奏。</p>
          </div>
          <div className="rounded-[32px] border border-white/10 bg-white/6 p-5">
            <div className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-pink-500/15 text-pink-200">
              <ArrowRight className="size-5" />
            </div>
            <h2 className="mb-2 text-lg font-semibold text-white">适合 VPS 长期部署</h2>
            <p className="text-sm leading-6 text-zinc-400">单项目 + SQLite + Docker，部署链路简单，后续再补 Edge 导入也不晚。</p>
          </div>
        </section>

        <BookmarkGrid
          categories={categories.map((category) => ({ id: category.id, name: category.name, color: category.color }))}
          bookmarks={bookmarks}
        />
      </div>
    </main>
  );
}
