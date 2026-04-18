import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

beforeEach(() => {
  vi.resetModules();
  process.env.DATABASE_URL = `./data/test-import-route-${Date.now()}-${Math.random().toString(16).slice(2)}.db`;
});

afterEach(() => {
  vi.unmock("@/lib/auth");
  vi.restoreAllMocks();
});

describe("POST /api/import/edge", () => {
  it("returns 401 when unauthenticated", async () => {
    vi.doMock("@/lib/auth", () => ({
      isAdminAuthenticated: vi.fn().mockResolvedValue(false),
    }));

    const { POST } = await import("@/app/api/import/edge/route");
    const response = await POST(
      new Request("http://localhost/api/import/edge", {
        method: "POST",
        body: JSON.stringify({ fileName: "bookmarks.html", html: "<DL><p></DL>" }),
        headers: { "content-type": "application/json" },
      }),
    );

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toMatchObject({ error: "未授权" });
  });

  it("returns 400 for invalid payload", async () => {
    vi.doMock("@/lib/auth", () => ({
      isAdminAuthenticated: vi.fn().mockResolvedValue(true),
    }));

    const { POST } = await import("@/app/api/import/edge/route");
    const response = await POST(
      new Request("http://localhost/api/import/edge", {
        method: "POST",
        body: JSON.stringify({ fileName: "", html: "" }),
        headers: { "content-type": "application/json" },
      }),
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({ error: expect.any(String) });
  });
});
