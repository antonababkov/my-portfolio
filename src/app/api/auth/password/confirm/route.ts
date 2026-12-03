import { createHash } from "crypto";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { assertSameOrigin } from "@/lib/csrf";
import { readJson } from "@/lib/body";
import {
  getClientIp,
  PASSWORD_CONFIRM_MAX_ATTEMPTS,
  PASSWORD_CONFIRM_WINDOW_MS,
  rateLimit,
} from "@/lib/rate-limit";
import { PasswordChangeConfirmSchema } from "@/lib/validation";
import { AUTH_COOKIE } from "@/lib/auth";

export async function POST(request: Request) {
  const csrf = assertSameOrigin(request);
  if (csrf) {
    return csrf;
  }

  const ip = getClientIp(request);
  if (
    !rateLimit(
      `password-confirm:${ip}`,
      PASSWORD_CONFIRM_MAX_ATTEMPTS,
      PASSWORD_CONFIRM_WINDOW_MS
    )
  ) {
    return NextResponse.json(
      { error: "Слишком много попыток. Попробуйте позже." },
      { status: 429, headers: { "Retry-After": String(PASSWORD_CONFIRM_WINDOW_MS / 1000) } }
    );
  }

  const body = await readJson(request);
  if (body instanceof NextResponse) {
    return body;
  }

  const parsed = PasswordChangeConfirmSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Некорректные данные" },
      { status: 400 }
    );
  }

  const tokenHash = createHash("sha256").update(parsed.data.token).digest("hex");
  const pending = await db.pendingPasswordChange.findUnique({
    where: { tokenHash },
    select: { id: true, adminId: true, passwordHash: true, expiresAt: true, consumedAt: true },
  });

  if (!pending || pending.consumedAt || pending.expiresAt.getTime() <= Date.now()) {
    return NextResponse.json({ error: "Ссылка недействительна или истекла" }, { status: 400 });
  }

  const consumedAt = new Date();
  const result = await db.$transaction(async (tx) => {
    const consumed = await tx.pendingPasswordChange.updateMany({
      where: { id: pending.id, consumedAt: null, expiresAt: { gt: consumedAt } },
      data: { consumedAt },
    });
    if (consumed.count !== 1) {
      return false;
    }
    await tx.admin.update({
      where: { id: pending.adminId },
      data: {
        password: pending.passwordHash,
        tokenVersion: { increment: 1 },
      },
    });
    await tx.pendingPasswordChange.deleteMany({
      where: { adminId: pending.adminId, consumedAt: null },
    });
    return true;
  });

  if (!result) {
    return NextResponse.json({ error: "Ссылка недействительна или истекла" }, { status: 400 });
  }

  const isSecure =
    process.env.NODE_ENV === "production" ||
    request.headers.get("x-forwarded-proto") === "https";
  const response = NextResponse.json({ ok: true });
  response.cookies.set(AUTH_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecure,
    path: "/",
    maxAge: 0,
  });
  return response;
}
