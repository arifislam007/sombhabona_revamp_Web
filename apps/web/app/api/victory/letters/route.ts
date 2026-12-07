import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { guardRequest } from "@/lib/api-guard";
import { notifyStaff } from "@/lib/mailer";
import { LETTER_LIMITS } from "@/lib/warmth-campaign";

export const dynamic = "force-dynamic";

const schema = z
  .object({
    name: z.string().trim().min(1).max(LETTER_LIMITS.name),
    district: z.string().trim().max(LETTER_LIMITS.district).optional(),
    message: z.string().trim().min(LETTER_LIMITS.messageMin).max(LETTER_LIMITS.messageMax),
  })
  .strict();

// The public wall: approved letters only, newest first.
export async function GET() {
  const letters = await prisma.victoryLetter.findMany({
    where: { status: "APPROVED" },
    orderBy: { createdAt: "desc" },
    take: 30,
    select: { id: true, name: true, district: true, message: true },
  });
  return NextResponse.json(
    { letters },
    { headers: { "Cache-Control": "public, max-age=30, stale-while-revalidate=60" } }
  );
}

// New letters wait for a staff member to approve them before anyone else sees them.
export async function POST(request: Request) {
  const blocked = guardRequest(request, "victory-letter", { limit: 5, windowMs: 10 * 60_000 });
  if (blocked) return blocked;

  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Please write your name and a letter of 10–500 characters." }, { status: 400 });
  }

  const letter = await prisma.victoryLetter.create({
    data: { name: parsed.data.name, district: parsed.data.district || null, message: parsed.data.message },
  });

  try {
    await notifyStaff(
      "New Victory Day letter to approve",
      `From: ${letter.name}${letter.district ? ` (${letter.district})` : ""}\n\n${letter.message}\n\nApprove or reject it in the admin area under "Letters".`
    );
  } catch (err) {
    console.error("Failed to send letter notification", { id: letter.id, err });
  }

  return NextResponse.json({ ok: true });
}
