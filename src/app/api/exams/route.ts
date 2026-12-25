import { desc, eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { exams, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { validateExamJson } from "@/lib/exam";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Vui lòng đăng nhập để xem danh sách đề thi." },
      { status: 401 },
    );
  }

  try {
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

    return NextResponse.json({ exams: rows });
  } catch (error) {
    console.error("GET /api/exams error:", error);
    return NextResponse.json(
      { error: "Không thể tải danh sách đề thi. Vui lòng thử lại." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Vui lòng đăng nhập để nạp đề thi." },
      { status: 401 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        error: "Dữ liệu gửi lên không phải JSON hợp lệ.",
      },
      { status: 400 },
    );
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { error: "Dữ liệu gửi lên không hợp lệ." },
      { status: 400 },
    );
  }

  const { rawJson, title: customTitle } = body as {
    rawJson?: unknown;
    title?: unknown;
  };

  if (typeof rawJson !== "string" || !rawJson.trim()) {
    return NextResponse.json(
      {
        error: "Vui lòng chọn file JSON đề thi.",
      },
      { status: 400 },
    );
  }

  const validation = validateExamJson(rawJson);
  if (!validation.success) {
    return NextResponse.json(
      {
        error: "File JSON đề thi không hợp lệ.",
        details: validation.errors,
      },
      { status: 400 },
    );
  }

  const finalTitle =
    typeof customTitle === "string" && customTitle.trim().length > 0
      ? customTitle.trim()
      : validation.data.title;

  const content = {
    ...validation.data,
    title: finalTitle,
  };

  try {
    const db = getDb();
    const [created] = await db
      .insert(exams)
      .values({
        ownerId: user.id,
        title: finalTitle,
        description: validation.data.description ?? null,
        schemaVersion: validation.data.schemaVersion,
        content,
      })
      .returning({
        id: exams.id,
        ownerId: exams.ownerId,
        title: exams.title,
        description: exams.description,
        schemaVersion: exams.schemaVersion,
        createdAt: exams.createdAt,
        updatedAt: exams.updatedAt,
      });

    return NextResponse.json(
      {
        exam: {
          ...created,
          ownerUsername: user.username,
          questionCount: content.questions.length,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("POST /api/exams error:", error);
    return NextResponse.json(
      { error: "Không thể lưu đề thi vào cơ sở dữ liệu." },
      { status: 500 },
    );
  }
}
