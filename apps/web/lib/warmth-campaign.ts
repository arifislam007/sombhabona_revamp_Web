// "বিজয়ের উষ্ণতা / Warmth of Victory": the December 2026 Victory Day campaign (page: /victory).
// 1,971 blankets and sweaters for 1,971 families, in honour of 1971. Donors pick any mix of
// blankets and sweaters; each one counts towards the goal.
//
// Safe to import from client components: nothing here reads secrets.

export const WARMTH = {
  id: "warmth-2026",
  goal: 1971,
  // Asia/Dhaka. The campaign runs for the whole month, like the Victory Day theme.
  start: "2026-12-01T00:00:00+06:00",
  end: "2027-01-01T00:00:00+06:00",
  // Already raised outside the website (cash, bank, direct gifts). Added to the online totals on
  // the progress bar. Update these numbers as offline gifts come in, then redeploy.
  // donors = how many people gave those offline gifts (added to the online donor count).
  raisedOffline: { blankets: 80, sweaters: 1001, donors: 0 },
  // Show "সংগৃহীত" (amount raised) and "জন দাতা" (donors) on the public progress card.
  // Hidden for now; staff still see both in the admin area. Set to true to show them again.
  showRaisedAndDonors: false,
} as const;

export const LETTER_LIMITS = { name: 60, district: 60, messageMin: 10, messageMax: 500 } as const;

export type WarmItem = "blankets" | "sweaters";
export type ItemCounts = Record<WarmItem, number>;
export type Prices = Record<WarmItem, number>;

/** Most of one item a single donation can buy (keeps the total inside shurjoPay's limits). */
export const MAX_PER_ITEM = 500;

function priceFromEnv(name: string, fallback: number): number {
  const n = Number.parseInt(process.env[name] ?? "", 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

/** Price of one blanket and one sweater, in Taka. Server-side: WARMTH_BLANKET_PRICE / WARMTH_SWEATER_PRICE. */
export function itemPrices(): Prices {
  return { blankets: priceFromEnv("WARMTH_BLANKET_PRICE", 200), sweaters: priceFromEnv("WARMTH_SWEATER_PRICE", 400) };
}

/** What a basket costs. The server always recomputes this; it never trusts a total from the browser. */
export function basketTotal(items: ItemCounts, prices: Prices): number {
  return items.blankets * prices.blankets + items.sweaters * prices.sweaters;
}

export type CampaignStats = {
  goal: number; // blankets + sweaters
  prices: Prices;
  blankets: number; // funded by completed campaign donations
  sweaters: number;
  items: number; // blankets + sweaters, measured against the goal
  raised: number; // Taka, completed campaign donations
  donors: number;
  letters: number; // written (pending + approved; rejected ones are not counted)
  volunteers: number; // sign-ups through the campaign page
  frames: number; // people (browsers) who made a photo frame
};

/** What the public page and /api/victory/stats receive: raised and donors only when switched on. */
export type PublicCampaignStats = Omit<CampaignStats, "raised" | "donors"> & Partial<Pick<CampaignStats, "raised" | "donors">>;

export function toPublicStats(stats: CampaignStats): PublicCampaignStats {
  if (WARMTH.showRaisedAndDonors) return stats;
  // Leave the figures out of the response entirely, so they are not just hidden on screen.
  const rest: PublicCampaignStats = { ...stats };
  delete rest.raised;
  delete rest.donors;
  return rest;
}
