"use client";

import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { bookmarkInputSchema, type BookmarkFormInput, type BookmarkInput } from "@/lib/validators";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const defaultValues: BookmarkInput = {
  title: "",
  url: "https://",
  type: "site",
  categoryId: 0,
  summary: "",
  note: "",
  coverImageUrl: "",
  faviconUrl: "",
  tags: [],
  isPinned: false,
  sortOrder: 0,
};

export function BookmarkForm({
  categories,
  initialValues,
  onSaved,
}: {
  categories: Array<{ id: number; name: string }>;
  initialValues?: Partial<BookmarkInput> & { id?: number; tags?: string[] };
  onSaved: () => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const form = useForm<BookmarkFormInput, unknown, BookmarkInput>({
    resolver: zodResolver(bookmarkInputSchema),
    defaultValues: {
      ...defaultValues,
      ...initialValues,
      categoryId: initialValues?.categoryId ?? categories[0]?.id ?? 0,
      tags: initialValues?.tags ?? [],
    },
  });
  const watchedTags = useWatch({ control: form.control, name: "tags" });

  useEffect(() => {
    form.reset({
      ...defaultValues,
      ...initialValues,
      categoryId: initialValues?.categoryId ?? categories[0]?.id ?? 0,
      tags: initialValues?.tags ?? [],
    });
  }, [categories, form, initialValues]);

  async function onSubmit(values: BookmarkInput) {
    setSubmitting(true);
    setError(null);

    const payload = { ...values, tags: values.tags };
    const method = initialValues?.id ? "PUT" : "POST";
    const url = initialValues?.id ? `/api/bookmarks/${initialValues.id}` : "/api/bookmarks";

    const response = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    setSubmitting(false);

    if (!response.ok) {
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      setError(data?.error ?? "保存失败");
      return;
    }

    form.reset(defaultValues);
    onSaved();
  }

  return (
    <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="title">标题</Label>
          <Input id="title" {...form.register("title")} />
          <p className="text-xs text-rose-300">{form.formState.errors.title?.message}</p>
        </div>

        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="url">链接</Label>
          <Input id="url" {...form.register("url")} />
          <p className="text-xs text-rose-300">{form.formState.errors.url?.message}</p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="type">类型</Label>
          <select id="type" className="h-11 w-full rounded-2xl border border-white/10 bg-white/6 px-4 text-sm text-white" {...form.register("type")}>
            <option value="site">网站</option>
            <option value="article">文章</option>
          </select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="categoryId">分类</Label>
          <select id="categoryId" className="h-11 w-full rounded-2xl border border-white/10 bg-white/6 px-4 text-sm text-white" {...form.register("categoryId", { valueAsNumber: true })}>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
          <p className="text-xs text-rose-300">{form.formState.errors.categoryId?.message}</p>
        </div>

        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="summary">摘要</Label>
          <Textarea id="summary" rows={3} {...form.register("summary")} />
        </div>

        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="note">备注</Label>
          <Textarea id="note" rows={4} {...form.register("note")} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="coverImageUrl">封面图链接</Label>
          <Input id="coverImageUrl" {...form.register("coverImageUrl")} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="faviconUrl">图标链接</Label>
          <Input id="faviconUrl" {...form.register("faviconUrl")} />
        </div>

        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="tags">标签</Label>
          <Input
            id="tags"
            value={(watchedTags ?? []).join(", ")}
            onChange={(event) => {
              const value = event.target.value
                .split(",")
                .map((item) => item.trim())
                .filter(Boolean);
              form.setValue("tags", value, { shouldValidate: true });
            }}
            placeholder="用英文逗号分隔，如：常用, 设计, 稍后阅读"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="sortOrder">排序值</Label>
          <Input id="sortOrder" type="number" {...form.register("sortOrder", { valueAsNumber: true })} />
        </div>

        <label className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/4 px-4 py-3 text-sm text-zinc-300">
          <input type="checkbox" className="size-4 accent-indigo-500" {...form.register("isPinned")} />
          置顶显示
        </label>
      </div>

      {error ? <p className="text-sm text-rose-300">{error}</p> : null}

      <div className="flex justify-end gap-3">
        <Button type="submit" disabled={submitting}>
          {submitting ? "保存中..." : initialValues?.id ? "更新收藏" : "新增收藏"}
        </Button>
      </div>
    </form>
  );
}
