import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { guardRequest } from "@/lib/api-guard";
import { isAdmin } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

const schema = z
  .object({
    id: z.string().min(1).max(40),
    status: z.enum(["APPROVED", "REJECTED", "PENDING"]),
  })
  .strict();

// Approve / reject a Victory Day letter. Only approved letters appear on the public wall.
export async function POST(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const blocked = guardRequest(request, "admin-letters", { limit: 300, windowMs: 10 * 60_000 });
  if (blocked) return blocked;

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });

  const { count } = await prisma.victoryLetter.updateMany({
    where: { id: parsed.data.id },
    data: { status: parsed.data.status },
  });
  if (count === 0) return NextResponse.json({ error: "Letter not found." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
