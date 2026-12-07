import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { guardRequest } from "@/lib/api-guard";
import { tributeOpensAt } from "@/lib/warmth-campaign";

export const dynamic = "force-dynamic";

const COOKIE = "sb_tribute";

// One anonymous press per browser. Nothing personal is stored: only a random token, which also
// sits in an httpOnly cookie so the same browser cannot count twice. (Clearing cookies would
// allow another press; the per-IP limit keeps that from being scripted at scale.)
export async function POST(request: Request) {
  // Generous: whole families and offices share one IP.
  const blocked = guardRequest(request, "victory-tribute", { limit: 30, windowMs: 10 * 60_000 });
  if (blocked) return blocked;

  if (Date.now() < tributeOpensAt()) {
    return NextResponse.json({ error: "The tribute opens on 16 December at 4:31 PM." }, { status: 409 });
  }

  const store = await cookies();
  const existing = store.get(COOKIE)?.value;
  if (existing && (await prisma.tributePress.findUnique({ where: { token: existing } }))) {
    return NextResponse.json({ ok: true, already: true });
  }

  const token = randomUUID();
  await prisma.tributePress.create({ data: { token } });
  store.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 60,
    secure: (process.env.NEXT_PUBLIC_SITE_URL ?? "").startsWith("https://"),
  });
  return NextResponse.json({ ok: true, already: false });
}
