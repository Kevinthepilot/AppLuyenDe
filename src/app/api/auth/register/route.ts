import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import {
  hashPassword,
  setSessionCookie,
  validateCredentialsInput,
} from "@/lib/auth";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Dữ liệu gửi lên không phải JSON hợp lệ." },
      { status: 400 },
    );
  }

  const validated = validateCredentialsInput(body);
  if (!validated.success) {
    return NextResponse.json({ error: validated.error }, { status: 400 });
  }

  try {
    const db = getDb();
    const [existing] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.username, validated.username));

    if (existing) {
      return NextResponse.json(
        { error: "Tên đăng nhập đã tồn tại. Vui lòng chọn tên khác." },
        { status: 409 },
      );
    }

    const passwordHash = hashPassword(validated.password);
    const [created] = await db
      .insert(users)
      .values({
        username: validated.username,
        passwordHash,
      })
      .returning({
        id: users.id,
        username: users.username,
      });

    await setSessionCookie(created);

    return NextResponse.json({ user: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/auth/register error:", error);
    return NextResponse.json(
      { error: "Không thể đăng ký tài khoản. Vui lòng thử lại." },
      { status: 500 },
    );
  }
}
