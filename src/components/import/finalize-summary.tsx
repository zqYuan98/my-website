import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import type { FinalizeImportSummary } from "@/lib/import/types";

export function FinalizeSummary({ summary }: { summary: FinalizeImportSummary }) {
  return (
    <div className="rounded-[28px] border border-emerald-400/20 bg-emerald-500/10 p-5 text-emerald-50">
      <div className="flex items-start gap-3">
        <CheckCircle2 className="mt-0.5 size-5 text-emerald-300" />
        <div className="space-y-3">
          <div>
            <h3 className="text-lg font-semibold">导入已完成</h3>
            <p className="text-sm text-emerald-100/80">已导入 {summary.imported} 条</p>
          </div>
          <div className="flex flex-wrap gap-3 text-sm text-emerald-100/80">
            <span>跳过 {summary.skipped} 条</span>
            <span>重复 {summary.duplicates} 条</span>
          </div>
          <Link href="/admin" className="inline-flex items-center rounded-full border border-emerald-200/20 px-4 py-2 text-sm font-medium text-emerald-50 transition hover:bg-emerald-500/10">
            返回管理后台
          </Link>
        </div>
      </div>
    </div>
  );
}
