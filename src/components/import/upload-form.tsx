"use client";

import { useState } from "react";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

export function UploadForm({ onSubmit }: { onSubmit: (file: File) => Promise<void> | void }) {
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) {
      setError("请选择 Edge 收藏夹 HTML 文件");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await onSubmit(file);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "导入失败");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="space-y-5" onSubmit={handleSubmit}>
      <div className="space-y-2">
        <Label htmlFor="edge-html">Edge 收藏夹 HTML 文件</Label>
        <input
          id="edge-html"
          type="file"
          accept=".html,text/html"
          className="block w-full rounded-2xl border border-white/10 bg-white/6 px-4 py-3 text-sm text-zinc-200 file:mr-4 file:rounded-full file:border-0 file:bg-indigo-500 file:px-4 file:py-2 file:text-sm file:font-medium file:text-white"
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
        />
        <p className="text-sm text-zinc-400">从 Edge 导出的书签 HTML 文件会先进入预览页，不会直接写入正式收藏。</p>
      </div>

      {error ? <p className="text-sm text-rose-300">{error}</p> : null}

      <div className="flex justify-end">
        <Button type="submit" disabled={submitting}>
          <Upload className="size-4" />
          {submitting ? "解析中..." : "开始解析"}
        </Button>
      </div>
    </form>
  );
}
