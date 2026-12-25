import type { Metadata } from "next";
import Link from "next/link";
import { HeaderAuth } from "@/components/header-auth";
import { getCurrentUser } from "@/lib/auth";
import "katex/dist/katex.min.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "App Luyện Đề BGD&ĐT",
  description:
    "Ứng dụng web luyện đề thi theo format mới của BGD&ĐT Việt Nam (trắc nghiệm, đúng/sai, trả lời ngắn).",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getCurrentUser();

  return (
    <html lang="vi">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex h-14 max-w-4xl items-center justify-between gap-4 px-6">
            <div className="flex items-center gap-6">
              <Link
                href="/"
                className="text-base font-bold tracking-tight text-slate-900"
              >
                App Luyện Đề
              </Link>
              <nav className="flex items-center gap-4 text-sm font-medium text-slate-600">
                <Link href="/exams" className="hover:text-slate-900">
                  Kho đề
                </Link>
                <Link href="/history" className="hover:text-slate-900">
                  Lịch sử
                </Link>
              </nav>
            </div>
            <HeaderAuth user={user} />
          </div>
        </header>
        {children}
      </body>
    </html>
  );
}
