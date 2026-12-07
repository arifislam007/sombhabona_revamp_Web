"use client";

import Image from "next/image";
import { Heart } from "lucide-react";
import type { Dict } from "@/lib/i18n";
import { Reveal } from "@/components/reveal";

// Shown only while the Victory Day theme is active (`victory` class on <html>, see lib/occasion.ts).
// While hidden it is display:none, so its photos are never downloaded.
export function VictoryDay({ t }: { t: Dict }) {
  return (
    <section
      id="victory-day"
      aria-labelledby="victory-day-title"
      className="hidden victory:block relative overflow-hidden bg-deep dark:bg-deep-dark text-[#FFFDF7] py-20 lg:py-28"
    >
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-1.5 bg-flag-red" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-2 gap-12 items-center">
        <Reveal>
          <p className="mb-5 flex items-center gap-3 text-sm font-semibold uppercase tracking-[0.18em] text-accent">
            <span aria-hidden="true" className="h-px w-8 bg-accent" />
            {t.victory.label}
          </p>
          <h2
            id="victory-day-title"
            className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-[1.05] tracking-tight mb-6 text-balance"
          >
            <span className="block text-7xl sm:text-8xl lg:text-9xl text-secondary">{t.victory.number}</span>
            {t.victory.title}
          </h2>
          <p className="text-lg text-white/90 max-w-xl mb-10 leading-relaxed">{t.victory.sub}</p>
          <div className="flex flex-wrap gap-3">
            <a
              href="/victory"
              className="inline-flex items-center gap-2 border-2 border-cta-foreground bg-cta hover:bg-cta-hover text-cta-foreground px-8 py-4 rounded-full font-bold text-lg transition-colors shadow-lg shadow-black/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
            >
              <Heart size={20} aria-hidden="true" /> {t.victory.campaign}
            </a>
            <a
              href="#donation"
              className="inline-flex items-center gap-2 border-2 border-white/60 text-white hover:bg-white/10 px-8 py-4 rounded-full font-bold text-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              {t.victory.cta}
            </a>
          </div>
        </Reveal>

        <Reveal delay={150} className="relative grid grid-cols-2 gap-4 py-6">
          {/* The flag's red disc behind the photos, kept away from text and the red button. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 aspect-square w-[95%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-flag-red"
          />
          <div className="relative aspect-[3/4] overflow-hidden rounded-3xl ring-4 ring-white/20 shadow-2xl shadow-black/30 translate-y-6">
            <Image
              src="/gallery/community-victory-day.jpg"
              alt={t.victory.alt1}
              fill
              sizes="(min-width: 1024px) 25vw, 50vw"
              className="object-cover"
            />
          </div>
          <div className="relative aspect-[3/4] overflow-hidden rounded-3xl ring-4 ring-white/20 shadow-2xl shadow-black/30 -translate-y-6">
            <Image
              src="/gallery/community-victory-day-street.jpg"
              alt={t.victory.alt2}
              fill
              sizes="(min-width: 1024px) 25vw, 50vw"
              className="object-cover object-[50%_35%]"
            />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
