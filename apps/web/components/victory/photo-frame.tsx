"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Download, Lock, Share2, Sparkles } from "lucide-react";
import type { VDict } from "@/lib/victory-i18n";

// The frame is drawn on a <canvas> in the visitor's browser: the photo is never uploaded.
const SIZE = 1080; // square, the size Facebook and WhatsApp use for profile photos
const GREEN = "#006a4e";
const DEEP = "0, 59, 43";
const RED = "#f42a41";
const MINT = "#7ee0a8";
const GOLD = "#ffd166";
const FILE_NAME = "bijoy-55-sombhabona.jpg";
const COUNTED_KEY = "sb_frame_counted";

// Adds this browser to the public "photo frames made" count, once. Only a count is sent:
// never the photo or anything about the person.
function countFirstFrame(onCounted: () => void) {
  try {
    if (localStorage.getItem(COUNTED_KEY) === "1") return;
    localStorage.setItem(COUNTED_KEY, "1");
  } catch {
    return; // storage blocked (private mode): skip rather than count on every photo
  }
  onCounted();
  fetch("/api/victory/frame", { method: "POST" }).catch(() => undefined);
}

// Sombhabona's symbol (the hands and child, without the name), cut from public/logo.png.
const LOGO_SRC = "/brand/sombhabona-symbol.png";
let logoPromise: Promise<HTMLImageElement | null> | null = null;
function loadLogo(): Promise<HTMLImageElement | null> {
  logoPromise ??= new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => {
      logoPromise = null; // try again next time; meanwhile draw the frame without it
      resolve(null);
    };
    img.src = LOGO_SRC;
  });
  return logoPromise;
}

function bengaliFont(): string {
  // next/font exposes the generated family name through this CSS variable on <html>.
  const fam = getComputedStyle(document.documentElement).getPropertyValue("--font-noto-bengali").trim();
  return fam || "'Noto Sans Bengali', sans-serif";
}

function fitText(ctx: CanvasRenderingContext2D, text: string, weight: number, size: number, maxWidth: number, family: string) {
  let s = size;
  ctx.font = `${weight} ${s}px ${family}`;
  while (ctx.measureText(text).width > maxWidth && s > 24) {
    s -= 2;
    ctx.font = `${weight} ${s}px ${family}`;
  }
}

async function drawFrame(photo: ImageBitmap, donor: boolean, t: VDict["frame"]): Promise<Blob> {
  const family = bengaliFont();
  const logoReady = loadLogo();
  await Promise.all([
    document.fonts.load(`700 72px ${family}`, t.line1 + t.line1Donor + "৫৫"),
    document.fonts.load(`600 36px ${family}`, t.line2),
  ]).catch(() => undefined);

  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");

  // Photo, cropped to a square. Faces are usually in the upper part of a portrait, so bias up.
  const side = Math.min(photo.width, photo.height);
  const sx = (photo.width - side) / 2;
  const sy = Math.max(0, (photo.height - side) * 0.3);
  ctx.drawImage(photo, sx, sy, side, side, 0, 0, SIZE, SIZE);

  // Deep green fade at the bottom for the text.
  const fade = ctx.createLinearGradient(0, SIZE * 0.5, 0, SIZE);
  fade.addColorStop(0, `rgba(${DEEP}, 0)`);
  fade.addColorStop(0.55, `rgba(${DEEP}, 0.85)`);
  fade.addColorStop(1, `rgba(${DEEP}, 0.97)`);
  ctx.fillStyle = fade;
  ctx.fillRect(0, SIZE * 0.5, SIZE, SIZE * 0.5);

  // Flag-green border with a thin inner line (gold for donors).
  ctx.lineWidth = 34;
  ctx.strokeStyle = GREEN;
  ctx.strokeRect(17, 17, SIZE - 34, SIZE - 34);
  ctx.lineWidth = 4;
  ctx.strokeStyle = donor ? GOLD : "rgba(255,255,255,0.75)";
  ctx.strokeRect(46, 46, SIZE - 92, SIZE - 92);

  // The red sun of the flag, carrying "৫৫ বছর".
  const cx = SIZE - 175;
  const cy = 175;
  ctx.beginPath();
  ctx.arc(cx, cy, 118, 0, Math.PI * 2);
  ctx.fillStyle = RED;
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = "#ffffff";
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.font = `700 108px ${family}`;
  ctx.fillText("৫৫", cx, cy + 30);
  ctx.font = `600 34px ${family}`;
  ctx.fillText("বছর", cx, cy + 78);

  // Sombhabona's symbol on a white badge in the bottom-right corner.
  const logo = await logoReady;
  const badgeR = 78;
  const bx = SIZE - 86 - badgeR;
  const by = SIZE - 86 - badgeR;
  if (logo) {
    ctx.beginPath();
    ctx.arc(bx, by, badgeR, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = donor ? GOLD : GREEN;
    ctx.stroke();
    const scale = (badgeR * 1.35) / Math.max(logo.width, logo.height);
    const w = logo.width * scale;
    const h = logo.height * scale;
    ctx.drawImage(logo, bx - w / 2, by - h / 2 - 2, w, h);
  }

  // Text at the bottom, kept clear of the logo badge.
  ctx.textAlign = "left";
  const left = 86;
  const maxW = (logo ? bx - badgeR - 24 : SIZE - left) - left;
  const line1 = donor ? t.line1Donor : t.line1;
  fitText(ctx, line1, 700, donor ? 64 : 84, maxW, family);
  ctx.fillStyle = donor ? GOLD : "#ffffff";
  ctx.fillText(line1, left, SIZE - 150);
  ctx.font = `600 38px ${family}`;
  ctx.fillStyle = MINT;
  ctx.fillText(t.line2, left, SIZE - 92);

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), "image/jpeg", 0.92)
  );
}

export function PhotoFrame({
  t,
  donorUnlocked,
  onFirstFrame,
}: {
  t: VDict;
  donorUnlocked: boolean;
  onFirstFrame: () => void;
}) {
  const [photo, setPhoto] = useState<ImageBitmap | null>(null);
  const [donor, setDonor] = useState(donorUnlocked);
  const [result, setResult] = useState<{ url: string; file: File } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const f = t.frame;

  // Redraw whenever the photo, the frame style or the language changes.
  useEffect(() => {
    if (!photo) return;
    let cancelled = false;
    drawFrame(photo, donor && donorUnlocked, f)
      .then((blob) => {
        if (cancelled) return;
        const file = new File([blob], FILE_NAME, { type: "image/jpeg" });
        setResult((old) => {
          if (old) URL.revokeObjectURL(old.url);
          return { url: URL.createObjectURL(blob), file };
        });
        setBusy(false);
        countFirstFrame(onFirstFrame);
      })
      .catch(() => {
        if (!cancelled) {
          setError(true);
          setBusy(false);
        }
      });
    return () => {
      cancelled = true;
    };
    // onFirstFrame only matters once per browser; redrawing must not depend on it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photo, donor, donorUnlocked, f]);

  async function choose(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // let the same file be chosen again
    if (!file) return;
    setError(false);
    setBusy(true);
    try {
      // Applies the phone's EXIF rotation so portrait photos are not sideways.
      setPhoto(await createImageBitmap(file, { imageOrientation: "from-image" }));
    } catch {
      setError(true);
      setBusy(false);
    }
  }

  const canShare =
    result !== null && typeof navigator !== "undefined" && !!navigator.canShare?.({ files: [result.file] });

  async function share() {
    if (!result) return;
    try {
      await navigator.share({ files: [result.file], title: f.line1, text: "#বিজয়ের_উষ্ণতা #Bijoy55" });
    } catch {
      /* the visitor closed the share sheet */
    }
  }

  const btn =
    "inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 font-bold text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2";

  return (
    <section id="frame" aria-labelledby="frame-title" className="scroll-mt-20 py-16 lg:py-24 bg-muted/40 border-y border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
        <div>
          <p className="text-primary font-semibold mb-3">{f.label}</p>
          <h2 id="frame-title" className="text-3xl sm:text-4xl font-extrabold text-foreground mb-4 text-balance">{f.title}</h2>
          <p className="text-muted-foreground text-lg leading-relaxed mb-8">{f.sub}</p>

          <input ref={inputRef} id="frame-photo" type="file" accept="image/*" onChange={choose} className="sr-only" tabIndex={-1} />
          <div className="flex flex-wrap gap-3 mb-6">
            <button type="button" onClick={() => inputRef.current?.click()} className={`${btn} bg-primary text-primary-foreground hover:bg-primary-hover`}>
              <Camera size={16} aria-hidden="true" /> {photo ? f.change : f.choose}
            </button>
            {result && (
              <a href={result.url} download={FILE_NAME} className={`${btn} border-2 border-primary text-primary hover:bg-primary/10`}>
                <Download size={16} aria-hidden="true" /> {f.download}
              </a>
            )}
            {canShare && (
              <button type="button" onClick={share} className={`${btn} border-2 border-primary text-primary hover:bg-primary/10`}>
                <Share2 size={16} aria-hidden="true" /> {f.share}
              </button>
            )}
          </div>

          <label
            className={`inline-flex items-center gap-3 rounded-2xl border px-4 py-3 ${
              donorUnlocked ? "border-[#e0b43c] bg-[#fff8e1] text-[#5c4300] cursor-pointer" : "border-border text-muted-foreground"
            }`}
          >
            <input
              type="checkbox"
              checked={donor && donorUnlocked}
              disabled={!donorUnlocked}
              onChange={(e) => setDonor(e.target.checked)}
              className="h-4 w-4 accent-[#c8901a]"
            />
            {donorUnlocked ? <Sparkles size={16} aria-hidden="true" /> : <Lock size={16} aria-hidden="true" />}
            <span className="text-sm">
              <span className="font-bold">{f.donorOn}</span> · {f.donorHint}
            </span>
          </label>

          <p role="status" className={error ? "mt-4 text-sm text-destructive" : "sr-only"}>
            {error ? f.error : busy ? f.making : ""}
          </p>
        </div>

        <div className="relative mx-auto w-full max-w-md">
          <div className="aspect-square overflow-hidden rounded-3xl bg-deep shadow-2xl shadow-black/20 ring-1 ring-border">
            {result ? (
              // A blob: URL from the canvas, so next/image does not apply.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={result.url} alt={f.alt} className={`h-full w-full object-cover transition-opacity ${busy ? "opacity-60" : ""}`} />
            ) : (
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="relative flex h-full w-full flex-col items-center justify-center gap-4 text-white/80 border-[17px] border-flag-green focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary"
              >
                <span aria-hidden="true" className="absolute right-6 top-6 flex h-24 w-24 flex-col items-center justify-center rounded-full bg-flag-red ring-4 ring-white text-white">
                  <span className="text-4xl font-bold leading-none">৫৫</span>
                  <span className="text-sm">বছর</span>
                </span>
                <Camera size={40} aria-hidden="true" />
                <span className="px-8 text-center">{busy ? f.making : f.placeholder}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
