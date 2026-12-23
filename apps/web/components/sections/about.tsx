"use client";

import Image from "next/image";
import { Shield, Star, CheckCircle, UserRound, Quote as QuoteIcon, PlayCircle } from "lucide-react";
import type { Dict } from "@/lib/i18n";
import { siteConfig } from "@/content/site";
import { founder, team, type TeamMember } from "@/content/team";
import { Reveal } from "@/components/reveal";
import { AboutVideos } from "@/components/sections/about-videos";

// https://youtu.be/5RkZPt3-Tug
const ABOUT_VIDEO_ID = "5RkZPt3-Tug";

function initialsOf(name: string) {
  return name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("");
}

function Avatar({ member, size }: { member: TeamMember; size: number }) {
  if (member.photo) {
    return (
      <Image
        src={member.photo}
        alt={member.name}
        width={size}
        height={size}
        className="rounded-full object-cover shrink-0"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <div
      className="shrink-0 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold"
      style={{ width: size, height: size, fontSize: size * 0.32 }}
    >
      {initialsOf(member.name)}
    </div>
  );
}

export function About({ t }: { t: Dict }) {
  return (
    <section id="about" className="py-20 lg:py-28 bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-16 items-start">
          <Reveal>
            <span className="inline-block text-primary font-semibold text-sm uppercase tracking-widest mb-3">
              {t.about.label}
            </span>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-foreground mb-6 leading-tight">
              {t.about.title}
            </h2>
            <p className="text-muted-foreground leading-relaxed mb-8">{t.about.body}</p>

            <div className="grid sm:grid-cols-2 gap-6 mb-10">
              {[
                { icon: Shield, title: t.about.mission, text: t.about.missionText, color: "text-primary" },
                { icon: Star, title: t.about.vision, text: t.about.visionText, color: "text-primary" },
              ].map(({ icon: Icon, title, text, color }) => (
                <div key={title} className="p-5 rounded-2xl bg-muted/50 dark:bg-muted/20 border border-border">
                  <Icon size={22} className={`${color} mb-3`} />
                  <h3 className="font-bold text-foreground mb-2">{title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{text}</p>
                </div>
              ))}
            </div>

            <div>
              <h3 className="font-bold text-foreground mb-3">{t.about.values}</h3>
              <div className="flex flex-wrap gap-2">
                {siteConfig.focusAreas.map((v) => (
                  <span
                    key={v}
                    className="flex items-center gap-1.5 text-sm bg-primary/10 text-primary px-3 py-1 rounded-full font-medium"
                  >
                    <CheckCircle size={12} /> {v}
                  </span>
                ))}
              </div>
            </div>

          </Reveal>


          <Reveal delay={150}>
            <div className="bg-gradient-to-br from-primary/5 to-secondary/5 dark:from-primary/10 dark:to-secondary/10 rounded-3xl p-6 border border-primary/10">
              <span className="inline-block text-primary font-semibold text-xs uppercase tracking-widest mb-4">
                {t.about.founder}
              </span>
              <QuoteIcon size={24} className="text-primary mb-3" />
              <p className="font-display text-lg italic text-foreground leading-relaxed mb-4">
                &ldquo;{t.about.founderQuote}&rdquo;
              </p>
              <div className="flex items-center gap-3 mb-4">
                <Avatar member={founder} size={48} />
                <div>
                  <div className="font-semibold text-foreground">{founder.name}</div>
                  <div className="text-xs text-muted-foreground">{founder.role}</div>
                </div>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">{t.about.founderText}</p>
            </div>

            <div className="mt-8 rounded-2xl border border-border p-6">
              <h3 className="flex items-center gap-2 font-bold text-foreground mb-4">
                <UserRound size={18} className="text-primary" /> {t.about.team}
              </h3>
              <ul className="space-y-3">
                {team.map((member) => (
                  <li key={member.name} className="flex items-center gap-3">
                    <Avatar member={member} size={36} />
                    <div>
                      <div className="text-sm font-medium text-foreground">{member.name}</div>
                      <div className="text-xs text-muted-foreground">{member.role}</div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>

        {/* Videos get their own row under both columns, so "Watch our story" and "More videos"
            start at the same height whatever the length of the text above them. */}
        <div className="mt-16 grid lg:grid-cols-2 gap-10 lg:gap-16 items-start">
          <Reveal>
            <h3 className="flex items-center gap-2 font-bold text-foreground mb-3">
              <PlayCircle size={18} className="text-primary" aria-hidden="true" /> {t.about.video}
            </h3>
            {/* youtube-nocookie: YouTube's privacy-enhanced player (no tracking cookies until play).
                Lazy, so it only loads when the visitor scrolls near it. */}
            <div className="relative aspect-video overflow-hidden rounded-2xl border border-border bg-muted shadow-sm">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${ABOUT_VIDEO_ID}?rel=0`}
                title={t.about.videoTitle}
                loading="lazy"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
                className="absolute inset-0 h-full w-full"
              />
            </div>
          </Reveal>

          <Reveal delay={150}>
            <AboutVideos t={t} />
          </Reveal>
        </div>
      </div>
    </section>
  );
}
