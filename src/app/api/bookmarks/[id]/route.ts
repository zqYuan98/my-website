import { NextResponse } from "next/server";
import { bookmarkInputSchema } from "@/lib/validators";
import { deleteBookmark, updateBookmark } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";

export async function PUT(request: Request, context: RouteContext<"/api/bookmarks/[id]">) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "未授权" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const parsed = bookmarkInputSchema.parse(await request.json());
    updateBookmark(Number(id), parsed);
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "更新失败" }, { status: 400 });
  }
}

export async function DELETE(_request: Request, context: RouteContext<"/api/bookmarks/[id]">) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "未授权" }, { status: 401 });
  }

  const { id } = await context.params;
  deleteBookmark(Number(id));
  return NextResponse.json({ success: true });
}
