import { desc, sql } from "drizzle-orm";
import { ExamManager, type ExamSummary } from "@/components/exam-manager";
import { getDb } from "@/db";
import { exams } from "@/db/schema";

export const dynamic = "force-dynamic";

export default async function ExamsPage() {
  const db = getDb();
  const rows = await db
    .select({
      id: exams.id,
      title: exams.title,
      description: exams.description,
      schemaVersion: exams.schemaVersion,
      questionCount: sql<number>`jsonb_array_length(${exams.content}->'questions')`,
      createdAt: exams.createdAt,
      updatedAt: exams.updatedAt,
    })
    .from(exams)
    .orderBy(desc(exams.createdAt));

  const initialExams: ExamSummary[] = rows.map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    schemaVersion: row.schemaVersion,
    questionCount: Number(row.questionCount),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }));

  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <div className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Kho đề &amp; Nạp đề thi
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Nạp file JSON đề thi theo format chuẩn, đổi tên hoặc xoá các đề đã lưu.
        </p>
      </div>

      <ExamManager initialExams={initialExams} />
    </main>
  );
}
