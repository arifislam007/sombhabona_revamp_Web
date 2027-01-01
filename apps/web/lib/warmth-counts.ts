import { prisma } from "@/lib/prisma";
import { WARMTH, type CampaignCountsInput } from "@/lib/warmth-campaign";

// The campaign numbers staff manage in the admin area (Victory Day tab): gifts collected offline
// and how many have been handed out. One CampaignCounts row, created by its migration.

const EMPTY: CampaignCountsInput = {
  offline: { blankets: 0, sweaters: 0, donors: 0 },
  distributed: { blankets: 0, sweaters: 0, asOf: "2027-01-01" },
};

export async function getCampaignCounts(): Promise<CampaignCountsInput & { updatedAt: Date | null }> {
  const row = await prisma.campaignCounts.findUnique({ where: { id: WARMTH.id } });
  if (!row) return { ...EMPTY, updatedAt: null };
  return {
    offline: { blankets: row.offlineBlankets, sweaters: row.offlineSweaters, donors: row.offlineDonors },
    distributed: { blankets: row.distBlankets, sweaters: row.distSweaters, asOf: row.distAsOf },
    updatedAt: row.updatedAt,
  };
}

export async function saveCampaignCounts(input: CampaignCountsInput): Promise<void> {
  const data = {
    offlineBlankets: input.offline.blankets,
    offlineSweaters: input.offline.sweaters,
    offlineDonors: input.offline.donors,
    distBlankets: input.distributed.blankets,
    distSweaters: input.distributed.sweaters,
    distAsOf: input.distributed.asOf,
  };
  await prisma.campaignCounts.upsert({ where: { id: WARMTH.id }, create: { id: WARMTH.id, ...data }, update: data });
}
