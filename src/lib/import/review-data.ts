import { getImportItemsByJobId, getImportJob } from "@/lib/db";
import type { ImportReviewData } from "@/lib/import/types";

function parseJsonArray(value: string) {
  try {
    const parsed = JSON.parse(value || "[]");
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

export function buildImportReviewData(jobId: number): ImportReviewData {
  const job = getImportJob(jobId);
  if (!job) {
    throw new Error("导入任务不存在");
  }

  const items = getImportItemsByJobId(jobId).map((item) => ({
    ...item,
    suggestedTags: parseJsonArray(item.suggestedTags),
    selectedTags: parseJsonArray(item.selectedTags),
  }));

  const summary = {
    total: items.length,
    byDecision: { pending: 0, import: 0, skip: 0 },
    bySuggestionSource: { rule: 0, ai: 0, mixed: 0 },
    duplicates: 0,
  };

  for (const item of items) {
    summary.byDecision[item.decision] += 1;
    summary.bySuggestionSource[item.suggestedBy] += 1;
    if (item.duplicateBookmarkId) {
      summary.duplicates += 1;
    }
  }

  return { job, items, summary };
}
