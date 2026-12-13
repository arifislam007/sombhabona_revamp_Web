import { NextResponse } from "next/server";
import { getCampaignStats } from "@/lib/warmth-stats";
import { toPublicStats } from "@/lib/warmth-campaign";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const stats = toPublicStats(await getCampaignStats());
    // Short shared cache so a proxy/CDN in front can absorb the 16 December spike too.
    return NextResponse.json(stats, { headers: { "Cache-Control": "public, max-age=15, stale-while-revalidate=30" } });
  } catch (err) {
    console.error("Failed to load campaign stats", err);
    return NextResponse.json({ error: "Unavailable." }, { status: 503 });
  }
}
