import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ImportPreviewClient } from "@/components/import/import-preview-client";
import { getCategories, initializeDatabase } from "@/lib/db";
import { buildImportReviewData } from "@/lib/import/review-data";
import { isAdminAuthenticated } from "@/lib/auth";

export default async function AdminImportPreviewPage({ params }: PageProps<"/admin/import/[jobId]">) {
  initializeDatabase();
  const authed = await isAdminAuthenticated();
  if (!authed) {
    redirect("/admin/login");
  }

  const { jobId } = await params;
  const review = buildImportReviewData(Number(jobId));
  const categories = getCategories().map((category) => ({ id: category.id, name: category.name }));

  return (
    <main className="min-h-screen px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="space-y-2">
            <p className="text-sm uppercase tracking-[0.24em] text-indigo-300">Import Preview</p>
            <h1 className="text-3xl font-semibold text-white">检查导入结果</h1>
            <p className="text-zinc-400">文件：{review.job.fileName} · 状态：{review.job.status}</p>
          </div>
          <Link href="/admin" className="inline-flex items-center gap-2 text-sm text-zinc-300 transition hover:text-white">
            <ArrowLeft className="size-4" />
            返回后台
          </Link>
        </div>

        <ImportPreviewClient initialReview={review} categories={categories} />
      </div>
    </main>
  );
}
