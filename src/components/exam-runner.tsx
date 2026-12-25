"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { MathText } from "@/components/math-text";
import type {
  ExamGradeResult,
  McqOptionKey,
  QuestionGradeResult,
  TfStatementKey,
  UserAnswersMap,
} from "@/lib/exam";

export interface PublicMcqQuestion {
  id: string;
  part?: string;
  number: number;
  type: "mcq";
  prompt: string;
  points: number;
  options: Array<{ key: McqOptionKey; text: string }>;
}

export interface PublicTfMatrixQuestion {
  id: string;
  part?: string;
  number: number;
  type: "tf_matrix";
  prompt: string;
  scoringTable: Record<"0" | "1" | "2" | "3" | "4", number>;
  statements: Array<{ key: TfStatementKey; text: string }>;
}

export interface PublicShortAnswerQuestion {
  id: string;
  part?: string;
  number: number;
  type: "short_answer";
  prompt: string;
  points: number;
  gradingMode: "numeric" | "text";
}

export type PublicExamQuestion =
  | PublicMcqQuestion
  | PublicTfMatrixQuestion
  | PublicShortAnswerQuestion;

export interface PublicExam {
  id: string;
  title: string;
  description: string | null;
  questions: PublicExamQuestion[];
}

interface SubmitResponse {
  attemptId: string;
  submittedAt: string;
  result: ExamGradeResult;
  explanations: Record<string, string | null>;
}

interface ExamRunnerProps {
  exam: PublicExam;
}

function getQuestionTypeLabel(type: PublicExamQuestion["type"]): string {
  switch (type) {
    case "mcq":
      return "Trắc nghiệm";
    case "tf_matrix":
      return "Đúng / Sai";
    case "short_answer":
      return "Trả lời ngắn";
  }
}

function getQuestionMaxPoints(question: PublicExamQuestion): number {
  if (question.type === "tf_matrix") {
    return Math.max(...Object.values(question.scoringTable));
  }
  return question.points;
}

function isQuestionAnswered(
  question: PublicExamQuestion,
  value: UserAnswersMap[string],
): boolean {
  if (question.type === "mcq") {
    return typeof value === "string" && value.length > 0;
  }
  if (question.type === "short_answer") {
    return typeof value === "string" && value.trim().length > 0;
  }
  if (value && typeof value === "object") {
    return question.statements.every((stmt) => typeof value[stmt.key] === "boolean");
  }
  return false;
}

function formatScore(score: number): string {
  return Number.isInteger(score) ? String(score) : String(Number(score.toFixed(4)));
}

export function ExamRunner({ exam }: ExamRunnerProps) {
  const [answers, setAnswers] = useState<UserAnswersMap>({});
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submission, setSubmission] = useState<SubmitResponse | null>(null);

  const answeredCount = useMemo(
    () => exam.questions.filter((q) => isQuestionAnswered(q, answers[q.id])).length,
    [answers, exam.questions],
  );

  const resultByQuestionId = useMemo(() => {
    const map = new Map<string, QuestionGradeResult>();
    if (submission) {
      for (const qRes of submission.result.questions) {
        map.set(qRes.questionId, qRes);
      }
    }
    return map;
  }, [submission]);

  function setMcqAnswer(questionId: string, key: McqOptionKey) {
    if (submission) return;
    setAnswers((prev) => ({ ...prev, [questionId]: key }));
  }

  function setTfAnswer(questionId: string, key: TfStatementKey, value: boolean) {
    if (submission) return;
    setAnswers((prev) => {
      const current = prev[questionId];
      const nextMap: Partial<Record<TfStatementKey, boolean>> =
        current && typeof current === "object" ? { ...current } : {};
      nextMap[key] = value;
      return { ...prev, [questionId]: nextMap };
    });
  }

  function setShortAnswer(questionId: string, value: string) {
    if (submission) return;
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  }

  async function handleSubmit() {
    if (submission) return;
    const unanswered = exam.questions.length - answeredCount;
    const confirmText =
      unanswered > 0
        ? `Bạn còn ${unanswered} câu chưa trả lời đầy đủ. Vẫn muốn nộp bài?`
        : "Bạn chắc chắn muốn nộp bài để chấm điểm?";
    if (!window.confirm(confirmText)) return;

    setSubmitting(true);
    setErrorMessage(null);
    try {
      const response = await fetch(`/api/exams/${exam.id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      });

      const data = (await response.json()) as Partial<SubmitResponse> & {
        error?: string;
      };

      if (!response.ok || !data.result || !data.attemptId) {
        setErrorMessage(data.error ?? "Không thể nộp bài. Vui lòng thử lại.");
        return;
      }

      setSubmission(data as SubmitResponse);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setErrorMessage("Không thể kết nối máy chủ khi nộp bài.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleRetry() {
    setAnswers({});
    setSubmission(null);
    setErrorMessage(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Link
              href="/exams"
              className="text-sm font-medium text-blue-600 hover:underline"
            >
              ← Quay lại Kho đề
            </Link>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
              {exam.title}
            </h1>
            {exam.description && (
              <p className="mt-1 text-sm text-slate-600">{exam.description}</p>
            )}
          </div>
          <div className="rounded-xl bg-slate-100 px-4 py-2 text-right text-sm text-slate-700">
            <div>
              Đã làm: <strong>{answeredCount}</strong> / {exam.questions.length} câu
            </div>
          </div>
        </div>

        {submission && (
          <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-emerald-800">
                  Đã nộp bài và lưu kết quả tự động
                </p>
                <p className="mt-1 text-2xl font-bold text-emerald-900">
                  Điểm số: {formatScore(submission.result.totalEarned)} /{" "}
                  {formatScore(submission.result.totalMax)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`/history/${submission.attemptId}`}
                  className="rounded-lg border border-emerald-300 bg-white px-4 py-2 text-sm font-medium text-emerald-800 hover:bg-emerald-100"
                >
                  Xem chi tiết lịch sử
                </Link>
                <button
                  type="button"
                  onClick={handleRetry}
                  className="rounded-lg border border-emerald-300 bg-white px-4 py-2 text-sm font-medium text-emerald-800 hover:bg-emerald-100"
                >
                  Làm lại
                </button>
                <Link
                  href="/exams"
                  className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800"
                >
                  Về Kho đề
                </Link>
              </div>
            </div>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {errorMessage}
          </div>
        )}
      </div>

      <div className="space-y-4">
        {exam.questions.map((question) => {
          const qResult = resultByQuestionId.get(question.id);
          const explanation = submission?.explanations[question.id];
          const maxPoints = getQuestionMaxPoints(question);
          const currentValue = answers[question.id];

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
                    {getQuestionTypeLabel(question.type)}
                  </span>
                </div>
                <span className="text-xs font-medium text-slate-500">
                  {qResult ? (
                    <span
                      className={
                        qResult.earnedPoints === qResult.maxPoints
                          ? "font-semibold text-emerald-700"
                          : qResult.earnedPoints > 0
                            ? "font-semibold text-amber-700"
                            : "font-semibold text-red-700"
                      }
                    >
                      {formatScore(qResult.earnedPoints)} /{" "}
                      {formatScore(qResult.maxPoints)} điểm
                    </span>
                  ) : (
                    `Tối đa ${formatScore(maxPoints)} điểm`
                  )}
                </span>
              </div>

              <div className="mt-3 text-base text-slate-900">
                <MathText text={question.prompt} />
              </div>

              {question.type === "mcq" && (
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  {question.options.map((opt) => {
                    const selected = currentValue === opt.key;
                    const isCorrectOpt =
                      qResult?.type === "mcq" && qResult.correctAnswer === opt.key;
                    const isWrongSelected =
                      qResult?.type === "mcq" && selected && !qResult.isCorrect;

                    let styleClass =
                      "border-slate-200 bg-white hover:border-blue-300";
                    if (isCorrectOpt) {
                      styleClass =
                        "border-emerald-400 bg-emerald-50 text-emerald-900";
                    } else if (isWrongSelected) {
                      styleClass = "border-red-400 bg-red-50 text-red-900";
                    } else if (selected) {
                      styleClass = "border-blue-500 bg-blue-50 text-blue-900";
                    }

                    return (
                      <label
                        key={opt.key}
                        className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-sm transition ${styleClass} ${
                          submission ? "cursor-default" : ""
                        }`}
                      >
                        <input
                          type="radio"
                          name={`q-${question.id}`}
                          value={opt.key}
                          checked={selected}
                          disabled={Boolean(submission)}
                          onChange={() => setMcqAnswer(question.id, opt.key)}
                          className="mt-0.5"
                        />
                        <div>
                          <span className="font-semibold">{opt.key}.</span>{" "}
                          <MathText text={opt.text} />
                        </div>
                      </label>
                    );
                  })}
                </div>
              )}

              {question.type === "tf_matrix" && (
                <div className="mt-4 space-y-2">
                  {question.statements.map((stmt) => {
                    const record =
                      currentValue && typeof currentValue === "object"
                        ? currentValue
                        : {};
                    const chosen = record[stmt.key];
                    const stmtResult =
                      qResult?.type === "tf_matrix"
                        ? qResult.statements.find((s) => s.key === stmt.key)
                        : undefined;

                    return (
                      <div
                        key={stmt.key}
                        className={`flex flex-col gap-3 rounded-xl border p-3 sm:flex-row sm:items-center sm:justify-between ${
                          stmtResult
                            ? stmtResult.isCorrect
                              ? "border-emerald-300 bg-emerald-50"
                              : "border-red-300 bg-red-50"
                            : "border-slate-200 bg-slate-50/50"
                        }`}
                      >
                        <div className="text-sm text-slate-900">
                          <span className="font-semibold">{stmt.key})</span>{" "}
                          <MathText text={stmt.text} />
                          {stmtResult && (
                            <span className="ml-2 text-xs font-medium text-slate-600">
                              (Đáp án: {stmtResult.correctAnswer ? "Đúng" : "Sai"})
                            </span>
                          )}
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <button
                            type="button"
                            disabled={Boolean(submission)}
                            onClick={() => setTfAnswer(question.id, stmt.key, true)}
                            className={`rounded-lg border px-3 py-1 text-xs font-medium transition ${
                              chosen === true
                                ? "border-blue-600 bg-blue-600 text-white"
                                : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                            } disabled:opacity-80`}
                          >
                            Đúng
                          </button>
                          <button
                            type="button"
                            disabled={Boolean(submission)}
                            onClick={() => setTfAnswer(question.id, stmt.key, false)}
                            className={`rounded-lg border px-3 py-1 text-xs font-medium transition ${
                              chosen === false
                                ? "border-blue-600 bg-blue-600 text-white"
                                : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                            } disabled:opacity-80`}
                          >
                            Sai
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {question.type === "short_answer" && (
                <div className="mt-4">
                  <input
                    type="text"
                    value={typeof currentValue === "string" ? currentValue : ""}
                    disabled={Boolean(submission)}
                    onChange={(event) =>
                      setShortAnswer(question.id, event.target.value)
                    }
                    placeholder={
                      question.gradingMode === "numeric"
                        ? "Nhập đáp án số..."
                        : "Nhập câu trả lời..."
                    }
                    className="w-full max-w-sm rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-100"
                  />
                  {qResult?.type === "short_answer" && (
                    <p
                      className={`mt-2 text-sm font-medium ${
                        qResult.isCorrect ? "text-emerald-700" : "text-red-700"
                      }`}
                    >
                      {qResult.isCorrect
                        ? "Chính xác!"
                        : `Chưa đúng. Đáp án chuẩn: ${qResult.correctAnswer}`}
                    </p>
                  )}
                </div>
              )}

              {submission && explanation && (
                <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
                  <p className="font-semibold text-slate-800">Lời giải:</p>
                  <div className="mt-1">
                    <MathText text={explanation} />
                  </div>
                </div>
              )}
            </section>
          );
        })}
      </div>

      {!submission && (
        <div className="flex justify-end">
          <button
            type="button"
            disabled={submitting}
            onClick={() => void handleSubmit()}
            className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Đang chấm điểm..." : "Nộp bài"}
          </button>
        </div>
      )}
    </div>
  );
}
