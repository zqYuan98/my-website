import { NextResponse } from "next/server";
import { buildImportReviewData } from "@/lib/import/review-data";
import { importRouteParamsSchema } from "@/lib/validators";

export async function GET(_request: Request, context: RouteContext<"/api/import/[jobId]">) {
  try {
    const params = importRouteParamsSchema.parse(await context.params);
    return NextResponse.json(buildImportReviewData(params.jobId));
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "获取导入任务失败" }, { status: 400 });
  }
}
