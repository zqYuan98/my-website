import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

beforeEach(() => {
  vi.resetModules();
  process.env.DATABASE_URL = `./data/test-import-item-route-${Date.now()}-${Math.random().toString(16).slice(2)}.db`;
});

afterEach(() => {
  vi.unmock("@/lib/auth");
  vi.restoreAllMocks();
});

describe("PATCH /api/import/[jobId]/items/[itemId]", () => {
  it("updates selected category, tags, and decision", async () => {
    vi.doMock("@/lib/auth", () => ({
      isAdminAuthenticated: vi.fn().mockResolvedValue(true),
    }));

    const { createImportJob, createImportItems, getImportItemsByJobId } = await import("@/lib/db");
    const jobId = createImportJob({ source: "edge_html", fileName: "bookmarks.html", totalCount: 1 });
    createImportItems([
      {
        jobId,
        rawTitle: "Interesting Link",
        rawUrl: "https://example.com/",
        selectedTags: JSON.stringify([]),
        decision: "pending",
      },
    ]);
    const itemId = getImportItemsByJobId(jobId)[0]?.id;

    const { PATCH } = await import("@/app/api/import/[jobId]/items/[itemId]/route");
    const response = await PATCH(
      new Request(`http://localhost/api/import/${jobId}/items/${itemId}`, {
        method: "PATCH",
        body: JSON.stringify({ selectedCategoryId: 1, selectedTags: ["稍后阅读"], decision: "import" }),
        headers: { "content-type": "application/json" },
      }),
      { params: Promise.resolve({ jobId: String(jobId), itemId: String(itemId) }) } as RouteContext<"/api/import/[jobId]/items/[itemId]">,
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      item: expect.objectContaining({
        id: itemId,
        selectedCategoryId: 1,
        selectedTags: ["稍后阅读"],
        decision: "import",
      }),
    });
  });

  it("returns 400 when item does not belong to the job", async () => {
    vi.doMock("@/lib/auth", () => ({
      isAdminAuthenticated: vi.fn().mockResolvedValue(true),
    }));

    const { createImportJob, createImportItems, getImportItemsByJobId } = await import("@/lib/db");
    const jobA = createImportJob({ source: "edge_html", fileName: "a.html", totalCount: 1 });
    const jobB = createImportJob({ source: "edge_html", fileName: "b.html", totalCount: 0 });
    createImportItems([
      { jobId: jobA, rawTitle: "Interesting Link", rawUrl: "https://example.com/", selectedTags: JSON.stringify([]), decision: "pending" },
    ]);
    const itemId = getImportItemsByJobId(jobA)[0]?.id;

    const { PATCH } = await import("@/app/api/import/[jobId]/items/[itemId]/route");
    const response = await PATCH(
      new Request(`http://localhost/api/import/${jobB}/items/${itemId}`, {
        method: "PATCH",
        body: JSON.stringify({ decision: "skip" }),
        headers: { "content-type": "application/json" },
      }),
      { params: Promise.resolve({ jobId: String(jobB), itemId: String(itemId) }) } as RouteContext<"/api/import/[jobId]/items/[itemId]">,
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({ error: expect.stringContaining("导入项") });
  });
});
