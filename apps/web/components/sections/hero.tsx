"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { Heart, Users } from "lucide-react";
import type { Dict } from "@/lib/i18n";
import { IMGS } from "@/lib/images";
import { useVictoryTheme } from "@/lib/use-victory-theme";
import { siteConfig } from "@/content/site";

export function Hero({ t }: { t: Dict }) {
  const years = new Date().getFullYear() - siteConfig.foundedYear;
  // During the Victory Day theme, open on the photo of children holding the national flag.
  const victory = useVictoryTheme();
  const slides = victory ? [IMGS.heroSlides[1], IMGS.heroSlides[0], IMGS.heroSlides[2]] : IMGS.heroSlides;
  const [slide, setSlide] = useState(0);
  // Autoplay stops once a visitor picks a slide, and never runs for reduced-motion users.
  const [autoplay, setAutoplay] = useState(true);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!autoplay || reduceMotion) return;
    const id = setInterval(() => setSlide((s) => (s + 1) % slides.length), 6000);
    return () => clearInterval(id);
  }, [autoplay, reduceMotion, slides.length]);

  const miniStats: [string, string][] = [
    [`${siteConfig.stats.studentsEducated.toLocaleString()}+`, t.stats.students],
    [`${siteConfig.stats.districtsReached}`, t.stats.districts],
    [`${years}+`, t.stats.years],
  ];

  return (
    <section className="relative min-h-screen flex items-center overflow-hidden">
      {slides.map((s, i) => (
        <Image
          key={s.src}
          src={s.src}
          alt={s.alt}
          aria-hidden={i !== slide}
          fill
          preload={i === 0}
          sizes="100vw"
          className={`object-cover ${s.position} transition-opacity duration-1000 motion-reduce:transition-none ${
            i === slide ? "opacity-100" : "opacity-0"
          }`}
        />
      ))}
      <div className="absolute inset-0 bg-gradient-to-r from-deep/90 via-deep/60 to-deep/10" />
      <div className="absolute inset-0 bg-deep/45 lg:hidden" />
      <motion.div
        initial={{ y: 16 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-white pt-24 pb-16"
      >
        <a
          href="#victory-day"
          className="hidden victory:inline-flex mb-6 items-center gap-2.5 rounded-full border border-white/30 bg-flag-green/85 backdrop-blur-sm py-1.5 pl-1.5 pr-4 text-sm font-semibold text-white shadow-lg shadow-black/20 transition-colors hover:bg-flag-green focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <span aria-hidden="true" className="h-6 w-6 rounded-full bg-flag-red ring-2 ring-white/80" />
          {t.victory.badge}
        </a>
        <p className="mb-6 flex items-center gap-3 text-sm font-semibold uppercase tracking-[0.18em] text-accent">
          <span aria-hidden="true" className="h-px w-8 bg-accent" />
          {t.hero.since}
        </p>
        <h1 className="font-display text-4xl sm:text-5xl lg:text-7xl font-extrabold leading-[1.05] tracking-tight mb-6 max-w-3xl text-balance">
          {t.hero.headline}
        </h1>
        <p className="text-lg sm:text-xl text-white/90 max-w-xl mb-10 leading-relaxed">{t.hero.sub}</p>
        <div className="flex flex-col sm:flex-row gap-4">
          <motion.a
            href="#donation"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.97 }}
            className="flex items-center justify-center gap-2 border-2 border-cta-foreground bg-cta hover:bg-cta-hover text-cta-foreground px-8 py-4 rounded-full font-bold text-lg transition-colors shadow-lg shadow-black/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
          >
            <Heart size={20} aria-hidden="true" /> {t.hero.cta1}
          </motion.a>
          <motion.a
            href="#volunteer"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.97 }}
            className="flex items-center justify-center gap-2 bg-white/15 hover:bg-white/25 backdrop-blur-sm border-2 border-white/40 text-white px-8 py-4 rounded-full font-bold text-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
          >
            <Users size={20} aria-hidden="true" /> {t.hero.cta2}
          </motion.a>
        </div>
        <div className="mt-14 grid grid-cols-3 max-w-xl divide-x divide-white/25 border-t border-white/25 pt-6">
          {miniStats.map(([n, l]) => (
            <div key={l} className="px-3 sm:px-6 first:pl-0">
              <div className="text-2xl sm:text-3xl font-bold font-display">{n}</div>
              <div className="text-xs sm:text-sm text-white/90 mt-1">{l}</div>
            </div>
          ))}
        </div>
      </motion.div>
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10 flex gap-2" role="group" aria-label="Hero slides">
        {slides.map((s, i) => (
          <button
            key={s.src}
            type="button"
            onClick={() => {
              setSlide(i);
              setAutoplay(false);
            }}
            aria-label={`Show slide ${i + 1} of ${slides.length}`}
            aria-current={i === slide}
            className={`h-2.5 rounded-full transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-primary ${
              i === slide ? "w-8 bg-white" : "w-2.5 bg-white/50 hover:bg-white/80"
            }`}
          />
        ))}
      </div>
    </section>
  );
}
