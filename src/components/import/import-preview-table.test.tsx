import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ImportPreviewTable } from "@/components/import/import-preview-table";
import type { ImportReviewData } from "@/lib/import/types";

afterEach(() => {
  cleanup();
});

const reviewData: ImportReviewData = {
  job: {
    id: 1,
    source: "edge_html",
    status: "reviewing",
    fileName: "bookmarks.html",
    totalCount: 2,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  items: [
    {
      id: 1,
      jobId: 1,
      rawTitle: "GitHub",
      rawUrl: "https://github.com/",
      rawFolderPath: "开发 / 常用",
      rawAddDate: null,
      suggestedCategoryName: "开发",
      suggestedCategoryId: 1,
      suggestedTags: ["代码托管"],
      suggestedBy: "rule",
      confidence: 95,
      reason: "命中域名规则 github.com",
      duplicateBookmarkId: null,
      selectedCategoryId: 1,
      selectedTags: ["代码托管"],
      decision: "import",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 2,
      jobId: 1,
      rawTitle: "Existing Link",
      rawUrl: "https://example.com/",
      rawFolderPath: "未分类",
      rawAddDate: null,
      suggestedCategoryName: "设计",
      suggestedCategoryId: 2,
      suggestedTags: ["灵感"],
      suggestedBy: "ai",
      confidence: 76,
      reason: "AI 建议",
      duplicateBookmarkId: 42,
      selectedCategoryId: 2,
      selectedTags: ["灵感"],
      decision: "skip",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ],
  summary: {
    total: 2,
    byDecision: { pending: 0, import: 1, skip: 1 },
    bySuggestionSource: { rule: 1, ai: 1, mixed: 0 },
    duplicates: 1,
  },
};

describe("ImportPreviewTable", () => {
  it("shows preview rows and duplicate badge", () => {
    render(
      <ImportPreviewTable
        review={reviewData}
        categories={[
          { id: 1, name: "开发" },
          { id: 2, name: "设计" },
        ]}
        onItemSave={vi.fn().mockResolvedValue(undefined)}
        onReclassify={vi.fn().mockResolvedValue(undefined)}
        onFinalize={vi.fn().mockResolvedValue({ imported: 1, skipped: 1, duplicates: 1 })}
      />,
    );

    expect(screen.getByText("GitHub")).toBeInTheDocument();
    expect(screen.getByText("https://github.com/")).toBeInTheDocument();
    expect(screen.getAllByText("开发").length).toBeGreaterThan(0);
    expect(screen.getAllByText("重复 URL").length).toBeGreaterThan(0);
  });

  it("renders finalize summary after confirming import", async () => {
    const onFinalize = vi.fn().mockResolvedValue({ imported: 1, skipped: 1, duplicates: 1 });
    render(
      <ImportPreviewTable
        review={reviewData}
        categories={[
          { id: 1, name: "开发" },
          { id: 2, name: "设计" },
        ]}
        onItemSave={vi.fn().mockResolvedValue(undefined)}
        onReclassify={vi.fn().mockResolvedValue(undefined)}
        onFinalize={onFinalize}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "确认导入全部" }));

    await waitFor(() => {
      expect(onFinalize).toHaveBeenCalled();
      expect(screen.getByText("已导入 1 条")).toBeInTheDocument();
      expect(screen.getByText("跳过 1 条")).toBeInTheDocument();
      expect(screen.getByText("重复 1 条")).toBeInTheDocument();
    });
  });
});
