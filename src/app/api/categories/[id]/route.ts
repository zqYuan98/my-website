import { NextResponse } from "next/server";
import { categoryInputSchema } from "@/lib/validators";
import { deleteCategory, updateCategory } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";

export async function PUT(request: Request, context: RouteContext<"/api/categories/[id]">) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "未授权" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const parsed = categoryInputSchema.parse(await request.json());
    updateCategory(Number(id), parsed);
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "更新分类失败" }, { status: 400 });
  }
}

export async function DELETE(_request: Request, context: RouteContext<"/api/categories/[id]">) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "未授权" }, { status: 401 });
  }

  const { id } = await context.params;
  deleteCategory(Number(id));
  return NextResponse.json({ success: true });
}
