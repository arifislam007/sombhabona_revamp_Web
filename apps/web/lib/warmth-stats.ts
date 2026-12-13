import { prisma } from "@/lib/prisma";
import { WARMTH, basketTotal, itemPrices, type CampaignStats } from "@/lib/warmth-campaign";

// Every visitor polls these counters, so they are computed at most once per CACHE_MS per web
// replica instead of hitting the database on every request.
const CACHE_MS = 20_000;
let cached: { at: number; value: Promise<CampaignStats> } | null = null;

async function compute(): Promise<CampaignStats> {
  const [donations, letters, volunteers, frames] = await Promise.all([
    // Only donations made through the campaign page, and only once shurjoPay confirmed them.
    prisma.donation.aggregate({
      where: { campaign: WARMTH.id, status: "COMPLETED" },
      _sum: { amount: true, blankets: true, sweaters: true },
      _count: { _all: true },
    }),
    prisma.victoryLetter.count({ where: { status: { not: "REJECTED" } } }),
    prisma.volunteerApplication.count({ where: { source: WARMTH.id } }),
    prisma.frameUse.count(),
  ]);
  const prices = itemPrices();
  // Online (confirmed shurjoPay) donations plus what was raised offline (WARMTH.raisedOffline).
  const offline = WARMTH.raisedOffline;
  const blankets = (donations._sum.blankets ?? 0) + offline.blankets;
  const sweaters = (donations._sum.sweaters ?? 0) + offline.sweaters;
  return {
    goal: WARMTH.goal,
    prices,
    blankets,
    sweaters,
    items: blankets + sweaters,
    raised: (donations._sum.amount ?? 0) + basketTotal(offline, prices),
    donors: donations._count._all + offline.donors,
    letters,
    volunteers,
    frames,
  };
}

export function getCampaignStats(): Promise<CampaignStats> {
  const now = Date.now();
  if (cached && now - cached.at < CACHE_MS) return cached.value;
  const value = compute();
  cached = { at: now, value };
  // A failed query must not be served from the cache for the next 20 seconds.
  value.catch(() => {
    if (cached?.value === value) cached = null;
  });
  return value;
}
