import type { ParsedImportItem } from "@/lib/import/types";

function normalizeFolderPath(folderPath: string[]) {
  return folderPath.map((part) => part.trim()).filter(Boolean);
}

function getDirectChild(element: Element, tagName: string) {
  return Array.from(element.children).find((child) => child.tagName === tagName) ?? null;
}

function collectBookmarks(container: Element, folderPath: string[], items: ParsedImportItem[]) {
  const entries = Array.from(container.children).filter((child) => child.tagName === "DT");

  for (const entry of entries) {
    const anchor = getDirectChild(entry, "A");
    if (anchor) {
      const url = anchor.getAttribute("href")?.trim();
      if (!url) {
        continue;
      }

      const normalizedFolderPath = normalizeFolderPath(folderPath);
      items.push({
        title: anchor.textContent?.trim() ?? "",
        url,
        folderPath: normalizedFolderPath,
        folderPathText: normalizedFolderPath.join(" / "),
        addDate: anchor.getAttribute("add_date") ?? undefined,
      });
      continue;
    }

    const heading = getDirectChild(entry, "H3");
    const nestedList = getDirectChild(entry, "DL");
    if (!heading || !nestedList) {
      continue;
    }

    collectBookmarks(nestedList, [...folderPath, heading.textContent?.trim() ?? ""], items);
  }
}

export function parseEdgeBookmarksHtml(html: string) {
  if (!html.trim()) {
    return [] as ParsedImportItem[];
  }

  const document = new DOMParser().parseFromString(html, "text/html");
  const rootList = document.body.querySelector("dl");
  if (!rootList) {
    return [] as ParsedImportItem[];
  }

  const items: ParsedImportItem[] = [];
  collectBookmarks(rootList, [], items);
  return items;
}
