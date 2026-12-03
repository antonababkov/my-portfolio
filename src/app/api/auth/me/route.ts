import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { db } from "@/lib/db";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
  const admin = await db.admin.findUnique({
    where: { id: user.id },
    select: { email: true },
  });
  return NextResponse.json({
    authenticated: true,
    login: user.login,
    email: admin?.email ?? "",
  });
}
