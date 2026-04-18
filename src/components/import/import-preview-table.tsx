"use client";

import { useMemo, useState } from "react";
import { RefreshCcw, Wand2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FinalizeSummary } from "@/components/import/finalize-summary";
import { ImportFilters, type ImportFilterState } from "@/components/import/import-filters";
import { ImportItemEditor } from "@/components/import/import-item-editor";
import type { FinalizeImportSummary, ImportReviewData } from "@/lib/import/types";

const defaultFilters: ImportFilterState = {
  source: "all",
  decision: "all",
  duplicatesOnly: false,
};

export function ImportPreviewTable({
  review,
  categories,
  onItemSave,
  onReclassify,
  onFinalize,
}: {
  review: ImportReviewData;
  categories: Array<{ id: number; name: string }>;
  onItemSave: (itemId: number, payload: { selectedCategoryId: number | null; selectedTags: string[]; decision: "pending" | "import" | "skip" }) => Promise<void>;
  onReclassify: () => Promise<void>;
  onFinalize: () => Promise<FinalizeImportSummary>;
}) {
  const [filters, setFilters] = useState(defaultFilters);
  const [savingAny, setSavingAny] = useState(false);
  const [reclassifying, setReclassifying] = useState(false);
  const [finalizing, setFinalizing] = useState(false);
  const [finalizeSummary, setFinalizeSummary] = useState<FinalizeImportSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  const visibleItems = useMemo(() => {
    return review.items.filter((item) => {
      if (filters.source !== "all" && item.suggestedBy !== filters.source) {
        return false;
      }
      if (filters.decision !== "all" && item.decision !== filters.decision) {
        return false;
      }
      if (filters.duplicatesOnly && !item.duplicateBookmarkId) {
        return false;
      }
      return true;
    });
  }, [filters, review.items]);

  async function handleSave(itemId: number, payload: { selectedCategoryId: number | null; selectedTags: string[]; decision: "pending" | "import" | "skip" }) {
    setSavingAny(true);
    setError(null);
    try {
      await onItemSave(itemId, payload);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "保存导入项失败");
    } finally {
      setSavingAny(false);
    }
  }

  async function handleReclassify() {
    setReclassifying(true);
    setError(null);
    try {
      await onReclassify();
    } catch (reclassifyError) {
      setError(reclassifyError instanceof Error ? reclassifyError.message : "重新分类失败");
    } finally {
      setReclassifying(false);
    }
  }

  async function handleFinalize() {
    setFinalizing(true);
    setError(null);
    try {
      setFinalizeSummary(await onFinalize());
    } catch (finalizeError) {
      setError(finalizeError instanceof Error ? finalizeError.message : "确认导入失败");
    } finally {
      setFinalizing(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 xl:grid-cols-[1fr_auto] xl:items-start">
        <div className="grid gap-3 md:grid-cols-4">
          <div className="rounded-[28px] border border-white/10 bg-white/6 p-4">
            <div className="text-sm text-zinc-400">总记录</div>
            <div className="mt-2 text-2xl font-semibold text-white">{review.summary.total}</div>
          </div>
          <div className="rounded-[28px] border border-white/10 bg-white/6 p-4">
            <div className="text-sm text-zinc-400">待确认</div>
            <div className="mt-2 text-2xl font-semibold text-white">{review.summary.byDecision.pending}</div>
          </div>
          <div className="rounded-[28px] border border-white/10 bg-white/6 p-4">
            <div className="text-sm text-zinc-400">导入</div>
            <div className="mt-2 text-2xl font-semibold text-white">{review.summary.byDecision.import}</div>
          </div>
          <div className="rounded-[28px] border border-white/10 bg-white/6 p-4">
            <div className="text-sm text-zinc-400">重复 URL</div>
            <div className="mt-2 text-2xl font-semibold text-white">{review.summary.duplicates}</div>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <Button type="button" variant="secondary" onClick={handleReclassify} disabled={reclassifying || finalizing}>
            <RefreshCcw className="size-4" />
            {reclassifying ? "重新分类中..." : "重新分类"}
          </Button>
          <Button type="button" onClick={handleFinalize} disabled={finalizing || finalizeSummary !== null}>
            <Wand2 className="size-4" />
            {finalizing ? "确认中..." : "确认导入全部"}
          </Button>
        </div>
      </div>

      {finalizeSummary ? <FinalizeSummary summary={finalizeSummary} /> : null}
      {error ? <p className="text-sm text-rose-300">{error}</p> : null}

      <ImportFilters value={filters} onChange={setFilters} />

      <div className="space-y-4">
        {visibleItems.map((item) => (
          <div key={item.id} className="rounded-[32px] border border-white/10 bg-white/6 p-5">
            <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-start xl:justify-between">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-lg font-semibold text-white">{item.rawTitle}</h3>
                  <Badge>{item.suggestedCategoryName || "未给出分类"}</Badge>
                  <Badge>{item.suggestedBy.toUpperCase()}</Badge>
                  <Badge>置信度 {item.confidence}</Badge>
                  <Badge>{item.decision === "import" ? "导入" : item.decision === "skip" ? "跳过" : "待确认"}</Badge>
                  {item.duplicateBookmarkId ? <Badge className="border-amber-400/20 bg-amber-500/10 text-amber-200">重复 URL</Badge> : null}
                </div>
                <a href={item.rawUrl} target="_blank" rel="noreferrer" className="block text-sm text-indigo-300 hover:text-indigo-200">
                  {item.rawUrl}
                </a>
                <div className="flex flex-wrap gap-2 text-sm text-zinc-400">
                  <span>原始文件夹：{item.rawFolderPath || "未提供"}</span>
                  <span>建议标签：{item.suggestedTags.join("、") || "无"}</span>
                </div>
                <p className="text-sm text-zinc-300">{item.reason || "暂无建议原因"}</p>
              </div>
            </div>

            <ImportItemEditor
              item={item}
              categories={categories}
              disabled={finalizeSummary !== null || finalizing || savingAny || reclassifying}
              onSave={(payload) => handleSave(item.id, payload)}
            />
          </div>
        ))}

        {visibleItems.length === 0 ? (
          <div className="rounded-[28px] border border-dashed border-white/12 bg-white/4 p-10 text-center text-zinc-400">
            当前筛选条件下没有导入记录。
          </div>
        ) : null}
      </div>
    </div>
  );
}
