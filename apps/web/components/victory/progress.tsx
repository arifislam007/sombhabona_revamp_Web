"use client";

import { fmtNum, fmtTaka, type VDict, type VLang } from "@/lib/victory-i18n";
import type { Distribution as DistributionCounts, PublicCampaignStats } from "@/lib/warmth-campaign";

const MONTHS: Record<VLang, string[]> = {
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  bn: ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"],
};

// How much of what was collected has already reached families (entered by staff in admin).
function Distribution({ counts, funded, t, lang }: { counts: DistributionCounts; funded: number; t: VDict; lang: VLang }) {
  const { blankets, sweaters, asOf } = counts;
  const given = blankets + sweaters;
  if (given === 0) return null;
  const of = Math.max(funded, given);
  const pct = Math.min(100, (given / of) * 100);
  // Spelled out by hand: Node and browsers spell Bangla month names differently ("জানুয়ারী" vs
  // "জানুয়ারি"), which would make the server and browser disagree about the page.
  const [, month, day] = asOf.split("-").map(Number);
  const date = `${fmtNum(day, lang)} ${MONTHS[lang][month - 1]}`;

  return (
    <div className="mt-5 border-t border-[#e6efe9] pt-5">
      <div className="flex items-baseline justify-between gap-3 mb-2">
        <p className="text-sm font-semibold text-[#3d4a43]">
          {t.progress.distributed} <span className="font-normal text-[#5b6a62]">({t.progress.asOf(date)})</span>
        </p>
        <p className="text-sm text-[#5b6a62] whitespace-nowrap">
          <span className="text-2xl font-extrabold text-flag-red tabular-nums">{fmtNum(given, lang)}</span> / {fmtNum(of, lang)}
        </p>
      </div>
      <div
        role="progressbar"
        aria-label={`${t.progress.distributed} (${t.progress.asOf(date)})`}
        aria-valuemin={0}
        aria-valuemax={of}
        aria-valuenow={given}
        className="h-3 rounded-full bg-[#fde8eb] overflow-hidden"
      >
        <div className="h-full rounded-full bg-flag-red transition-[width] duration-1000 ease-out" style={{ width: `${Math.max(pct, 2)}%` }} />
      </div>
    </div>
  );
}

export function Progress({ stats, t, lang }: { stats: PublicCampaignStats | null; t: VDict; lang: VLang }) {
  const goal = stats?.goal ?? 1971;
  const funded = stats?.items ?? 0;
  const pct = Math.min(100, (funded / goal) * 100);
  const reached = funded >= goal;

  return (
    <div className="rounded-3xl bg-white text-[#14201a] p-6 sm:p-8 shadow-2xl shadow-black/30 ring-1 ring-black/5">
      <div className="flex items-center justify-between gap-3 mb-4">
        <p className="text-sm font-semibold text-[#3d4a43]">{t.progress.label}</p>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-flag-green">
          <span aria-hidden="true" className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full rounded-full bg-flag-red opacity-75 motion-safe:animate-ping" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-flag-red" />
          </span>
          {t.progress.live}
        </span>
      </div>

      <p className="flex items-baseline gap-2 flex-wrap mb-5" aria-live="polite">
        <span className="font-display text-6xl sm:text-7xl font-extrabold text-flag-green tabular-nums leading-none">
          {stats ? fmtNum(funded, lang) : "—"}
        </span>
        <span className="text-lg font-semibold text-[#3d4a43]">
          / {fmtNum(goal, lang)} {t.progress.goal}
        </span>
      </p>

      {/* Flag-coloured bar: green track filling up, with the red sun riding at its tip. */}
      <div
        role="progressbar"
        aria-label={t.progress.label}
        aria-valuemin={0}
        aria-valuemax={goal}
        aria-valuenow={funded}
        className="relative h-5 rounded-full bg-[#e6efe9] overflow-visible mb-5"
      >
        <div
          className="h-full rounded-full bg-flag-green transition-[width] duration-1000 ease-out"
          style={{ width: `${Math.max(pct, 2)}%` }}
        />
        <div
          aria-hidden="true"
          className="absolute top-1/2 h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full bg-flag-red ring-4 ring-white shadow transition-[left] duration-1000 ease-out"
          style={{ left: `${Math.max(pct, 2)}%` }}
        />
      </div>

      {reached ? (
        <p className="font-bold text-flag-green">{t.progress.reached}</p>
      ) : (
        // Hidden while WARMTH.showRaisedAndDonors is false (the server then leaves these numbers out).
        stats?.raised !== undefined &&
        stats.donors !== undefined && (
          <dl className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-[#5b6a62]">{t.progress.raised}</dt>
              <dd className="font-bold text-lg tabular-nums">{fmtTaka(stats.raised, lang)}</dd>
            </div>
            <div>
              <dt className="text-[#5b6a62]">{t.progress.donors}</dt>
              <dd className="font-bold text-lg tabular-nums">{fmtNum(stats.donors, lang)}</dd>
            </div>
          </dl>
        )
      )}
      {stats && <Distribution counts={stats.distributed} funded={funded} t={t} lang={lang} />}
    </div>
  );
}
