import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const MAX_PUBLIC_VIDEOS = 12;

// The visible videos for the About section, newest first.
export async function GET() {
  try {
    const videos = await prisma.video.findMany({
      where: { visible: true },
      orderBy: { createdAt: "desc" },
      take: MAX_PUBLIC_VIDEOS,
      select: { id: true, title: true, provider: true, videoId: true },
    });
    return NextResponse.json(
      { videos },
      { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=120" } }
    );
  } catch (err) {
    console.error("Failed to load videos", err);
    return NextResponse.json({ videos: [] }, { status: 503 });
  }
}
