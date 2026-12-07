"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { MotionConfig } from "framer-motion";
import { ArrowLeft, Camera, CheckCircle, Globe, Heart } from "lucide-react";
import { VT, fmtNum, type VLang } from "@/lib/victory-i18n";
import type { CampaignStats } from "@/lib/warmth-campaign";
import { Progress } from "@/components/victory/progress";
import { DonateForm } from "@/components/victory/donate-form";
import { PhotoFrame } from "@/components/victory/photo-frame";
import { Tribute, TributeMoment } from "@/components/victory/tribute";
import { Letters } from "@/components/victory/letters";
import { VolunteerForm } from "@/components/victory/volunteer-form";
import { Reveal } from "@/components/reveal";

const POLL_MS = 30_000;

export type Bump = (key: "tributes" | "letters" | "volunteers") => void;

export function WarmthLanding({ initialStats, thanks }: { initialStats: CampaignStats | null; thanks: boolean }) {
  const [lang, setLang] = useState<VLang>("bn");
  const [stats, setStats] = useState<CampaignStats | null>(initialStats);
  const t = VT[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  // Keep the counters moving while people watch the page (paused when the tab is hidden).
  useEffect(() => {
    let alive = true;
    const load = async () => {
      if (document.hidden) return;
      try {
        const res = await fetch("/api/victory/stats");
        if (res.ok && alive) setStats(await res.json());
      } catch {
        /* keep the last numbers */
      }
    };
    const id = setInterval(load, POLL_MS);
    document.addEventListener("visibilitychange", load);
    return () => {
      alive = false;
      clearInterval(id);
      document.removeEventListener("visibilitychange", load);
    };
  }, []);

  // Show the visitor's own action straight away; the next poll brings the real total.
  const bump: Bump = (key) => setStats((s) => (s ? { ...s, [key]: s[key] + 1 } : s));

  const n = (v: number | undefined) => (v === undefined ? "—" : fmtNum(v, lang));
  const tiles = [
    [n(stats?.items), t.stats.blankets, "#donate"],
    [n(stats?.tributes), t.stats.tributes, "#tribute"],
    [n(stats?.letters), t.stats.letters, "#letters"],
    [n(stats?.volunteers), t.stats.volunteers, "#volunteer"],
  ] as const;

  return (
    <MotionConfig reducedMotion="user">
      {/* `victory` applies the Victory Day colours on this page whatever the date. */}
      <div className={`victory min-h-screen bg-background text-foreground ${lang === "bn" ? "font-bengali" : "font-sans"}`}>
        <header className="sticky top-0 z-40 bg-background/95 backdrop-blur border-b border-border">
          <div
            aria-hidden="true"
            className="h-1.5 bg-[linear-gradient(90deg,var(--flag-green)_0_42%,var(--flag-red)_42%_58%,var(--flag-green)_58%)]"
          />
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
            <Link href="/" className="flex items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
              <Image src="/logo.png" alt="Sombhabona" width={656} height={194} className="h-9 w-auto" preload />
            </Link>
            <div className="flex items-center gap-2">
              <Link
                href="/"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <ArrowLeft size={14} aria-hidden="true" /> {t.back}
              </Link>
              <button
                type="button"
                onClick={() => setLang(lang === "bn" ? "en" : "bn")}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-border px-3 py-2 text-sm font-semibold text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <Globe size={14} aria-hidden="true" /> {t.langSwitch}
              </button>
              <a
                href="#donate"
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border-2 border-cta-foreground bg-cta hover:bg-cta-hover px-3 sm:px-4 py-2 text-sm font-bold text-cta-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              >
                <Heart size={14} aria-hidden="true" /> {t.hero.donate}
              </a>
            </div>
          </div>
        </header>

        <main id="main-content">
          {/* Hero + live progress */}
          <section aria-labelledby="warmth-title" className="relative overflow-hidden bg-deep text-[#FFFDF7]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-40 top-1/2 h-[560px] w-[560px] -translate-y-1/2 rounded-full bg-flag-red/90 blur-[2px] hidden lg:block"
            />
            <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-24 grid lg:grid-cols-[1.15fr_1fr] gap-10 lg:gap-14 items-center">
              <Reveal>
                <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-xs sm:text-sm font-semibold mb-6">
                  <span aria-hidden="true" className="h-2 w-2 rounded-full bg-flag-red" /> {t.hero.badge}
                </p>
                <p className="text-secondary font-semibold tracking-wide mb-3">{t.hero.kicker}</p>
                <h1 id="warmth-title" className="text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-[1.1] tracking-tight mb-6 text-balance">
                  {t.hero.title}
                </h1>
                <p className="text-lg text-white/85 max-w-xl leading-relaxed mb-8">{t.hero.sub}</p>
                <div className="flex flex-wrap gap-3">
                  <a
                    href="#donate"
                    className="inline-flex items-center gap-2 rounded-full border-2 border-cta-foreground bg-cta hover:bg-cta-hover px-7 py-3.5 font-bold text-cta-foreground shadow-lg shadow-black/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-deep"
                  >
                    <Heart size={18} aria-hidden="true" /> {t.hero.donate}
                  </a>
                  <a
                    href="#frame"
                    className="inline-flex items-center gap-2 rounded-full border-2 border-white/60 px-7 py-3.5 font-bold text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <Camera size={18} aria-hidden="true" /> {t.hero.frame}
                  </a>
                </div>
              </Reveal>

              <Reveal delay={150}>
                <Progress stats={stats} t={t} lang={lang} />
              </Reveal>
            </div>
          </section>

          {thanks && (
            <div role="status" className="bg-primary text-primary-foreground">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-start gap-3">
                <CheckCircle size={22} aria-hidden="true" className="shrink-0 mt-0.5" />
                <p className="font-medium">
                  {t.donate.thanks} <a href="#frame" className="underline font-bold">{t.donate.thanksFrame}</a>
                </p>
              </div>
            </div>
          )}

          {/* Everyone's numbers */}
          <section aria-label={t.stats.title} className="border-b border-border bg-muted/40">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
              <h2 className="sr-only">{t.stats.title}</h2>
              <ul className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {tiles.map(([value, label, href]) => (
                  <li key={href}>
                    <a
                      href={href}
                      className="block rounded-2xl bg-card border border-border px-5 py-4 hover:border-primary/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <span className="block font-display text-3xl font-extrabold text-primary tabular-nums">{value}</span>
                      <span className="block text-sm text-muted-foreground mt-1">{label}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <DonateForm t={t} lang={lang} prices={stats?.prices ?? null} />
          <PhotoFrame t={t} donorUnlocked={thanks} />
          <Tribute t={t} lang={lang} stats={stats} onPressed={() => bump("tributes")} />
          <Letters t={t} lang={lang} written={stats?.letters} onSent={() => bump("letters")} />
          <VolunteerForm t={t} lang={lang} joined={stats?.volunteers} onJoined={() => bump("volunteers")} />
        </main>

        <footer className="bg-deep text-white/70 text-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row gap-4 items-center justify-between">
            <p>{t.footer}</p>
            <Link href="/" className="underline hover:text-white">{t.back}</Link>
          </div>
        </footer>

        <TributeMoment t={t} lang={lang} opensAt={stats?.tributeOpensAt ?? null} />
      </div>
    </MotionConfig>
  );
}
