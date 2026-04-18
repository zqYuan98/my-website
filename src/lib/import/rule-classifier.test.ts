import { describe, expect, it } from "vitest";
import { classifyByRules } from "@/lib/import/rule-classifier";

describe("classifyByRules", () => {
  it("maps github.com to 开发", () => {
    const result = classifyByRules(
      { title: "GitHub", url: "https://github.com/", folderPath: ["杂项"], folderPathText: "杂项" },
      ["开发", "设计"],
    );

    expect(result.suggestedCategoryName).toBe("开发");
    expect(result.suggestedBy).toBe("rule");
    expect(result.needsAi).toBe(false);
  });

  it("falls back to folder path keywords", () => {
    const result = classifyByRules(
      { title: "Some Link", url: "https://example.com", folderPath: ["工作", "前端"], folderPathText: "工作 / 前端" },
      ["开发", "设计"],
    );

    expect(result.suggestedCategoryName).toBe("开发");
    expect(result.suggestedBy).toBe("rule");
  });

  it("marks unknown links as needing ai", () => {
    const result = classifyByRules(
      { title: "Interesting Link", url: "https://example.com", folderPath: ["随便看看"], folderPathText: "随便看看" },
      ["开发", "设计", "资讯"],
    );

    expect(result.suggestedCategoryName).toBe("");
    expect(result.needsAi).toBe(true);
    expect(result.confidence).toBeLessThan(60);
  });
});
