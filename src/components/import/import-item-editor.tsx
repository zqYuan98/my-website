"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ImportDecision, ImportReviewItem } from "@/lib/import/types";

export function ImportItemEditor({
  item,
  categories,
  disabled,
  onSave,
}: {
  item: ImportReviewItem;
  categories: Array<{ id: number; name: string }>;
  disabled: boolean;
  onSave: (payload: { selectedCategoryId: number | null; selectedTags: string[]; decision: ImportDecision }) => Promise<void> | void;
}) {
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(item.selectedCategoryId ? String(item.selectedCategoryId) : "");
  const [selectedTags, setSelectedTags] = useState(item.selectedTags.join(", "));
  const [decision, setDecision] = useState<ImportDecision>(item.decision);
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    setSaving(true);
    try {
      await onSave({
        selectedCategoryId: selectedCategoryId ? Number(selectedCategoryId) : null,
        selectedTags: selectedTags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
        decision,
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid gap-3 rounded-[28px] border border-white/10 bg-black/10 p-4 lg:grid-cols-[1fr_1fr_180px_auto] lg:items-end">
      <label className="space-y-2 text-sm text-zinc-300">
        <span>分类</span>
        <select
          aria-label="分类"
          className="h-11 w-full rounded-2xl border border-white/10 bg-white/6 px-4 text-sm text-white"
          value={selectedCategoryId}
          onChange={(event) => setSelectedCategoryId(event.target.value)}
          disabled={disabled || saving}
        >
          <option value="">待选择</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </label>

      <label className="space-y-2 text-sm text-zinc-300">
        <span>标签</span>
        <Input aria-label="标签" value={selectedTags} onChange={(event) => setSelectedTags(event.target.value)} disabled={disabled || saving} />
      </label>

      <label className="space-y-2 text-sm text-zinc-300">
        <span>处理决定</span>
        <select
          aria-label="处理决定"
          className="h-11 w-full rounded-2xl border border-white/10 bg-white/6 px-4 text-sm text-white"
          value={decision}
          onChange={(event) => setDecision(event.target.value as ImportDecision)}
          disabled={disabled || saving}
        >
          <option value="pending">待确认</option>
          <option value="import">导入</option>
          <option value="skip">跳过</option>
        </select>
      </label>

      <div className="flex justify-end">
        <Button type="button" variant="secondary" onClick={handleSave} disabled={disabled || saving}>
          {saving ? "保存中..." : "保存"}
        </Button>
      </div>
    </div>
  );
}
