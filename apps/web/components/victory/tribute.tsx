"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { CalendarPlus, CheckCircle, Flame } from "lucide-react";
import { useClock } from "@/lib/use-clock";
import { fmtNum, type VDict, type VLang } from "@/lib/victory-i18n";
import { WARMTH, type CampaignStats } from "@/lib/warmth-campaign";

const DONE_KEY = "sb_tribute_done";

// Whether this browser already paid its respects (the server also dedupes by cookie).
function useStoredDone(): boolean {
  return useSyncExternalStore(
    (cb) => {
      window.addEventListener("storage", cb);
      return () => window.removeEventListener("storage", cb);
    },
    () => localStorage.getItem(DONE_KEY) === "1",
    () => false
  );
}

// Google Calendar reminder for the minute itself (16:31 Dhaka = 10:31 UTC).
function calendarLink(t: VDict["tribute"]): string {
  const start = new Date(WARMTH.tributeAt);
  const end = new Date(start.getTime() + 5 * 60_000);
  const z = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const p = new URLSearchParams({
    action: "TEMPLATE",
    text: t.title,
    dates: `${z(start)}/${z(end)}`,
    // Build-time constant, so server and browser render the same link.
    details: `${t.sub}\n\n${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/victory#tribute`,
  });
  return `https://calendar.google.com/calendar/render?${p}`;
}

function split(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return [Math.floor(s / 86400), Math.floor((s % 86400) / 3600), Math.floor((s % 3600) / 60), s % 60];
}

export function Tribute({
  t,
  lang,
  stats,
  onPressed,
}: {
  t: VDict;
  lang: VLang;
  stats: CampaignStats | null;
  onPressed: () => void;
}) {
  const now = useClock();
  const storedDone = useStoredDone();
  const [justDone, setJustDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const tr = t.tribute;

  const opensAt = stats?.tributeOpensAt ?? Date.parse(WARMTH.tributeAt);
  const open = now !== null && now >= opensAt;
  const done = storedDone || justDone;

  async function press() {
    setBusy(true);
    setError(false);
    try {
      const res = await fetch("/api/victory/tribute", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error();
      localStorage.setItem(DONE_KEY, "1");
      setJustDone(true);
      if (!data.already) onPressed();
    } catch {
      setError(true);
    }
    setBusy(false);
  }

  return (
    <section id="tribute" aria-labelledby="tribute-title" className="scroll-mt-20 relative overflow-hidden bg-deep text-white py-16 lg:py-24">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-1.5 bg-flag-red" />
      <div className="relative max-w-3xl mx-auto px-4 sm:px-6 text-center">
        <p className="inline-flex items-center gap-2 text-secondary font-semibold mb-4">
          <Flame size={16} aria-hidden="true" /> {tr.label}
        </p>
        <h2 id="tribute-title" className="text-3xl sm:text-5xl font-extrabold mb-5 text-balance">{tr.title}</h2>
        <p className="text-white/80 text-lg leading-relaxed mb-10">{tr.sub}</p>

        {!open ? (
          <>
            <p className="text-sm uppercase tracking-widest text-white/60 mb-4">{tr.opensIn}</p>
            <ol className="grid grid-cols-4 gap-2 sm:gap-4 max-w-lg mx-auto mb-8" aria-live="off">
              {(now === null ? [null, null, null, null] : split(opensAt - now)).map((v, i) => (
                <li key={tr.units[i]} className="rounded-2xl bg-white/10 py-4">
                  <span className="block font-display text-3xl sm:text-5xl font-extrabold tabular-nums">
                    {v === null ? "–" : fmtNum(v, lang).padStart(2, lang === "bn" ? "০" : "0")}
                  </span>
                  <span className="block text-xs sm:text-sm text-white/70 mt-1">{tr.units[i]}</span>
                </li>
              ))}
            </ol>
            <a
              href={calendarLink(tr)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border-2 border-white/60 px-6 py-3 font-bold hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <CalendarPlus size={18} aria-hidden="true" /> {tr.remind}
            </a>
          </>
        ) : done ? (
          <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-6 py-4 text-lg font-semibold" role="status">
            <CheckCircle size={22} aria-hidden="true" className="text-secondary" /> {tr.done}
          </p>
        ) : (
          <button
            type="button"
            onClick={press}
            disabled={busy}
            className="relative inline-flex items-center justify-center gap-3 rounded-full bg-flag-red hover:bg-[#d01c35] px-10 py-5 text-xl font-extrabold text-white shadow-[0_0_0_10px_rgba(244,42,65,0.25)] motion-safe:animate-pulse disabled:opacity-60 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white"
          >
            <Flame size={24} aria-hidden="true" /> {tr.button}
          </button>
        )}

        {error && <p role="alert" className="mt-4 text-sm text-[#ffb3bc]">{tr.error}</p>}

        <p className="mt-10 text-2xl font-bold text-secondary" aria-live="polite">
          {stats ? tr.count(fmtNum(stats.tributes, lang)) : ""}
        </p>
      </div>
    </section>
  );
}

// Full-screen one-minute tribute while the clock is inside 4:31–4:32 PM on 16 December.
export function TributeMoment({ t, lang, opensAt }: { t: VDict; lang: VLang; opensAt: number | null }) {
  const now = useClock();
  const [closed, setClosed] = useState(false);
  const closeRef = useRef<HTMLAnchorElement>(null);
  const start = opensAt ?? Date.parse(WARMTH.tributeAt);
  const active = !closed && now !== null && now >= start && now < start + WARMTH.tributeMomentMs;

  useEffect(() => {
    if (!active) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setClosed(true);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active]);

  if (!active || now === null) return null;
  const left = Math.ceil((start + WARMTH.tributeMomentMs - now) / 1000);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="moment-title"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#00150f] px-6 text-center text-white"
    >
      <div className="max-w-xl">
        {/* The flag: a red sun on green, slightly left of centre as on the real flag. */}
        <div aria-hidden="true" className="relative mx-auto mb-10 aspect-[5/3] w-56 bg-flag-green shadow-2xl">
          <div className="absolute top-1/2 left-[45%] h-[60%] aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full bg-flag-red" />
        </div>
        <p id="moment-title" className="text-secondary font-semibold tracking-widest mb-4">{t.tribute.momentTitle}</p>
        <p className="text-2xl sm:text-3xl font-bold leading-snug mb-8">{t.tribute.momentLine}</p>
        <p className="font-display text-6xl font-extrabold tabular-nums mb-10" aria-hidden="true">{fmtNum(left, lang)}</p>
        <a
          ref={closeRef}
          href="#tribute"
          onClick={() => setClosed(true)}
          className="inline-flex items-center gap-2 rounded-full bg-flag-red px-8 py-4 text-lg font-bold hover:bg-[#d01c35] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white"
        >
          {t.tribute.button}
        </a>
        <button
          type="button"
          onClick={() => setClosed(true)}
          className="mt-6 block mx-auto text-sm text-white/60 underline hover:text-white"
        >
          {t.tribute.momentClose}
        </button>
      </div>
    </div>
  );
}
