import type { ClassifiableImportItem, ImportSuggestion, RuleMatch } from "@/lib/import/types";

const domainRules: Record<string, RuleMatch> = {
  "github.com": { category: "开发", tags: ["代码托管"], confidence: 95, reason: "命中域名规则 github.com" },
  "figma.com": { category: "设计", tags: ["设计工具"], confidence: 95, reason: "命中域名规则 figma.com" },
  "sspai.com": { category: "资讯", tags: ["阅读"], confidence: 85, reason: "命中域名规则 sspai.com" },
};

const titleKeywordRules: Record<string, RuleMatch> = {
  "教程": { category: "开发", tags: ["教程"], confidence: 70, reason: "命中标题关键词 教程" },
  "文档": { category: "开发", tags: ["文档"], confidence: 78, reason: "命中标题关键词 文档" },
  "sdk": { category: "开发", tags: ["SDK"], confidence: 75, reason: "命中标题关键词 SDK" },
  "api": { category: "开发", tags: ["API"], confidence: 75, reason: "命中标题关键词 API" },
  "设计": { category: "设计", tags: ["设计"], confidence: 72, reason: "命中标题关键词 设计" },
  "灵感": { category: "设计", tags: ["灵感"], confidence: 72, reason: "命中标题关键词 灵感" },
  "ui": { category: "设计", tags: ["UI"], confidence: 72, reason: "命中标题关键词 UI" },
};

const folderKeywordRules: Record<string, RuleMatch> = {
  "前端": { category: "开发", tags: ["前端"], confidence: 70, reason: "命中文件夹关键词 前端" },
  "设计": { category: "设计", tags: ["设计"], confidence: 70, reason: "命中文件夹关键词 设计" },
  "阅读": { category: "资讯", tags: ["阅读"], confidence: 68, reason: "命中文件夹关键词 阅读" },
  "资讯": { category: "资讯", tags: ["资讯"], confidence: 68, reason: "命中文件夹关键词 资讯" },
};

function normalizeHostname(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return "";
  }
}

function toLowerText(value: string) {
  return value.trim().toLowerCase();
}

function isKnownCategory(category: string, categories: string[]) {
  return categories.includes(category);
}

function createNoMatchSuggestion(): ImportSuggestion {
  return {
    suggestedCategoryName: "",
    suggestedTags: [],
    suggestedBy: "rule",
    confidence: 0,
    reason: "规则未命中，需要 AI 补充建议",
    needsAi: true,
  };
}

function mergeMatch(current: Map<string, { confidence: number; reasons: string[]; tags: Set<string> }>, match: RuleMatch) {
  const existing = current.get(match.category);
  if (!existing) {
    current.set(match.category, {
      confidence: match.confidence,
      reasons: [match.reason],
      tags: new Set(match.tags ?? []),
    });
    return;
  }

  existing.confidence += match.confidence;
  existing.reasons.push(match.reason);
  for (const tag of match.tags ?? []) {
    existing.tags.add(tag);
  }
}

export function classifyByRules(item: ClassifiableImportItem, categories: string[]): ImportSuggestion {
  const candidates = new Map<string, { confidence: number; reasons: string[]; tags: Set<string> }>();

  const hostname = normalizeHostname(item.url);
  const exactDomainMatch = domainRules[hostname];
  if (exactDomainMatch && isKnownCategory(exactDomainMatch.category, categories)) {
    mergeMatch(candidates, exactDomainMatch);
  }

  const loweredTitle = toLowerText(item.title);
  for (const [keyword, match] of Object.entries(titleKeywordRules)) {
    if (loweredTitle.includes(keyword) && isKnownCategory(match.category, categories)) {
      mergeMatch(candidates, match);
    }
  }

  const loweredFolders = item.folderPath.map(toLowerText);
  for (const folder of loweredFolders) {
    const folderMatch = folderKeywordRules[folder];
    if (folderMatch && isKnownCategory(folderMatch.category, categories)) {
      mergeMatch(candidates, folderMatch);
    }
  }

  if (candidates.size === 0) {
    return createNoMatchSuggestion();
  }

  const ranked = [...candidates.entries()].sort((left, right) => right[1].confidence - left[1].confidence);
  const [bestCategory, best] = ranked[0];
  const second = ranked[1];
  const confidence = Math.min(best.confidence, 100);
  const conflicting = second && second[1].confidence >= best.confidence - 10;
  const needsAi = confidence < 70 || Boolean(conflicting);

  return {
    suggestedCategoryName: needsAi ? bestCategory : bestCategory,
    suggestedTags: [...best.tags],
    suggestedBy: "rule",
    confidence,
    reason: conflicting
      ? `规则存在冲突：${best.reasons.join("；")}`
      : best.reasons.join("；"),
    needsAi,
  };
}
