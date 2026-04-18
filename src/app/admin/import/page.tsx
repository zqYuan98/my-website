import { redirect } from "next/navigation";
import { ImportUploadClient } from "@/components/import/import-upload-client";
import { isAdminAuthenticated } from "@/lib/auth";

export default async function AdminImportPage() {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    redirect("/admin/login");
  }

  return (
    <main className="min-h-screen px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="space-y-2">
          <p className="text-sm uppercase tracking-[0.24em] text-indigo-300">Edge Import</p>
          <h1 className="text-3xl font-semibold text-white">导入 Edge 收藏夹</h1>
          <p className="text-zinc-400">上传 HTML 后会先进入预览页，你可以检查分类建议、重复项和最终导入结果。</p>
        </div>

        <section className="rounded-[32px] border border-white/10 bg-white/6 p-6 shadow-2xl shadow-indigo-950/10">
          <ImportUploadClient />
        </section>
      </div>
    </main>
  );
}
