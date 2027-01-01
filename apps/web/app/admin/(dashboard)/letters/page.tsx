import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-auth";
import { formatDate, formatTaka, type SearchParams } from "@/lib/admin-data";
import { getCampaignStats } from "@/lib/warmth-stats";
import { WARMTH } from "@/lib/warmth-campaign";
import { getCampaignCounts } from "@/lib/warmth-counts";
import { TableShell, td, th } from "@/components/admin/list-tools";
import { LetterActions } from "@/components/admin/letter-actions";
import { CampaignCountsForm } from "@/components/admin/campaign-counts-form";

export const metadata: Metadata = { title: "Victory Day campaign" };

const VIEWS = [
  { key: "PENDING", label: "Waiting for review" },
  { key: "APPROVED", label: "Approved (on the wall)" },
  { key: "REJECTED", label: "Rejected" },
] as const;
type View = (typeof VIEWS)[number]["key"];
const SHOW = 200;

export default async function LettersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireAdmin();
  const sp = await searchParams;
  const view: View = VIEWS.some((v) => v.key === sp.show) ? (sp.show as View) : "PENDING";

  const [stats, counts, rows, campaignCounts, online] = await Promise.all([
    getCampaignStats(true),
    prisma.victoryLetter.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.victoryLetter.findMany({ where: { status: view }, orderBy: { createdAt: "desc" }, take: SHOW }),
    getCampaignCounts(),
    // Online part only (confirmed shurjoPay campaign donations), so the form can show live totals.
    prisma.donation.aggregate({
      where: { campaign: WARMTH.id, status: "COMPLETED" },
      _sum: { blankets: true, sweaters: true },
    }),
  ]);
  const countOf = (s: View) => counts.find((c) => c.status === s)?._count._all ?? 0;

  const tiles = [
    ["Funded (goal 1,971)", `${stats.items.toLocaleString("en-US")} / ${stats.goal.toLocaleString("en-US")}`],
    ["Blankets · sweaters", `${stats.blankets.toLocaleString("en-US")} · ${stats.sweaters.toLocaleString("en-US")}`],
    ["Raised (completed)", formatTaka(stats.raised)],
    ["Donors", stats.donors.toLocaleString("en-US")],
    ["Distributed", `${(stats.distributed.blankets + stats.distributed.sweaters).toLocaleString("en-US")} (${stats.distributed.blankets} · ${stats.distributed.sweaters})`],
    ["Letters written", stats.letters.toLocaleString("en-US")],
    ["Volunteer sign-ups", stats.volunteers.toLocaleString("en-US")],
    ["Photo frames made", stats.frames.toLocaleString("en-US")],
  ];

  return (
    <>
      <h1 className="mb-2 font-display text-2xl font-bold text-foreground">Victory Day campaign</h1>
      <p className="mb-6 text-sm text-muted-foreground">
        Counts on the public <Link href="/victory" className="underline">/victory</Link> page (refreshed every ~20 s). Blanket {formatTaka(stats.prices.blankets)}, sweater {formatTaka(stats.prices.sweaters)}. Totals include the offline gifts entered below.
      </p>
      <CampaignCountsForm
        initial={{ offline: campaignCounts.offline, distributed: campaignCounts.distributed }}
        onlineItems={{ blankets: online._sum.blankets ?? 0, sweaters: online._sum.sweaters ?? 0 }}
        updatedAt={campaignCounts.updatedAt ? formatDate(campaignCounts.updatedAt) : null}
      />

      <dl className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {tiles.map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-border bg-card p-4">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="mt-1 font-display text-xl font-bold text-foreground">{value}</dd>
          </div>
        ))}
      </dl>

      <h2 className="mb-3 font-display text-xl font-bold text-foreground">Letters to freedom fighters</h2>
      <nav aria-label="Letter status" className="mb-4 flex flex-wrap gap-2">
        {VIEWS.map((v) => (
          <Link
            key={v.key}
            href={`?show=${v.key}`}
            aria-current={v.key === view ? "page" : undefined}
            className={`rounded-full px-3 py-1.5 text-sm font-medium ${
              v.key === view ? "bg-primary text-primary-foreground" : "border border-border text-muted-foreground hover:bg-muted"
            }`}
          >
            {v.label} ({countOf(v.key)})
          </Link>
        ))}
      </nav>

      <TableShell label="Victory Day letters" empty={rows.length === 0}>
        <thead className="border-b border-border bg-muted/40">
          <tr>
            <th scope="col" className={th}>Date (Dhaka)</th>
            <th scope="col" className={th}>From</th>
            <th scope="col" className={th}>Letter</th>
            <th scope="col" className={th}>Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((r) => (
            <tr key={r.id}>
              <td className={`${td} whitespace-nowrap`}>{formatDate(r.createdAt)}</td>
              <td className={td}>
                {r.name}
                {r.district && <div className="text-muted-foreground">{r.district}</div>}
              </td>
              <td className={`${td} max-w-xl whitespace-pre-wrap break-words`}>{r.message}</td>
              <td className={td}>
                <LetterActions id={r.id} status={r.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </TableShell>
      {rows.length === SHOW && <p className="mt-3 text-sm text-muted-foreground">Showing the newest {SHOW}.</p>}
    </>
  );
}
