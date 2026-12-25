import { and, desc, eq } from "drizzle-orm";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { attempts, exams } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function formatScore(score: number): string {
  return Number.isInteger(score) ? String(score) : String(Number(score.toFixed(4)));
}

type HistoryPageProps = {
  searchParams: Promise<{ examId?: string }>;
};

export default async function HistoryPage({ searchParams }: HistoryPageProps) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const { examId } = await searchParams;
  const hasValidExamFilter = typeof examId === "string" && UUID_REGEX.test(examId);

  const db = getDb();
  const baseQuery = db
    .select({
      id: attempts.id,
      examId: attempts.examId,
      examTitle: exams.title,
      totalEarned: attempts.totalEarned,
      totalMax: attempts.totalMax,
      submittedAt: attempts.submittedAt,
    })
    .from(attempts)
    .innerJoin(exams, eq(attempts.examId, exams.id));

  const rows = hasValidExamFilter
    ? await baseQuery
        .where(and(eq(attempts.userId, user.id), eq(attempts.examId, examId)))
        .orderBy(desc(attempts.submittedAt))
    : await baseQuery
        .where(eq(attempts.userId, user.id))
        .orderBy(desc(attempts.submittedAt));

  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Lịch sử kết quả làm bài
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {hasValidExamFilter
              ? "Đang lọc các lượt làm bài của một đề cụ thể."
              : "Toàn bộ các lượt nộp bài đã được lưu tự động."}
          </p>
        </div>

        {hasValidExamFilter && (
          <Link
            href="/history"
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Xem tất cả đề
          </Link>
        )}
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        {rows.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center">
            <p className="text-sm text-slate-500">
              Chưa có lượt làm bài nào được lưu.
            </p>
            <Link
              href="/exams"
              className="mt-4 inline-flex items-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Vào Kho đề để làm bài
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-slate-200">
            {rows.map((row) => {
              const percent =
                row.totalMax > 0
                  ? Math.round((row.totalEarned / row.totalMax) * 100)
                  : 0;

              return (
                <li
                  key={row.id}
                  className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <h2 className="text-base font-semibold text-slate-900">
                      {row.examTitle}
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Nộp lúc {formatDate(row.submittedAt)}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-4">
                    <div className="text-right">
                      <p className="text-sm font-bold text-slate-900">
                        {formatScore(row.totalEarned)} / {formatScore(row.totalMax)} điểm
                      </p>
                      <p className="text-xs text-slate-500">{percent}%</p>
                    </div>
                    <Link
                      href={`/history/${row.id}`}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Xem chi tiết
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}
