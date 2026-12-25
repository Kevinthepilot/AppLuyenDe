import { and, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { MathText } from "@/components/math-text";
import { getDb } from "@/db";
import { attempts, exams } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import type { QuestionGradeResult } from "@/lib/exam";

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

function getTypeLabel(type: "mcq" | "tf_matrix" | "short_answer"): string {
  switch (type) {
    case "mcq":
      return "Trắc nghiệm";
    case "tf_matrix":
      return "Đúng / Sai";
    case "short_answer":
      return "Trả lời ngắn";
  }
}

type AttemptDetailPageProps = {
  params: Promise<{ attemptId: string }>;
};

export default async function AttemptDetailPage({
  params,
}: AttemptDetailPageProps) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const { attemptId } = await params;
  if (!UUID_REGEX.test(attemptId)) {
    notFound();
  }

  const db = getDb();
  const [record] = await db
    .select({
      attemptId: attempts.id,
      examId: attempts.examId,
      examTitle: exams.title,
      examContent: exams.content,
      totalEarned: attempts.totalEarned,
      totalMax: attempts.totalMax,
      result: attempts.result,
      submittedAt: attempts.submittedAt,
    })
    .from(attempts)
    .innerJoin(exams, eq(attempts.examId, exams.id))
    .where(and(eq(attempts.id, attemptId), eq(attempts.userId, user.id)));

  if (!record) {
    notFound();
  }

  const resultMap = new Map<string, QuestionGradeResult>();
  for (const qRes of record.result.questions) {
    resultMap.set(qRes.questionId, qRes);
  }

  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <Link
          href="/history"
          className="text-sm font-medium text-blue-600 hover:underline"
        >
          ← Quay lại Lịch sử
        </Link>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {record.examTitle}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Nộp lúc {formatDate(record.submittedAt)}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-emerald-50 px-4 py-2 text-right">
              <p className="text-xs font-medium text-emerald-700">Tổng điểm</p>
              <p className="text-xl font-bold text-emerald-900">
                {formatScore(record.totalEarned)} / {formatScore(record.totalMax)}
              </p>
            </div>
            <Link
              href={`/exams/${record.examId}`}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Làm lại đề này
            </Link>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {record.examContent.questions.map((question) => {
          const qRes = resultMap.get(question.id);

          return (
            <section
              key={question.id}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                    {question.part ? `Phần ${question.part} · ` : ""}Câu{" "}
                    {question.number}
                  </span>
                  <span className="rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                    {getTypeLabel(question.type)}
                  </span>
                </div>
                {qRes && (
                  <span
                    className={`text-xs font-semibold ${
                      qRes.earnedPoints === qRes.maxPoints
                        ? "text-emerald-700"
                        : qRes.earnedPoints > 0
                          ? "text-amber-700"
                          : "text-red-700"
                    }`}
                  >
                    {formatScore(qRes.earnedPoints)} / {formatScore(qRes.maxPoints)}{" "}
                    điểm
                  </span>
                )}
              </div>

              <div className="mt-3 text-base text-slate-900">
                <MathText text={question.prompt} />
              </div>

              {question.type === "mcq" && qRes?.type === "mcq" && (
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  {question.options.map((opt) => {
                    const isCorrect = opt.key === qRes.correctAnswer;
                    const isWrongPick =
                      opt.key === qRes.userAnswer && !qRes.isCorrect;

                    let styleClass = "border-slate-200 bg-white text-slate-700";
                    if (isCorrect) {
                      styleClass =
                        "border-emerald-400 bg-emerald-50 text-emerald-900";
                    } else if (isWrongPick) {
                      styleClass = "border-red-400 bg-red-50 text-red-900";
                    }

                    return (
                      <div
                        key={opt.key}
                        className={`rounded-xl border p-3 text-sm ${styleClass}`}
                      >
                        <span className="font-semibold">{opt.key}.</span>{" "}
                        <MathText text={opt.text} />
                        {isCorrect && (
                          <span className="ml-2 text-xs font-medium">(Đáp án)</span>
                        )}
                        {isWrongPick && (
                          <span className="ml-2 text-xs font-medium">(Bạn chọn)</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {question.type === "tf_matrix" && qRes?.type === "tf_matrix" && (
                <div className="mt-4 space-y-2">
                  {question.statements.map((stmt) => {
                    const sRes = qRes.statements.find((s) => s.key === stmt.key);
                    return (
                      <div
                        key={stmt.key}
                        className={`flex flex-col gap-1 rounded-xl border p-3 text-sm sm:flex-row sm:items-center sm:justify-between ${
                          sRes?.isCorrect
                            ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                            : "border-red-300 bg-red-50 text-red-900"
                        }`}
                      >
                        <div>
                          <span className="font-semibold">{stmt.key})</span>{" "}
                          <MathText text={stmt.text} />
                        </div>
                        <div className="shrink-0 text-xs font-medium">
                          Bạn chọn:{" "}
                          {sRes?.userAnswer === null || sRes?.userAnswer === undefined
                            ? "Bỏ trống"
                            : sRes.userAnswer
                              ? "Đúng"
                              : "Sai"}{" "}
                          · Đáp án: {stmt.answer ? "Đúng" : "Sai"}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {question.type === "short_answer" &&
                qRes?.type === "short_answer" && (
                  <div className="mt-4 space-y-1 text-sm">
                    <p>
                      Bạn trả lời:{" "}
                      <span
                        className={`font-semibold ${
                          qRes.isCorrect ? "text-emerald-700" : "text-red-700"
                        }`}
                      >
                        {qRes.userAnswer.trim() ? qRes.userAnswer : "(Bỏ trống)"}
                      </span>
                    </p>
                    <p>
                      Đáp án chuẩn:{" "}
                      <span className="font-semibold text-emerald-700">
                        {qRes.correctAnswer}
                      </span>
                    </p>
                  </div>
                )}

              {question.explanation && (
                <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
                  <p className="font-semibold text-slate-800">Lời giải:</p>
                  <div className="mt-1">
                    <MathText text={question.explanation} />
                  </div>
                </div>
              )}
            </section>
          );
        })}
      </div>
    </main>
  );
}
