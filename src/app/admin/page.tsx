import { redirect } from "next/navigation";
import { AdminPanel } from "@/components/admin-panel";
import { getBookmarks, getCategories, initializeDatabase } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";

export default async function AdminPage() {
  initializeDatabase();
  const authed = await isAdminAuthenticated();
  if (!authed) {
    redirect("/admin/login");
  }

  const categories = getCategories();
  const bookmarks = getBookmarks({ includeHiddenCategories: true });

  return (
    <main className="min-h-screen px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="space-y-2">
          <p className="text-sm uppercase tracking-[0.24em] text-indigo-300">Admin</p>
          <h1 className="text-3xl font-semibold text-white">管理你的导航内容</h1>
          <p className="text-zinc-400">在这里维护分类、收藏项、标签和置顶顺序。</p>
        </div>
        <AdminPanel categories={categories} bookmarks={bookmarks} />
      </div>
    </main>
  );
}
