import { beforeEach, describe, expect, it, vi } from "vitest";

beforeEach(() => {
  vi.resetModules();
  process.env.DATABASE_URL = `./data/test-import-${Date.now()}-${Math.random().toString(16).slice(2)}.db`;
});

describe("finalizeImportJob", () => {
  it("creates bookmarks from reviewed import items and finalizes the job", async () => {
    const { createImportJob, createImportItems, getBookmarks, getImportJob } = await import("@/lib/db");
    const { finalizeImportJob } = await import("@/lib/import/finalize-import");

    const jobId = createImportJob({ source: "edge_html", fileName: "bookmarks.html", totalCount: 3 });
    createImportItems([
      {
        jobId,
        rawTitle: "Vercel Docs",
        rawUrl: "https://vercel.com/docs",
        selectedCategoryId: 1,
        selectedTags: JSON.stringify(["文档", "部署"]),
        decision: "import",
      },
      {
        jobId,
        rawTitle: "Skip Me",
        rawUrl: "https://example.com/skip",
        selectedCategoryId: 1,
        selectedTags: JSON.stringify(["稍后阅读"]),
        decision: "skip",
      },
      {
        jobId,
        rawTitle: "Existing GitHub",
        rawUrl: "https://github.com/",
        selectedCategoryId: 1,
        selectedTags: JSON.stringify(["重复"]),
        duplicateBookmarkId: 1,
        decision: "import",
      },
    ]);

    const result = finalizeImportJob(jobId);
    expect(result).toEqual({ imported: 1, skipped: 2, duplicates: 1 });

    const bookmarks = getBookmarks({ includeHiddenCategories: true });
    expect(bookmarks.find((item) => item.url === "https://vercel.com/docs")).toMatchObject({
      title: "Vercel Docs",
      categoryId: 1,
      tags: ["文档", "部署"],
    });
    expect(bookmarks.filter((item) => item.url === "https://github.com/")).toHaveLength(1);
    expect(bookmarks.find((item) => item.url === "https://example.com/skip")).toBeUndefined();
    expect(getImportJob(jobId)?.status).toBe("finalized");
  });

  it("creates an edge_html import job with pending items", async () => {
    const { createImportJob, getImportJob } = await import("@/lib/db");

    const id = createImportJob({
      source: "edge_html",
      fileName: "bookmarks.html",
      totalCount: 2,
    });

    const job = getImportJob(Number(id));
    expect(job?.source).toBe("edge_html");
    expect(job?.status).toBe("uploaded");
  });
});
