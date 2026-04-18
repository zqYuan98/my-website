import type { ImportSuggestion } from "@/lib/import/types";
import type { ClassifiableImportItem } from "@/lib/import/types";
import { createDeepSeekProvider } from "@/lib/import/providers/deepseek";

export type PendingAiItem = ClassifiableImportItem;

export type AiSuggestion = Omit<ImportSuggestion, "needsAi">;

export interface ImportAiProvider {
  name: string;
  classify(items: PendingAiItem[], categories: string[]): Promise<AiSuggestion[]>;
}

export function getAiProvider(): ImportAiProvider | null {
  const provider = process.env.AI_PROVIDER?.trim().toLowerCase();
  if (!provider) {
    return null;
  }

  if (provider === "deepseek") {
    return createDeepSeekProvider();
  }

  throw new Error(`不支持的 AI_PROVIDER: ${provider}`);
}
