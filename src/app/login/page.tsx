import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) {
    redirect("/exams");
  }

  return (
    <main className="mx-auto flex min-h-[calc(100vh-3.5rem)] max-w-md flex-col justify-center px-6 py-12">
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Chào mừng trở lại
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Đăng nhập hoặc tạo tài khoản để lưu đề thi và lịch sử làm bài của riêng bạn.
        </p>
      </div>
      <AuthForm />
    </main>
  );
}
