import { NextResponse } from "next/server";
import { z } from "zod";
import { guardRequest } from "@/lib/api-guard";
import { isAdmin } from "@/lib/admin-auth";
import { MAX_COUNT } from "@/lib/warmth-campaign";
import { saveCampaignCounts } from "@/lib/warmth-counts";
import { invalidateCampaignStats } from "@/lib/warmth-stats";

export const dynamic = "force-dynamic";

const count = z.number().int().min(0).max(MAX_COUNT);
// A real calendar date, e.g. 2027-01-01 (rejects 2027-02-31).
const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((s) => {
    const d = new Date(`${s}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
  });

const schema = z
  .object({
    offline: z.object({ blankets: count, sweaters: count, donors: count }).strict(),
    distributed: z.object({ blankets: count, sweaters: count, asOf: isoDate }).strict(),
  })
  .strict();

// Save the Victory Day numbers staff manage: collected offline, and handed out so far.
export async function POST(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const blocked = guardRequest(request, "admin-campaign", { limit: 60, windowMs: 10 * 60_000 });
  if (blocked) return blocked;

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: `Use whole numbers from 0 to ${MAX_COUNT.toLocaleString("en-US")} and a valid date.` },
      { status: 400 }
    );
  }
  await saveCampaignCounts(parsed.data);
  invalidateCampaignStats();
  return NextResponse.json({ ok: true });
}
