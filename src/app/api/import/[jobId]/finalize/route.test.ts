import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

beforeEach(() => {
  vi.resetModules();
  process.env.DATABASE_URL = `./data/test-import-finalize-route-${Date.now()}-${Math.random().toString(16).slice(2)}.db`;
});

afterEach(() => {
  vi.unmock("@/lib/auth");
  vi.restoreAllMocks();
});

describe("POST /api/import/[jobId]/finalize", () => {
  it("returns a controlled error for an empty import job", async () => {
    vi.doMock("@/lib/auth", () => ({
      isAdminAuthenticated: vi.fn().mockResolvedValue(true),
    }));

    const { POST } = await import("@/app/api/import/[jobId]/finalize/route");
    const response = await POST(
      new Request("http://localhost/api/import/999/finalize", {
        method: "POST",
        body: JSON.stringify({}),
        headers: { "content-type": "application/json" },
      }),
      { params: Promise.resolve({ jobId: "999" }) } as RouteContext<"/api/import/[jobId]/finalize">,
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({ error: expect.stringContaining("导入任务") });
  });
});
