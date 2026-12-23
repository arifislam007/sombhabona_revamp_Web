import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { guardRequest } from "@/lib/api-guard";
import { isAdmin } from "@/lib/admin-auth";
import { parseVideoLink } from "@/lib/video-links";

export const dynamic = "force-dynamic";

const MAX_VIDEOS = 100;

const schema = z
  .object({
    url: z.string().trim().min(1).max(500),
    title: z.string().trim().max(120).optional(),
  })
  .strict();

// Add a video from a YouTube or Google Drive link.
export async function POST(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const blocked = guardRequest(request, "admin-videos", { limit: 120, windowMs: 10 * 60_000 });
  if (blocked) return blocked;

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Please paste a link." }, { status: 400 });

  const ref = parseVideoLink(parsed.data.url);
  if (!ref) {
    return NextResponse.json(
      { error: "That doesn't look like a YouTube or Google Drive video link." },
      { status: 400 }
    );
  }
  if ((await prisma.video.count()) >= MAX_VIDEOS) {
    return NextResponse.json({ error: `You can keep up to ${MAX_VIDEOS} videos. Delete one first.` }, { status: 400 });
  }
  const exists = await prisma.video.findFirst({ where: { provider: ref.provider, videoId: ref.videoId } });
  if (exists) return NextResponse.json({ error: "This video is already in the list." }, { status: 409 });

  await prisma.video.create({ data: { ...ref, title: parsed.data.title || null } });
  return NextResponse.json({ ok: true });
}
