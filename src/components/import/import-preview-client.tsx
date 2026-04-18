"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ImportPreviewTable } from "@/components/import/import-preview-table";
import type { FinalizeImportSummary, ImportReviewData } from "@/lib/import/types";

function buildSummary(items: ImportReviewData["items"]) {
  return {
    total: items.length,
    byDecision: {
      pending: items.filter((item) => item.decision === "pending").length,
      import: items.filter((item) => item.decision === "import").length,
      skip: items.filter((item) => item.decision === "skip").length,
    },
    bySuggestionSource: {
      rule: items.filter((item) => item.suggestedBy === "rule").length,
      ai: items.filter((item) => item.suggestedBy === "ai").length,
      mixed: items.filter((item) => item.suggestedBy === "mixed").length,
    },
    duplicates: items.filter((item) => item.duplicateBookmarkId).length,
  };
}

export function ImportPreviewClient({
  initialReview,
  categories,
}: {
  initialReview: ImportReviewData;
  categories: Array<{ id: number; name: string }>;
}) {
  const router = useRouter();
  const [review, setReview] = useState(initialReview);

  async function readJson<T>(response: Response): Promise<T> {
    const data = (await response.json().catch(() => null)) as T | { error?: string } | null;
    if (!response.ok) {
      throw new Error((data as { error?: string } | null)?.error ?? "请求失败");
    }
    return data as T;
  }

  return (
    <ImportPreviewTable
      review={review}
      categories={categories}
      onItemSave={async (itemId, payload) => {
        const data = await readJson<{ item: ImportReviewData["items"][number] }>(
          await fetch(`/api/import/${review.job.id}/items/${itemId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          }),
        );
        setReview((current) => {
          const items = current.items.map((item) => (item.id === itemId ? data.item : item));
          return {
            ...current,
            items,
            summary: buildSummary(items),
          };
        });
      }}
      onReclassify={async () => {
        const data = await readJson<ImportReviewData>(await fetch(`/api/import/${review.job.id}/classify`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({}) }));
        setReview(data);
        router.refresh();
      }}
      onFinalize={async () => {
        const data = await readJson<FinalizeImportSummary>(await fetch(`/api/import/${review.job.id}/finalize`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({}) }));
        setReview((current) => ({ ...current, job: { ...current.job, status: "finalized" } }));
        router.refresh();
        return data;
      }}
    />
  );
}
