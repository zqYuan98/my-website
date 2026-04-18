import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { finalizeImportJob } from "@/lib/import/finalize-import";
import { importFinalizeSchema, importRouteParamsSchema } from "@/lib/validators";

export async function POST(request: Request, context: RouteContext<"/api/import/[jobId]/finalize">) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "未授权" }, { status: 401 });
  }

  try {
    const params = importRouteParamsSchema.parse(await context.params);
    importFinalizeSchema.parse(await request.json());
    const result = finalizeImportJob(params.jobId);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "确认导入失败" }, { status: 400 });
  }
}
