import { desc, eq, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { ExamManager, type ExamSummary } from "@/components/exam-manager";
import { getDb } from "@/db";
import { exams, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function ExamsPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const db = getDb();
  const rows = await db
    .select({
      id: exams.id,
      ownerId: exams.ownerId,
      ownerUsername: users.username,
      title: exams.title,
      description: exams.description,
      schemaVersion: exams.schemaVersion,
      questionCount: sql<number>`jsonb_array_length(${exams.content}->'questions')`,
      createdAt: exams.createdAt,
      updatedAt: exams.updatedAt,
    })
    .from(exams)
    .innerJoin(users, eq(exams.ownerId, users.id))
    .orderBy(desc(exams.createdAt));

  const initialExams: ExamSummary[] = rows.map((row) => ({
    id: row.id,
    ownerId: row.ownerId,
    ownerUsername: row.ownerUsername,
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
          Kho đề dùng chung cho mọi thành viên. Bạn chỉ có thể đổi tên hoặc xoá đề thi do chính mình nạp.
        </p>
      </div>

      <ExamManager initialExams={initialExams} currentUserId={user.id} />
    </main>
  );
}
