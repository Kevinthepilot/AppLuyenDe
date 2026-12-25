import { eq } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { ExamRunner, type PublicExam, type PublicExamQuestion } from "@/components/exam-runner";
import { getDb } from "@/db";
import { exams } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function TakeExamPage({ params }: PageProps) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const { id } = await params;
  if (!UUID_REGEX.test(id)) {
    notFound();
  }

  const db = getDb();
  const [examRow] = await db
    .select({
      id: exams.id,
      title: exams.title,
      description: exams.description,
      content: exams.content,
    })
    .from(exams)
    .where(eq(exams.id, id));

  if (!examRow) {
    notFound();
  }

  // Strip correct answers and explanations before sending to the client
  const publicQuestions: PublicExamQuestion[] = examRow.content.questions.map((q) => {
    if (q.type === "mcq") {
      return {
        id: q.id,
        part: q.part,
        number: q.number,
        type: "mcq",
        prompt: q.prompt,
        points: q.points,
        options: q.options,
      };
    }
    if (q.type === "tf_matrix") {
      return {
        id: q.id,
        part: q.part,
        number: q.number,
        type: "tf_matrix",
        prompt: q.prompt,
        scoringTable: q.scoringTable,
        statements: q.statements.map((s) => ({ key: s.key, text: s.text })),
      };
    }
    return {
      id: q.id,
      part: q.part,
      number: q.number,
      type: "short_answer",
      prompt: q.prompt,
      points: q.points,
      gradingMode: q.grading.mode,
    };
  });

  const publicExam: PublicExam = {
    id: examRow.id,
    title: examRow.title,
    description: examRow.description,
    questions: publicQuestions,
  };

  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <ExamRunner exam={publicExam} />
    </main>
  );
}
