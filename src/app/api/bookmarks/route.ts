import { NextResponse } from "next/server";
import { bookmarkInputSchema } from "@/lib/validators";
import { createBookmark, getBookmarks } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";

export async function GET() {
  return NextResponse.json(getBookmarks({ includeHiddenCategories: true }));
}

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "未授权" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = bookmarkInputSchema.parse(body);
    const id = createBookmark(parsed);
    return NextResponse.json({ id }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "新增失败" }, { status: 400 });
  }
}
