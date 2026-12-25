import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE_NAME = "app_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 ngày

export interface SessionUser {
  id: string;
  username: string;
}

interface SessionPayload extends SessionUser {
  exp: number;
}

function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.trim().length === 0) {
    throw new Error(
      "Thiếu biến môi trường AUTH_SECRET. Hãy cấu hình trong .env.local (local) hoặc Vercel Environment Variables.",
    );
  }
  return secret;
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;

  try {
    const derived = scryptSync(password, salt, 64);
    const storedKey = Buffer.from(keyHex, "hex");
    if (derived.length !== storedKey.length) return false;
    return timingSafeEqual(derived, storedKey);
  } catch {
    return false;
  }
}

function signPayload(encodedPayload: string): string {
  return createHmac("sha256", getAuthSecret())
    .update(encodedPayload)
    .digest("base64url");
}

export function createSessionToken(user: SessionUser): string {
  const payload: SessionPayload = {
    id: user.id,
    username: user.username,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signature = signPayload(encoded);
  return `${encoded}.${signature}`;
}

export function verifySessionToken(token: string | undefined): SessionUser | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [encoded, signature] = parts;
  if (!encoded || !signature) return null;

  try {
    const expectedSig = signPayload(encoded);
    const sigBuf = Buffer.from(signature, "utf8");
    const expectedBuf = Buffer.from(expectedSig, "utf8");
    if (sigBuf.length !== expectedBuf.length) return null;
    if (!timingSafeEqual(sigBuf, expectedBuf)) return null;

    const decoded = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8"),
    ) as Partial<SessionPayload>;

    if (
      typeof decoded.id !== "string" ||
      typeof decoded.username !== "string" ||
      typeof decoded.exp !== "number"
    ) {
      return null;
    }

    if (decoded.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }

    return {
      id: decoded.id,
      username: decoded.username,
    };
  } catch {
    return null;
  }
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export async function setSessionCookie(user: SessionUser): Promise<void> {
  const cookieStore = await cookies();
  const token = createSessionToken(user);
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export function normalizeUsername(raw: string): string {
  return raw.trim().toLocaleLowerCase("en");
}

export function validateCredentialsInput(body: unknown):
  | { success: true; username: string; password: string }
  | { success: false; error: string } {
  if (!body || typeof body !== "object") {
    return { success: false, error: "Dữ liệu gửi lên không hợp lệ." };
  }

  const { username: rawUsername, password: rawPassword } = body as {
    username?: unknown;
    password?: unknown;
  };

  if (typeof rawUsername !== "string" || typeof rawPassword !== "string") {
    return {
      success: false,
      error: "Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.",
    };
  }

  const username = normalizeUsername(rawUsername);
  if (username.length < 3 || username.length > 32) {
    return {
      success: false,
      error: "Tên đăng nhập phải từ 3 đến 32 ký tự.",
    };
  }

  if (!/^[a-z0-9._-]+$/.test(username)) {
    return {
      success: false,
      error: "Tên đăng nhập chỉ được chứa chữ thường không dấu, số, '.', '_' hoặc '-'.",
    };
  }

  if (rawPassword.length < 4) {
    return {
      success: false,
      error: "Mật khẩu phải có ít nhất 4 ký tự.",
    };
  }

  return { success: true, username, password: rawPassword };
}
