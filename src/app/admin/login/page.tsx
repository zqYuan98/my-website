import Link from "next/link";
import { LoginForm } from "@/components/login-form";

export default function AdminLoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-[32px] border border-white/10 bg-white/6 p-8 shadow-2xl shadow-indigo-950/10">
        <div className="mb-8 space-y-3 text-center">
          <p className="text-sm uppercase tracking-[0.24em] text-indigo-300">Admin Login</p>
          <h1 className="text-3xl font-semibold text-white">进入管理后台</h1>
          <p className="text-sm leading-6 text-zinc-400">使用你在环境变量里配置的 `ADMIN_PASSWORD` 登录。</p>
        </div>
        <LoginForm />
        <div className="mt-6 text-center text-sm text-zinc-500">
          <Link href="/" className="transition hover:text-zinc-200">
            返回首页
          </Link>
        </div>
      </div>
    </main>
  );
}
