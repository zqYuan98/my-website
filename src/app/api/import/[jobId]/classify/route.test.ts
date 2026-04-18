import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

beforeEach(() => {
  vi.resetModules();
  process.env.DATABASE_URL = `./data/test-import-classify-route-${Date.now()}-${Math.random().toString(16).slice(2)}.db`;
});

afterEach(() => {
  vi.unmock("@/lib/auth");
  vi.restoreAllMocks();
  delete process.env.AI_PROVIDER;
});

describe("POST /api/import/[jobId]/classify", () => {
  it("returns 401 when unauthenticated", async () => {
    vi.doMock("@/lib/auth", () => ({
      isAdminAuthenticated: vi.fn().mockResolvedValue(false),
    }));

    const { POST } = await import("@/app/api/import/[jobId]/classify/route");
    const response = await POST(
      new Request("http://localhost/api/import/1/classify", { method: "POST", body: JSON.stringify({}), headers: { "content-type": "application/json" } }),
      { params: Promise.resolve({ jobId: "1" }) } as RouteContext<"/api/import/[jobId]/classify">,
    );

    expect(response.status).toBe(401);
  });

  it("reclassifies pending items and returns updated preview data", async () => {
    vi.doMock("@/lib/auth", () => ({
      isAdminAuthenticated: vi.fn().mockResolvedValue(true),
    }));

    const { createImportJob, createImportItems } = await import("@/lib/db");
    const jobId = createImportJob({ source: "edge_html", fileName: "bookmarks.html", totalCount: 1 });
    createImportItems([
      {
        jobId,
        rawTitle: "Figma 灵感",
        rawUrl: "https://www.figma.com/file/demo",
        rawFolderPath: "设计",
        selectedTags: JSON.stringify([]),
        decision: "pending",
      },
    ]);

    const { POST } = await import("@/app/api/import/[jobId]/classify/route");
    const response = await POST(
      new Request(`http://localhost/api/import/${jobId}/classify`, { method: "POST", body: JSON.stringify({}), headers: { "content-type": "application/json" } }),
      { params: Promise.resolve({ jobId: String(jobId) }) } as RouteContext<"/api/import/[jobId]/classify">,
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      job: { id: jobId, status: "reviewing" },
      items: [
        expect.objectContaining({
          rawTitle: "Figma 灵感",
          suggestedCategoryName: "设计",
          suggestedBy: "rule",
          selectedCategoryId: 2,
          selectedTags: expect.arrayContaining(["设计工具", "灵感"]),
        }),
      ],
      summary: {
        total: 1,
        byDecision: { pending: 0, import: 1, skip: 0 },
      },
    });
  });
});
