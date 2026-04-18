import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { getImportItem, getImportJob, updateImportItem } from "@/lib/db";
import { buildImportReviewData } from "@/lib/import/review-data";
import { importItemUpdateSchema, importRouteParamsSchema } from "@/lib/validators";

export async function PATCH(request: Request, context: RouteContext<"/api/import/[jobId]/items/[itemId]">) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "未授权" }, { status: 401 });
  }

  try {
    const params = importRouteParamsSchema.parse(await context.params);
    const parsed = importItemUpdateSchema.parse(await request.json());
    const job = getImportJob(params.jobId);
    if (!job) {
      throw new Error("导入任务不存在");
    }

    const item = getImportItem(params.itemId!);
    if (!item || item.jobId !== params.jobId) {
      throw new Error("导入项不存在");
    }

    updateImportItem(item.id, {
      selectedCategoryId: parsed.selectedCategoryId,
      selectedTags: parsed.selectedTags ? JSON.stringify(parsed.selectedTags) : undefined,
      decision: parsed.decision,
    });

    const review = buildImportReviewData(params.jobId);
    const updatedItem = review.items.find((entry) => entry.id === item.id);
    return NextResponse.json({ item: updatedItem });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "更新导入项失败" }, { status: 400 });
  }
}
