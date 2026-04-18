"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { categoryInputSchema, type CategoryFormInput, type CategoryInput } from "@/lib/validators";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const defaultValues: CategoryInput = {
  name: "",
  color: "#64748b",
  icon: "folder",
  sortOrder: 0,
  isHidden: false,
};

export function CategoryForm({
  initialValues,
  onSaved,
}: {
  initialValues?: Partial<CategoryInput> & { id?: number };
  onSaved: () => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const form = useForm<CategoryFormInput, unknown, CategoryInput>({
    resolver: zodResolver(categoryInputSchema),
    defaultValues: { ...defaultValues, ...initialValues },
  });

  async function onSubmit(values: CategoryInput) {
    setSubmitting(true);
    setError(null);
    const method = initialValues?.id ? "PUT" : "POST";
    const url = initialValues?.id ? `/api/categories/${initialValues.id}` : "/api/categories";
    const response = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    setSubmitting(false);

    if (!response.ok) {
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      setError(data?.error ?? "保存分类失败");
      return;
    }

    form.reset(defaultValues);
    onSaved();
  }

  return (
    <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="category-name">名称</Label>
          <Input id="category-name" {...form.register("name")} />
          <p className="text-xs text-rose-300">{form.formState.errors.name?.message}</p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="category-color">颜色</Label>
          <Input id="category-color" {...form.register("color")} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="category-icon">图标名</Label>
          <Input id="category-icon" {...form.register("icon")} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="category-sort">排序</Label>
          <Input id="category-sort" type="number" {...form.register("sortOrder", { valueAsNumber: true })} />
        </div>
        <label className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/4 px-4 py-3 text-sm text-zinc-300">
          <input type="checkbox" className="size-4 accent-indigo-500" {...form.register("isHidden")} />
          在首页隐藏
        </label>
      </div>

      {error ? <p className="text-sm text-rose-300">{error}</p> : null}

      <div className="flex justify-end">
        <Button type="submit" disabled={submitting}>
          {submitting ? "保存中..." : initialValues?.id ? "更新分类" : "新增分类"}
        </Button>
      </div>
    </form>
  );
}
