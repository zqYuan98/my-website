import { NextResponse } from "next/server";
import { createAdminSession, getAdminPassword } from "@/lib/auth";
import { adminPasswordSchema } from "@/lib/validators";

export async function POST(request: Request) {
  try {
    const parsed = adminPasswordSchema.parse(await request.json());
    if (parsed.password !== getAdminPassword()) {
      return NextResponse.json({ error: "口令错误" }, { status: 401 });
    }
    await createAdminSession();
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "登录失败" }, { status: 400 });
  }
}
