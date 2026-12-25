import { eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { exams } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, context: RouteContext) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Vui lòng đăng nhập để đổi tên đề thi." },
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
      { error: "Dữ liệu gửi lên không phải JSON hợp lệ." },
      { status: 400 },
    );
  }

  const rawTitle =
    body && typeof body === "object" ? (body as { title?: unknown }).title : undefined;
  const title = typeof rawTitle === "string" ? rawTitle.trim() : "";

  if (!title) {
    return NextResponse.json(
      { error: "Tên đề thi không được để trống." },
      { status: 400 },
    );
  }

  try {
    const db = getDb();
    const [existing] = await db
      .select({ id: exams.id, ownerId: exams.ownerId })
      .from(exams)
      .where(eq(exams.id, id));

    if (!existing) {
      return NextResponse.json({ error: "Không tìm thấy đề thi." }, { status: 404 });
    }

    if (existing.ownerId !== user.id) {
      return NextResponse.json(
        { error: "Bạn chỉ có thể đổi tên đề thi do mình tạo." },
        { status: 403 },
      );
    }

    const [updated] = await db
      .update(exams)
      .set({
        title,
        content: sql`jsonb_set(${exams.content}, '{title}', to_jsonb(${title}::text))`,
        updatedAt: new Date(),
      })
      .where(eq(exams.id, id))
      .returning({
        id: exams.id,
        ownerId: exams.ownerId,
        title: exams.title,
        description: exams.description,
        schemaVersion: exams.schemaVersion,
        questionCount: sql<number>`jsonb_array_length(${exams.content}->'questions')`,
        createdAt: exams.createdAt,
        updatedAt: exams.updatedAt,
      });

    return NextResponse.json({
      exam: {
        ...updated,
        ownerUsername: user.username,
      },
    });
  } catch (error) {
    console.error("PATCH /api/exams/[id] error:", error);
    return NextResponse.json(
      { error: "Không thể cập nhật tên đề thi." },
      { status: 500 },
    );
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Vui lòng đăng nhập để xoá đề thi." },
      { status: 401 },
    );
  }

  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json({ error: "Mã đề thi không hợp lệ." }, { status: 400 });
  }

  try {
    const db = getDb();
    const [existing] = await db
      .select({ id: exams.id, ownerId: exams.ownerId })
      .from(exams)
      .where(eq(exams.id, id));

    if (!existing) {
      return NextResponse.json({ error: "Không tìm thấy đề thi." }, { status: 404 });
    }

    if (existing.ownerId !== user.id) {
      return NextResponse.json(
        { error: "Bạn chỉ có thể xoá đề thi do mình tạo." },
        { status: 403 },
      );
    }

    const [deleted] = await db
      .delete(exams)
      .where(eq(exams.id, id))
      .returning({ id: exams.id });

    return NextResponse.json({ deletedId: deleted.id });
  } catch (error) {
    console.error("DELETE /api/exams/[id] error:", error);
    return NextResponse.json(
      { error: "Không thể xoá đề thi." },
      { status: 500 },
    );
  }
}
