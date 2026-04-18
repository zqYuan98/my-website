import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { reclassifyImportJob } from "@/lib/import/reclassify-import";
import { importClassifySchema, importRouteParamsSchema } from "@/lib/validators";

export async function POST(request: Request, context: RouteContext<"/api/import/[jobId]/classify">) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "未授权" }, { status: 401 });
  }

  try {
    const params = importRouteParamsSchema.parse(await context.params);
    importClassifySchema.parse(await request.json());
    return NextResponse.json(await reclassifyImportJob(params.jobId));
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "重新分类失败" }, { status: 400 });
  }
}
