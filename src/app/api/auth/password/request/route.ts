import { createHash, randomBytes } from "crypto";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { getSessionUser, unauthorizedResponse } from "@/lib/session";
import { assertSameOrigin } from "@/lib/csrf";
import { readJson } from "@/lib/body";
import {
  getClientIp,
  PASSWORD_CHANGE_MAX_ATTEMPTS,
  PASSWORD_CHANGE_WINDOW_MS,
  rateLimit,
} from "@/lib/rate-limit";
import { PasswordChangeRequestSchema } from "@/lib/validation";
import { sendPasswordChangeEmail } from "@/lib/mail";

// Cost bcrypt для нового пароля админа. Держите в синхроне с BCRYPT_COST
// в prisma/seed.ts и DUMMY_HASH в src/app/api/auth/login/route.ts.
const BCRYPT_COST = 12;
const TOKEN_TTL_MS = 30 * 60_000;
const EXPIRES_MINUTES = 30;

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return unauthorizedResponse();
  }

  const csrf = assertSameOrigin(request);
  if (csrf) {
    return csrf;
  }

  const ip = getClientIp(request);
  if (
    !rateLimit(
      `password-change:${user.id}:${ip}`,
      PASSWORD_CHANGE_MAX_ATTEMPTS,
      PASSWORD_CHANGE_WINDOW_MS
    )
  ) {
    return NextResponse.json(
      { error: "Слишком много попыток. Попробуйте позже." },
      { status: 429, headers: { "Retry-After": String(PASSWORD_CHANGE_WINDOW_MS / 1000) } }
    );
  }

  const body = await readJson(request);
  if (body instanceof NextResponse) {
    return body;
  }

  const parsed = PasswordChangeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Некорректные данные" },
      { status: 400 }
    );
  }

  const admin = await db.admin.findUnique({
    where: { id: user.id },
    select: { id: true, email: true, password: true },
  });
  if (!admin) {
    return unauthorizedResponse();
  }

  if (!admin.email || !isValidEmail(admin.email)) {
    return NextResponse.json({ error: "Не задан email администратора" }, { status: 400 });
  }

  const { currentPassword, newPassword } = parsed.data;
  const passwordOk = await bcrypt.compare(currentPassword, admin.password);
  if (!passwordOk) {
    return NextResponse.json({ error: "Текущий пароль неверен" }, { status: 400 });
  }

  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const passwordHash = await bcrypt.hash(newPassword, BCRYPT_COST);
  const expiresAt = new Date(Date.now() + TOKEN_TTL_MS);

  await db.$transaction([
    db.pendingPasswordChange.deleteMany({
      where: { adminId: admin.id, consumedAt: null },
    }),
    db.pendingPasswordChange.create({
      data: { adminId: admin.id, passwordHash, tokenHash, expiresAt },
    }),
  ]);

  const origin = process.env.SITE_URL?.trim().replace(/\/+$/, "") || new URL(request.url).origin;
  const confirmUrl = `${origin}/confirm/password?token=${encodeURIComponent(token)}`;

  try {
    await sendPasswordChangeEmail({
      to: admin.email,
      confirmUrl,
      expiresMinutes: EXPIRES_MINUTES,
    });
  } catch (error) {
    console.error("Password change email failed:", error);
    await db.pendingPasswordChange.deleteMany({ where: { adminId: admin.id, tokenHash } });
    return NextResponse.json({ error: "Не удалось отправить письмо подтверждения" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
