"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { JsonFormatGuide } from "@/components/json-format-guide";
import type { ValidationIssue } from "@/lib/exam";

export interface ExamSummary {
  id: string;
  ownerId: string;
  ownerUsername: string;
  title: string;
  description: string | null;
  schemaVersion: string;
  questionCount: number;
  createdAt: string;
  updatedAt: string;
}

interface ExamManagerProps {
  initialExams: ExamSummary[];
  currentUserId: string;
}

function formatDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function ExamManager({ initialExams, currentUserId }: ExamManagerProps) {
  const [exams, setExams] = useState<ExamSummary[]>(initialExams);
  const [customTitle, setCustomTitle] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<ValidationIssue[]>([]);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleUpload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSuccessMessage(null);
    setErrorMessage(null);
    setValidationErrors([]);

    if (!selectedFile) {
      setErrorMessage("Vui lòng chọn một file JSON đề thi.");
      return;
    }

    setSubmitting(true);
    try {
      const rawJson = await selectedFile.text();
      const response = await fetch("/api/exams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rawJson,
          title: customTitle.trim() || undefined,
        }),
      });

      const data = (await response.json()) as {
        exam?: ExamSummary;
        error?: string;
        details?: ValidationIssue[];
      };

      if (!response.ok || !data.exam) {
        setErrorMessage(data.error ?? "Không thể nạp đề thi.");
        if (Array.isArray(data.details)) {
          setValidationErrors(data.details);
        }
        return;
      }

      setExams((prev) => [data.exam!, ...prev]);
      setSuccessMessage(`Đã nạp thành công đề "${data.exam.title}".`);
      setCustomTitle("");
      setSelectedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } catch {
      setErrorMessage("Đã xảy ra lỗi khi đọc file hoặc kết nối máy chủ.");
    } finally {
      setSubmitting(false);
    }
  }

  function startRename(exam: ExamSummary) {
    setSuccessMessage(null);
    setErrorMessage(null);
    setEditingId(exam.id);
    setEditingTitle(exam.title);
  }

  function cancelRename() {
    setEditingId(null);
    setEditingTitle("");
  }

  async function saveRename(id: string) {
    const trimmed = editingTitle.trim();
    if (!trimmed) {
      setErrorMessage("Tên đề thi không được để trống.");
      return;
    }

    setBusyId(id);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const response = await fetch(`/api/exams/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: trimmed }),
      });
      const data = (await response.json()) as {
        exam?: ExamSummary;
        error?: string;
      };

      if (!response.ok || !data.exam) {
        setErrorMessage(data.error ?? "Không thể đổi tên đề thi.");
        return;
      }

      setExams((prev) =>
        prev.map((item) => (item.id === id ? data.exam! : item)),
      );
      setEditingId(null);
      setEditingTitle("");
      setSuccessMessage(`Đã đổi tên đề thành "${data.exam.title}".`);
    } catch {
      setErrorMessage("Không thể kết nối máy chủ khi đổi tên đề.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(exam: ExamSummary) {
    const confirmed = window.confirm(
      `Bạn có chắc muốn xoá đề "${exam.title}"?\nTất cả lịch sử làm bài của đề này cũng sẽ bị xoá.`,
    );
    if (!confirmed) return;

    setBusyId(exam.id);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const response = await fetch(`/api/exams/${exam.id}`, {
        method: "DELETE",
      });
      const data = (await response.json()) as { error?: string };

      if (!response.ok) {
        setErrorMessage(data.error ?? "Không thể xoá đề thi.");
        return;
      }

      setExams((prev) => prev.filter((item) => item.id !== exam.id));
      setSuccessMessage(`Đã xoá đề "${exam.title}".`);
    } catch {
      setErrorMessage("Không thể kết nối máy chủ khi xoá đề.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">
          Nạp đề thi từ file JSON
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          File JSON sẽ được kiểm tra chặt chẽ bằng Zod trước khi lưu. Nếu có
          trường thiếu hoặc sai định dạng, hệ thống sẽ báo rõ vị trí câu/trường.
        </p>

        <JsonFormatGuide />

        <form onSubmit={handleUpload} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="exam-title"
              className="block text-sm font-medium text-slate-700"
            >
              Tên đề thi (tuỳ chọn)
            </label>
            <input
              id="exam-title"
              type="text"
              value={customTitle}
              onChange={(event) => setCustomTitle(event.target.value)}
              placeholder="Để trống để dùng trường title trong file JSON"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div>
            <label
              htmlFor="exam-file"
              className="block text-sm font-medium text-slate-700"
            >
              Chọn file JSON đề thi
            </label>
            <input
              ref={fileInputRef}
              id="exam-file"
              type="file"
              accept=".json,application/json"
              onChange={(event) => {
                const file = event.target.files?.[0] ?? null;
                setSelectedFile(file);
                setErrorMessage(null);
                setValidationErrors([]);
              }}
              className="mt-1 block w-full text-sm text-slate-700 file:mr-4 file:rounded-lg file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-sm file:font-medium file:text-blue-700 hover:file:bg-blue-100"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Đang kiểm tra & nạp đề..." : "Nạp đề thi"}
          </button>
        </form>

        {successMessage && (
          <div
            role="status"
            className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
          >
            {successMessage}
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            <p className="font-medium">{errorMessage}</p>
            {validationErrors.length > 0 && (
              <ul className="mt-2 list-disc space-y-1 pl-5">
                {validationErrors.map((issue, idx) => (
                  <li key={`${issue.path}-${idx}`}>
                    <span className="font-medium">{issue.locationLabel}:</span>{" "}
                    {issue.message}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold text-slate-900">
            Danh sách đề đã nạp ({exams.length})
          </h2>
        </div>

        {exams.length === 0 ? (
          <p className="mt-4 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
            Chưa có đề thi nào. Hãy nạp file JSON đầu tiên ở khung phía trên.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-200">
            {exams.map((exam) => {
              const isEditing = editingId === exam.id;
              const isBusy = busyId === exam.id;

              return (
                <li
                  key={exam.id}
                  className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    {isEditing ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={editingTitle}
                          onChange={(event) => setEditingTitle(event.target.value)}
                          onKeyDown={(event) => {
                            if (event.key === "Enter") {
                              event.preventDefault();
                              void saveRename(exam.id);
                            } else if (event.key === "Escape") {
                              cancelRename();
                            }
                          }}
                          autoFocus
                          className="w-full max-w-md rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        />
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void saveRename(exam.id)}
                          className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60"
                        >
                          Lưu
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={cancelRename}
                          className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          Huỷ
                        </button>
                      </div>
                    ) : (
                      <h3 className="text-base font-semibold text-slate-900">
                        {exam.title}
                      </h3>
                    )}

                    {exam.description && (
                      <p className="mt-1 text-sm text-slate-600">
                        {exam.description}
                      </p>
                    )}

                    <p className="mt-1.5 text-xs text-slate-500">
                      {exam.questionCount} câu · Schema v{exam.schemaVersion} ·
                      Người tạo: <span className="font-medium text-slate-700">{exam.ownerUsername}</span> ·
                      Nạp lúc {formatDate(exam.createdAt)}
                    </p>
                  </div>

                  {!isEditing && (
                    <div className="flex shrink-0 items-center gap-2">
                      <Link
                        href={`/exams/${exam.id}`}
                        className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
                      >
                        Làm bài
                      </Link>
                      <Link
                        href={`/history?examId=${exam.id}`}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Lịch sử
                      </Link>
                      {exam.ownerId === currentUserId && (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => startRename(exam)}
                            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                          >
                            Đổi tên
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleDelete(exam)}
                            className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-60"
                          >
                            Xoá
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
