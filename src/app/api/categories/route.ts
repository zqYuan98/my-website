import { NextResponse } from "next/server";
import { categoryInputSchema } from "@/lib/validators";
import { createCategory, getCategories } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";

export async function GET() {
  return NextResponse.json(getCategories());
}

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "未授权" }, { status: 401 });
  }

  try {
    const parsed = categoryInputSchema.parse(await request.json());
    const id = createCategory(parsed);
    return NextResponse.json({ id }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "新增分类失败" }, { status: 400 });
  }
}
