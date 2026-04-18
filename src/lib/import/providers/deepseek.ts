import type { AiSuggestion, ImportAiProvider, PendingAiItem } from "@/lib/import/ai-provider";

type DeepSeekResponse = {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
};

type ParsedSuggestion = {
  suggestedCategoryName: string;
  suggestedTags: unknown[];
  reason: string;
  confidence: number;
};

function getRequiredEnv(name: string) {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`缺少环境变量 ${name}`);
  }
  return value;
}

function buildPrompt(items: PendingAiItem[], categories: string[]) {
  return [
    "你是一个收藏夹分类助手。",
    `可选分类：${categories.join("、")}`,
    "请只返回 JSON 数组，不要返回 markdown。",
    "每一项都必须包含 suggestedCategoryName、suggestedTags、reason、confidence。",
    JSON.stringify(items),
  ].join("\n");
}

function parseSuggestions(content: string): AiSuggestion[] {
  let parsed: unknown;

  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error("DeepSeek 返回了无法解析的结构化结果");
  }

  if (!Array.isArray(parsed)) {
    throw new Error("DeepSeek 返回了无法解析的结构化结果");
  }

  return parsed.map((entry) => {
    if (
      typeof entry !== "object" ||
      entry === null ||
      !("suggestedCategoryName" in entry) ||
      !("suggestedTags" in entry) ||
      !("reason" in entry) ||
      !("confidence" in entry)
    ) {
      throw new Error("DeepSeek 返回了无法解析的结构化结果");
    }

    const suggestion = entry as ParsedSuggestion;
    if (
      typeof suggestion.suggestedCategoryName !== "string" ||
      !Array.isArray(suggestion.suggestedTags) ||
      typeof suggestion.reason !== "string" ||
      typeof suggestion.confidence !== "number"
    ) {
      throw new Error("DeepSeek 返回了无法解析的结构化结果");
    }

    return {
      suggestedCategoryName: suggestion.suggestedCategoryName,
      suggestedTags: suggestion.suggestedTags.filter((tag: unknown): tag is string => typeof tag === "string"),
      suggestedBy: "ai" as const,
      reason: suggestion.reason,
      confidence: suggestion.confidence,
    };
  });
}

export function createDeepSeekProvider(): ImportAiProvider {
  return {
    name: "deepseek",
    async classify(items, categories) {
      const baseUrl = getRequiredEnv("AI_BASE_URL").replace(/\/$/, "");
      const apiKey = getRequiredEnv("AI_API_KEY");
      const model = getRequiredEnv("AI_MODEL");

      const response = await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.2,
          messages: [
            {
              role: "system",
              content: "你只输出 JSON 数组，不输出额外解释。",
            },
            {
              role: "user",
              content: buildPrompt(items, categories),
            },
          ],
        }),
      });

      if (!response.ok) {
        throw new Error(`DeepSeek 请求失败: ${response.status}`);
      }

      const json = (await response.json()) as DeepSeekResponse;
      const content = json.choices?.[0]?.message?.content;
      if (!content) {
        throw new Error("DeepSeek 返回了空响应");
      }

      return parseSuggestions(content);
    },
  };
}
