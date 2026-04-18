import { createBookmark, getImportItemsByJobId, getImportJob, updateImportJobStatus } from "@/lib/db";
import type { FinalizeImportSummary } from "@/lib/import/types";

export function finalizeImportJob(jobId: number): FinalizeImportSummary {
  const job = getImportJob(jobId);
  if (!job) {
    throw new Error("导入任务不存在");
  }

  const items = getImportItemsByJobId(jobId);
  if (items.length === 0) {
    throw new Error("导入任务没有可确认的记录");
  }

  let imported = 0;
  let skipped = 0;
  let duplicates = 0;

  for (const item of items) {
    if (item.decision !== "import") {
      skipped += 1;
      continue;
    }

    if (item.duplicateBookmarkId) {
      duplicates += 1;
      skipped += 1;
      continue;
    }

    if (!item.selectedCategoryId) {
      skipped += 1;
      continue;
    }

    const selectedTags = JSON.parse(item.selectedTags || "[]") as string[];
    createBookmark({
      title: item.rawTitle,
      url: item.rawUrl,
      type: "site",
      categoryId: item.selectedCategoryId,
      summary: "",
      note: "",
      coverImageUrl: "",
      faviconUrl: "",
      tags: selectedTags,
      isPinned: false,
      sortOrder: 0,
    });
    imported += 1;
  }

  updateImportJobStatus(jobId, "finalized");

  return { imported, skipped, duplicates };
}
