"use client";

import { useRouter } from "next/navigation";
import { UploadForm } from "@/components/import/upload-form";

export function ImportUploadClient() {
  const router = useRouter();

  return (
    <UploadForm
      onSubmit={async (file) => {
        const html = await file.text();
        const response = await fetch("/api/import/edge", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fileName: file.name, html }),
        });

        const data = (await response.json().catch(() => null)) as { jobId?: number; error?: string } | null;
        if (!response.ok || !data?.jobId) {
          throw new Error(data?.error ?? "导入失败");
        }

        router.push(`/admin/import/${data.jobId}`);
        router.refresh();
      }}
    />
  );
}
