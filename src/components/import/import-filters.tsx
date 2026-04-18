"use client";

import type { ImportDecision, ImportSuggestionSource } from "@/lib/import/types";

export type ImportFilterState = {
  source: "all" | ImportSuggestionSource;
  decision: "all" | ImportDecision;
  duplicatesOnly: boolean;
};

export function ImportFilters({ value, onChange }: { value: ImportFilterState; onChange: (value: ImportFilterState) => void }) {
  return (
    <div className="grid gap-3 rounded-[28px] border border-white/10 bg-black/10 p-4 md:grid-cols-3">
      <label className="space-y-2 text-sm text-zinc-300">
        <span>建议来源</span>
        <select
          className="h-11 w-full rounded-2xl border border-white/10 bg-white/6 px-4 text-sm text-white"
          value={value.source}
          onChange={(event) => onChange({ ...value, source: event.target.value as ImportFilterState["source"] })}
        >
          <option value="all">全部</option>
          <option value="rule">规则</option>
          <option value="ai">AI</option>
          <option value="mixed">混合</option>
        </select>
      </label>

      <label className="space-y-2 text-sm text-zinc-300">
        <span>处理决定</span>
        <select
          className="h-11 w-full rounded-2xl border border-white/10 bg-white/6 px-4 text-sm text-white"
          value={value.decision}
          onChange={(event) => onChange({ ...value, decision: event.target.value as ImportFilterState["decision"] })}
        >
          <option value="all">全部</option>
          <option value="pending">待确认</option>
          <option value="import">导入</option>
          <option value="skip">跳过</option>
        </select>
      </label>

      <label className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/4 px-4 py-3 text-sm text-zinc-300 md:self-end">
        <input
          type="checkbox"
          className="size-4 accent-indigo-500"
          checked={value.duplicatesOnly}
          onChange={(event) => onChange({ ...value, duplicatesOnly: event.target.checked })}
        />
        只看重复 URL
      </label>
    </div>
  );
}
