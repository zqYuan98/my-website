import { afterEach, describe, expect, it, vi } from "vitest";
import type { PendingAiItem } from "@/lib/import/ai-provider";
import { createDeepSeekProvider } from "@/lib/import/providers/deepseek";
import { getAiProvider } from "@/lib/import/ai-provider";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("getAiProvider", () => {
  it("returns the deepseek adapter when AI_PROVIDER=deepseek", () => {
    vi.stubEnv("AI_PROVIDER", "deepseek");

    expect(getAiProvider()?.name).toBe("deepseek");
  });

  it("returns null when no provider is configured", () => {
    vi.unstubAllEnvs();

    expect(getAiProvider()).toBeNull();
  });
});

describe("createDeepSeekProvider", () => {
  it("sends a structured batch request and parses JSON suggestions", async () => {
    vi.stubEnv("AI_BASE_URL", "https://api.deepseek.test/v1");
    vi.stubEnv("AI_API_KEY", "test-key");
    vi.stubEnv("AI_MODEL", "deepseek-chat");

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify([
                  {
                    suggestedCategoryName: "开发",
                    suggestedTags: ["文档"],
                    reason: "标题和域名都偏向开发资源",
                    confidence: 88,
                  },
                ]),
              },
            },
          ],
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );

    vi.stubGlobal("fetch", fetchMock);

    const provider = createDeepSeekProvider();
    const items: PendingAiItem[] = [
      { title: "React 文档", url: "https://react.dev", folderPath: ["工作"], folderPathText: "工作" },
    ];

    const result = await provider.classify(items, ["开发", "设计"]);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe("https://api.deepseek.test/v1/chat/completions");
    expect(result).toEqual([
      {
        suggestedCategoryName: "开发",
        suggestedTags: ["文档"],
        suggestedBy: "ai",
        reason: "标题和域名都偏向开发资源",
        confidence: 88,
      },
    ]);
  });

  it("throws a controlled error on malformed provider output", async () => {
    vi.stubEnv("AI_BASE_URL", "https://api.deepseek.test/v1");
    vi.stubEnv("AI_API_KEY", "test-key");
    vi.stubEnv("AI_MODEL", "deepseek-chat");

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            choices: [{ message: { content: "not-json" } }],
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        ),
      ),
    );

    const provider = createDeepSeekProvider();

    await expect(
      provider.classify([{ title: "Unknown", url: "https://example.com", folderPath: [], folderPathText: "" }], ["开发"]),
    ).rejects.toThrow("DeepSeek 返回了无法解析的结构化结果");
  });
});
