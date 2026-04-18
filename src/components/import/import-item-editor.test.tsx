import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ImportItemEditor } from "@/components/import/import-item-editor";
import type { ImportReviewItem } from "@/lib/import/types";

const item: ImportReviewItem = {
  id: 1,
  jobId: 10,
  rawTitle: "Interesting Link",
  rawUrl: "https://example.com",
  rawFolderPath: "未分类",
  rawAddDate: null,
  suggestedCategoryName: "开发",
  suggestedCategoryId: 1,
  suggestedTags: ["教程"],
  suggestedBy: "rule",
  confidence: 72,
  reason: "命中标题关键词",
  duplicateBookmarkId: null,
  selectedCategoryId: 1,
  selectedTags: ["教程"],
  decision: "pending",
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

describe("ImportItemEditor", () => {
  it("updates selected category and decision", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(
      <ImportItemEditor
        item={item}
        categories={[
          { id: 1, name: "开发" },
          { id: 2, name: "设计" },
        ]}
        disabled={false}
        onSave={onSave}
      />,
    );

    fireEvent.change(screen.getByLabelText("分类"), { target: { value: "2" } });
    fireEvent.change(screen.getByLabelText("标签"), { target: { value: "灵感, UI" } });
    fireEvent.change(screen.getByLabelText("处理决定"), { target: { value: "import" } });
    fireEvent.click(screen.getByRole("button", { name: "保存" }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith({ selectedCategoryId: 2, selectedTags: ["灵感", "UI"], decision: "import" });
    });
  });
});
