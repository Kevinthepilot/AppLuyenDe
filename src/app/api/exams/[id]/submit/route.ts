import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { attempts, exams } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { gradeExam, type UserAnswersMap } from "@/lib/exam";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(request: Request, context: RouteContext) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Vui lòng đăng nhập để nộp bài và lưu kết quả." },
      { status: 401 },
    );
  }

  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json({ error: "Mã đề thi không hợp lệ." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Dữ liệu nộp bài không phải JSON hợp lệ." },
      { status: 400 },
    );
  }

  const rawAnswers =
    body && typeof body === "object"
      ? (body as { answers?: unknown }).answers
      : undefined;

  if (!rawAnswers || typeof rawAnswers !== "object" || Array.isArray(rawAnswers)) {
    return NextResponse.json(
      { error: "Thiếu dữ liệu câu trả lời (answers)." },
      { status: 400 },
    );
  }

  const answers = rawAnswers as UserAnswersMap;

  try {
    const db = getDb();
    const [examRow] = await db
      .select({
        id: exams.id,
        content: exams.content,
      })
      .from(exams)
      .where(eq(exams.id, id));

    if (!examRow) {
      return NextResponse.json({ error: "Không tìm thấy đề thi." }, { status: 404 });
    }

    const result = gradeExam(examRow.content, answers);

    const [attempt] = await db
      .insert(attempts)
      .values({
        examId: examRow.id,
        userId: user.id,
        answers,
        result,
        totalEarned: result.totalEarned,
        totalMax: result.totalMax,
      })
      .returning({
        id: attempts.id,
        submittedAt: attempts.submittedAt,
      });

    const explanations: Record<string, string | null> = {};
    for (const question of examRow.content.questions) {
      explanations[question.id] = question.explanation ?? null;
    }

    return NextResponse.json(
      {
        attemptId: attempt.id,
        submittedAt: attempt.submittedAt.toISOString(),
        result,
        explanations,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("POST /api/exams/[id]/submit error:", error);
    return NextResponse.json(
      { error: "Không thể chấm điểm hoặc lưu kết quả bài làm." },
      { status: 500 },
    );
  }
}
