import type { Metadata } from "next";
import { getCampaignStats } from "@/lib/warmth-stats";
import { WarmthLanding } from "@/components/victory/landing";
import type { CampaignStats } from "@/lib/warmth-campaign";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "বিজয়ের উষ্ণতা · 1,971 blankets for 1,971 families",
  description:
    "Celebrate 55 years of Victory: keep a family warm this winter, make your Victory Day photo frame, pay your respects at 4:31 PM on 16 December, and write to a freedom fighter.",
  openGraph: {
    title: "বিজয়ের উষ্ণতা · The Warmth of Victory",
    description: "1,971 blankets for 1,971 families, in honour of 1971. Join Sombhabona this Victory Day.",
    images: ["/gallery/community-victory-day.jpg"],
  },
};

export default async function VictoryPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const sp = await searchParams;
  // The page still works if the database is briefly unavailable; the counters fill in later.
  const stats: CampaignStats | null = await getCampaignStats().catch((err) => {
    console.error("Failed to load campaign stats for /victory", err);
    return null;
  });
  return <WarmthLanding initialStats={stats} thanks={sp.thanks === "1"} />;
}
