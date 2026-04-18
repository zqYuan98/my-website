import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

beforeEach(() => {
  vi.resetModules();
  process.env.DATABASE_URL = `./data/test-import-job-route-${Date.now()}-${Math.random().toString(16).slice(2)}.db`;
});

afterEach(() => {
  vi.unmock("@/lib/auth");
  vi.restoreAllMocks();
});

describe("GET /api/import/[jobId]", () => {
  it("returns job metadata, items, and summary", async () => {
    const { createImportJob, createImportItems } = await import("@/lib/db");
    const jobId = createImportJob({ source: "edge_html", fileName: "bookmarks.html", totalCount: 2 });
    createImportItems([
      {
        jobId,
        rawTitle: "GitHub",
        rawUrl: "https://github.com/",
        suggestedCategoryName: "开发",
        suggestedTags: JSON.stringify(["代码托管"]),
        suggestedBy: "rule",
        confidence: 95,
        reason: "命中域名规则 github.com",
        selectedCategoryId: 1,
        selectedTags: JSON.stringify(["代码托管"]),
        decision: "import",
      },
      {
        jobId,
        rawTitle: "Existing",
        rawUrl: "https://figma.com/",
        suggestedCategoryName: "设计",
        suggestedTags: JSON.stringify(["设计工具"]),
        suggestedBy: "ai",
        confidence: 80,
        reason: "AI 建议",
        duplicateBookmarkId: 123,
        selectedTags: JSON.stringify([]),
        decision: "skip",
      },
    ]);

    const { GET } = await import("@/app/api/import/[jobId]/route");
    const response = await GET(
      new Request(`http://localhost/api/import/${jobId}`),
      { params: Promise.resolve({ jobId: String(jobId) }) } as RouteContext<"/api/import/[jobId]">,
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      job: { id: jobId, fileName: "bookmarks.html", totalCount: 2 },
      items: [
        expect.objectContaining({ rawTitle: "GitHub", suggestedTags: ["代码托管"], selectedTags: ["代码托管"] }),
        expect.objectContaining({ rawTitle: "Existing", duplicateBookmarkId: 123, suggestedBy: "ai" }),
      ],
      summary: {
        total: 2,
        byDecision: { pending: 0, import: 1, skip: 1 },
        bySuggestionSource: { rule: 1, ai: 1, mixed: 0 },
        duplicates: 1,
      },
    });
  });

  it("returns 400 for unknown import job", async () => {
    const { GET } = await import("@/app/api/import/[jobId]/route");
    const response = await GET(
      new Request("http://localhost/api/import/999"),
      { params: Promise.resolve({ jobId: "999" }) } as RouteContext<"/api/import/[jobId]">,
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({ error: expect.stringContaining("导入任务") });
  });
});
