import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getSessionUser, unauthorizedResponse } from "@/lib/session";
import { assertSameOrigin } from "@/lib/csrf";
import { removeUploadedFile } from "@/lib/uploads";
import { readJson } from "@/lib/body";
import { revalidateContent } from "@/lib/cache";

type Params = { params: Promise<{ id: string }> };

const PatchSchema = z.object({
  alt: z.string().min(0).max(200).optional(),
  description: z.string().min(0).max(1000).nullable().optional(),
});

export async function PATCH(request: Request, { params }: Params) {
  if (!(await getSessionUser())) {
    return unauthorizedResponse();
  }
  const csrf = assertSameOrigin(request);
  if (csrf) {
    return csrf;
  }
  const { id } = await params;

  const existing = await db.photo.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Photo not found" }, { status: 404 });
  }

  const body = await readJson(request);
  if (body instanceof NextResponse) {
    return body;
  }

  const parsed = PatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Некорректные данные" },
      { status: 400 }
    );
  }

  const data: { alt?: string; description?: string | null } = {};
  if (parsed.data.alt !== undefined) {
    data.alt = parsed.data.alt;
  }
  if (parsed.data.description !== undefined) {
    data.description = parsed.data.description;
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json(
      { error: "No fields to update provided" },
      { status: 400 }
    );
  }

  const photo = await db.photo.update({
    where: { id },
    data,
  });

  revalidateContent();

  return NextResponse.json(photo);
}

export async function DELETE(request: Request, { params }: Params) {
  if (!(await getSessionUser())) {
    return unauthorizedResponse();
  }
  const csrf = assertSameOrigin(request);
  if (csrf) {
    return csrf;
  }
  const { id } = await params;

  const existing = await db.photo.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Photo not found" }, { status: 404 });
  }

  await db.photo.delete({ where: { id } });
  await removeUploadedFile(existing.url);

  revalidateContent();

  return NextResponse.json({ ok: true });
}