import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "App Luyện Đề BGD&ĐT",
  description:
    "Ứng dụng web luyện đề thi theo format mới của BGD&ĐT Việt Nam (trắc nghiệm, đúng/sai, trả lời ngắn).",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
