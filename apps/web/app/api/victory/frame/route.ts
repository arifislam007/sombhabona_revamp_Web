import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { guardRequest } from "@/lib/api-guard";

export const dynamic = "force-dynamic";

// Counts one person who made a photo frame. The page calls this once per browser (it remembers
// in localStorage); the per-IP limit stops the count from being inflated by a script.
// Nothing is stored except the time: no photo, no IP, no personal details.
export async function POST(request: Request) {
  const blocked = guardRequest(request, "victory-frame", { limit: 20, windowMs: 10 * 60_000 });
  if (blocked) return blocked;

  await prisma.frameUse.create({ data: {} });
  return NextResponse.json({ ok: true });
}
