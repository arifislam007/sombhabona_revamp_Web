import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { guardRequest } from "@/lib/api-guard";
import { isAdmin } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

const patchSchema = z
  .object({
    visible: z.boolean().optional(),
    title: z.string().trim().max(120).optional(),
  })
  .strict()
  .refine((d) => d.visible !== undefined || d.title !== undefined);

async function guard(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  return guardRequest(request, "admin-videos", { limit: 120, windowMs: 10 * 60_000 });
}

// Show / hide a video, or change its title.
export async function PATCH(request: Request, { params }: Ctx) {
  const blocked = await guard(request);
  if (blocked) return blocked;
  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });

  const { visible, title } = parsed.data;
  const { count } = await prisma.video.updateMany({
    where: { id: (await params).id },
    data: { ...(visible !== undefined ? { visible } : {}), ...(title !== undefined ? { title: title || null } : {}) },
  });
  if (count === 0) return NextResponse.json({ error: "Video not found." }, { status: 404 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request, { params }: Ctx) {
  const blocked = await guard(request);
  if (blocked) return blocked;
  const { count } = await prisma.video.deleteMany({ where: { id: (await params).id } });
  if (count === 0) return NextResponse.json({ error: "Video not found." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
