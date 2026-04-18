import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseEdgeBookmarksHtml } from "@/lib/import/edge-parser";

describe("parseEdgeBookmarksHtml", () => {
  it("extracts title, url, and folder path", () => {
    const html = readFileSync("src/test/fixtures/edge-bookmarks-basic.html", "utf8");
    const items = parseEdgeBookmarksHtml(html);

    expect(items[0]).toMatchObject({
      title: "GitHub",
      url: "https://github.com/",
      folderPath: ["开发"],
      folderPathText: "开发",
      addDate: "1713427201",
    });

    expect(items[1]).toMatchObject({
      title: "MDN 文档",
      url: "https://developer.mozilla.org/",
      folderPath: ["开发"],
    });
  });

  it("preserves nested folder path order", () => {
    const html = readFileSync("src/test/fixtures/edge-bookmarks-nested.html", "utf8");
    const items = parseEdgeBookmarksHtml(html);

    expect(items[0].folderPath).toEqual(["工作", "前端", "参考"]);
    expect(items[0].folderPathText).toBe("工作 / 前端 / 参考");
    expect(items[1].folderPath).toEqual(["工作", "前端", "参考"]);
  });

  it("returns an empty array for invalid or empty html", () => {
    expect(parseEdgeBookmarksHtml("")).toEqual([]);
    expect(parseEdgeBookmarksHtml("<html><body><p>not bookmarks</p></body></html>")).toEqual([]);
  });
});
