import {
  createImportItems,
  createImportJob,
  findBookmarkByUrl,
  getCategories,
  getImportItemsByJobId,
  updateImportItem,
  updateImportJobStatus,
  type CreateImportItemInput,
} from "@/lib/db";
import { getAiProvider } from "@/lib/import/ai-provider";
import { parseEdgeBookmarksHtml } from "@/lib/import/edge-parser";
import { classifyByRules } from "@/lib/import/rule-classifier";

export type CreateImportFromEdgeHtmlInput = {
  fileName: string;
  html: string;
};

export type CreateImportFromEdgeHtmlResult = {
  jobId: number;
  totalCount: number;
};

export async function createImportFromEdgeHtml(input: CreateImportFromEdgeHtmlInput): Promise<CreateImportFromEdgeHtmlResult> {
  const parsedItems = parseEdgeBookmarksHtml(input.html);
  if (parsedItems.length === 0) {
    throw new Error("未解析到可导入的收藏项");
  }

  const categories = getCategories();
  const categoryNames = categories.map((category) => category.name);
  const categoryIds = new Map(categories.map((category) => [category.name, category.id]));

  const jobId = createImportJob({
    source: "edge_html",
    fileName: input.fileName,
    totalCount: parsedItems.length,
  });

  const persistedItems: Array<CreateImportItemInput & { needsAi: boolean }> = parsedItems.map((item) => {
    const suggestion = classifyByRules(item, categoryNames);
    const duplicateBookmark = findBookmarkByUrl(item.url);
    const selectedCategoryId = suggestion.suggestedCategoryName ? (categoryIds.get(suggestion.suggestedCategoryName) ?? null) : null;
    const selectedTags = suggestion.suggestedTags;
    const decision = duplicateBookmark?.id ? "skip" : selectedCategoryId && !suggestion.needsAi ? "import" : "pending";

    return {
      jobId,
      rawTitle: item.title,
      rawUrl: item.url,
      rawFolderPath: item.folderPathText,
      rawAddDate: item.addDate,
      suggestedCategoryName: suggestion.suggestedCategoryName,
      suggestedCategoryId: selectedCategoryId,
      suggestedTags: JSON.stringify(suggestion.suggestedTags),
      suggestedBy: suggestion.suggestedBy,
      confidence: suggestion.confidence,
      reason: suggestion.reason,
      duplicateBookmarkId: duplicateBookmark?.id ?? null,
      selectedCategoryId,
      selectedTags: JSON.stringify(selectedTags),
      decision,
      needsAi: suggestion.needsAi,
    };
  });

  createImportItems(
    persistedItems.map(({ needsAi, ...item }) => {
      void needsAi;
      return item;
    }),
  );

  updateImportJobStatus(jobId, "classified");

  const aiCandidates = persistedItems
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => item.needsAi)
    .map(({ item, index }) => ({
      index,
      title: item.rawTitle,
      url: item.rawUrl,
      folderPath: item.rawFolderPath ? item.rawFolderPath.split(" / ").filter(Boolean) : [],
      folderPathText: item.rawFolderPath ?? "",
    }));

  const provider = getAiProvider();
  if (provider && aiCandidates.length > 0) {
    const suggestions = await provider.classify(aiCandidates, categoryNames);
    const createdItems = getImportItemsByJobId(jobId);

    for (const [index, suggestion] of suggestions.entries()) {
      const createdItem = createdItems[aiCandidates[index]?.index ?? -1];
      if (!createdItem) {
        continue;
      }

      const selectedCategoryId = suggestion.suggestedCategoryName ? (categoryIds.get(suggestion.suggestedCategoryName) ?? null) : null;
      updateImportItem(createdItem.id, {
        suggestedCategoryName: suggestion.suggestedCategoryName,
        suggestedCategoryId: selectedCategoryId,
        suggestedTags: JSON.stringify(suggestion.suggestedTags),
        suggestedBy: createdItem.suggestedCategoryName ? "mixed" : "ai",
        confidence: suggestion.confidence,
        reason: suggestion.reason,
        selectedCategoryId,
        selectedTags: JSON.stringify(suggestion.suggestedTags),
        decision: createdItem.duplicateBookmarkId ? "skip" : selectedCategoryId ? "import" : "pending",
      });
    }
  }

  updateImportJobStatus(jobId, "reviewing");

  return {
    jobId,
    totalCount: parsedItems.length,
  };
}
