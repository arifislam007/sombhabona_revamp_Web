"use client";

import { useEffect, useState } from "react";
import { Play, Clapperboard } from "lucide-react";
import type { Dict } from "@/lib/i18n";
import { embedUrl, thumbnailUrl, type VideoRef } from "@/lib/video-links";

type Video = VideoRef & { id: string; title: string | null };

// Extra videos added by staff in the admin area (Videos tab). Each card shows a still and only
// loads the real player when tapped, so a dozen videos cost almost nothing until someone watches.
export function AboutVideos({ t }: { t: Dict }) {
  const [videos, setVideos] = useState<Video[]>([]);
  const [playing, setPlaying] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/videos")
      .then((r) => (r.ok ? r.json() : { videos: [] }))
      .then((d) => alive && setVideos(d.videos ?? []))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  if (videos.length === 0) return null;

  return (
    <div>
      <h3 className="flex items-center gap-2 font-bold text-foreground mb-3">
        <Clapperboard size={18} className="text-primary" aria-hidden="true" /> {t.about.moreVideos}
      </h3>
      <ul className="grid sm:grid-cols-2 gap-4">
        {videos.map((v) => {
          const title = v.title || t.about.videoTitle;
          const thumb = thumbnailUrl(v);
          return (
            <li key={v.id}>
              <div className="relative aspect-video overflow-hidden rounded-2xl border border-border bg-deep shadow-sm">
                {playing === v.id ? (
                  <iframe
                    src={embedUrl(v, true)}
                    title={title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                    className="absolute inset-0 h-full w-full"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setPlaying(v.id)}
                    aria-label={`${t.about.play}: ${title}`}
                    className="group absolute inset-0 flex items-center justify-center focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary focus-visible:ring-inset"
                  >
                    {thumb && (
                      // A still from YouTube's image server; next/image would need it whitelisted too.
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={thumb} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
                    )}
                    <span aria-hidden="true" className="absolute inset-0 bg-black/25 transition-colors group-hover:bg-black/10" />
                    <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-cta text-white shadow-lg transition-transform group-hover:scale-110">
                      <Play size={24} className="ml-1" fill="currentColor" aria-hidden="true" />
                    </span>
                  </button>
                )}
              </div>
              {v.title && <p className="mt-2 text-sm font-medium text-foreground line-clamp-2">{v.title}</p>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
