import { getCategories, getImportItemsByJobId, updateImportItem, updateImportJobStatus } from "@/lib/db";
import { getAiProvider } from "@/lib/import/ai-provider";
import { buildImportReviewData } from "@/lib/import/review-data";
import { classifyByRules } from "@/lib/import/rule-classifier";

export async function reclassifyImportJob(jobId: number) {
  const categoryRecords = getCategories();
  const categoryNames = categoryRecords.map((category) => category.name);
  const categoryIds = new Map(categoryRecords.map((category) => [category.name, category.id]));
  const items = getImportItemsByJobId(jobId);

  if (items.length === 0) {
    throw new Error("导入任务没有可确认的记录");
  }

  for (const item of items) {
    const suggestion = classifyByRules(
      {
        title: item.rawTitle,
        url: item.rawUrl,
        folderPath: item.rawFolderPath ? item.rawFolderPath.split(" / ").filter(Boolean) : [],
        folderPathText: item.rawFolderPath ?? "",
      },
      categoryNames,
    );

    const selectedCategoryId = suggestion.suggestedCategoryName ? (categoryIds.get(suggestion.suggestedCategoryName) ?? null) : null;
    const selectedTags = suggestion.suggestedTags;
    const decision = item.duplicateBookmarkId ? "skip" : selectedCategoryId ? "import" : "pending";

    updateImportItem(item.id, {
      suggestedCategoryName: suggestion.suggestedCategoryName,
      suggestedCategoryId: selectedCategoryId,
      suggestedTags: JSON.stringify(suggestion.suggestedTags),
      suggestedBy: suggestion.suggestedBy,
      confidence: suggestion.confidence,
      reason: suggestion.reason,
      selectedCategoryId,
      selectedTags: JSON.stringify(selectedTags),
      decision,
    });
  }

  const provider = getAiProvider();
  const refreshedItems = getImportItemsByJobId(jobId);
  const pendingAi = refreshedItems
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => item.decision === "pending")
    .map(({ item, index }) => ({
      index,
      title: item.rawTitle,
      url: item.rawUrl,
      folderPath: item.rawFolderPath ? item.rawFolderPath.split(" / ").filter(Boolean) : [],
      folderPathText: item.rawFolderPath ?? "",
    }));

  if (provider && pendingAi.length > 0) {
    const suggestions = await provider.classify(pendingAi, categoryNames);
    const currentItems = getImportItemsByJobId(jobId);

    for (const [index, suggestion] of suggestions.entries()) {
      const target = currentItems[pendingAi[index]?.index ?? -1];
      if (!target) {
        continue;
      }

      const selectedCategoryId = suggestion.suggestedCategoryName ? (categoryIds.get(suggestion.suggestedCategoryName) ?? null) : null;
      updateImportItem(target.id, {
        suggestedCategoryName: suggestion.suggestedCategoryName,
        suggestedCategoryId: selectedCategoryId,
        suggestedTags: JSON.stringify(suggestion.suggestedTags),
        suggestedBy: target.suggestedCategoryName ? "mixed" : "ai",
        confidence: suggestion.confidence,
        reason: suggestion.reason,
        selectedCategoryId,
        selectedTags: JSON.stringify(suggestion.suggestedTags),
        decision: target.duplicateBookmarkId ? "skip" : selectedCategoryId ? "import" : "pending",
      });
    }
  }

  updateImportJobStatus(jobId, "reviewing");
  return buildImportReviewData(jobId);
}
