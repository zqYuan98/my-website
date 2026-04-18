import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { createImportFromEdgeHtml } from "@/lib/import/import-service";
import { edgeImportUploadSchema } from "@/lib/validators";

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "未授权" }, { status: 401 });
  }

  try {
    const parsed = edgeImportUploadSchema.parse(await request.json());
    const result = await createImportFromEdgeHtml(parsed);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "导入失败" }, { status: 400 });
  }
}
