export type ParsedImportItem = {
  title: string;
  url: string;
  folderPath: string[];
  folderPathText: string;
  addDate?: string;
};

export type ClassifiableImportItem = Pick<ParsedImportItem, "title" | "url" | "folderPath" | "folderPathText">;

export type ImportSuggestion = {
  suggestedCategoryName: string;
  suggestedTags: string[];
  suggestedBy: "rule" | "ai" | "mixed";
  confidence: number;
  reason: string;
  needsAi: boolean;
};

export type RuleMatch = {
  category: string;
  tags?: string[];
  confidence: number;
  reason: string;
};

export type ImportJobStatus = "uploaded" | "classified" | "reviewing" | "finalized" | "failed";
export type ImportSuggestionSource = "rule" | "ai" | "mixed";
export type ImportDecision = "pending" | "import" | "skip";

export type ImportReviewJob = {
  id: number;
  source: "edge_html";
  status: ImportJobStatus;
  fileName: string;
  totalCount: number;
  createdAt: Date | string;
  updatedAt: Date | string;
};

export type ImportReviewItem = {
  id: number;
  jobId: number;
  rawTitle: string;
  rawUrl: string;
  rawFolderPath: string;
  rawAddDate: string | null;
  suggestedCategoryName: string;
  suggestedCategoryId: number | null;
  suggestedTags: string[];
  suggestedBy: ImportSuggestionSource;
  confidence: number;
  reason: string;
  duplicateBookmarkId: number | null;
  selectedCategoryId: number | null;
  selectedTags: string[];
  decision: ImportDecision;
  createdAt: Date | string;
  updatedAt: Date | string;
};

export type ImportReviewSummary = {
  total: number;
  byDecision: Record<ImportDecision, number>;
  bySuggestionSource: Record<ImportSuggestionSource, number>;
  duplicates: number;
};

export type ImportReviewData = {
  job: ImportReviewJob;
  items: ImportReviewItem[];
  summary: ImportReviewSummary;
};

export type FinalizeImportSummary = {
  imported: number;
  skipped: number;
  duplicates: number;
};
