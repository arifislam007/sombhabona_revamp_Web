"use client";

import { useEffect, useState } from "react";
import { CheckCircle, Mail, Send } from "lucide-react";
import { useFormSubmit } from "@/lib/use-form-submit";
import { fmtNum, type VDict, type VLang } from "@/lib/victory-i18n";
import { LETTER_LIMITS } from "@/lib/warmth-campaign";

type Letter = { id: string; name: string; district: string | null; message: string };

const fieldClass =
  "w-full px-4 py-2.5 rounded-xl border border-border bg-input-background text-foreground placeholder-muted-foreground text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-primary";

export function Letters({
  t,
  lang,
  written,
  onSent,
}: {
  t: VDict;
  lang: VLang;
  written: number | undefined;
  onSent: () => void;
}) {
  const [form, setForm] = useState({ name: "", district: "", message: "" });
  const [wall, setWall] = useState<Letter[] | null>(null);
  const { status, errorMessage, submit } = useFormSubmit("/api/victory/letters");
  const l = t.letters;

  useEffect(() => {
    let alive = true;
    fetch("/api/victory/letters")
      .then((r) => (r.ok ? r.json() : { letters: [] }))
      .then((d) => alive && setWall(d.letters ?? []))
      .catch(() => alive && setWall([]));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (status === "success") onSent();
    // onSent only needs to run once per successful send.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  const tooShort = form.message.trim().length < LETTER_LIMITS.messageMin;

  return (
    <section id="letters" aria-labelledby="letters-title" className="scroll-mt-20 py-16 lg:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-[1fr_1.1fr] gap-10 lg:gap-16">
          <div>
            <p className="text-primary font-semibold mb-3 inline-flex items-center gap-2">
              <Mail size={16} aria-hidden="true" /> {l.label}
            </p>
            <h2 id="letters-title" className="text-3xl sm:text-4xl font-extrabold text-foreground mb-4 text-balance">{l.title}</h2>
            <p className="text-muted-foreground text-lg leading-relaxed mb-8">{l.sub}</p>

            {status === "success" ? (
              <p role="status" className="flex items-start gap-3 rounded-2xl bg-primary/10 p-5 text-foreground">
                <CheckCircle size={22} aria-hidden="true" className="text-primary shrink-0" /> {l.sent}
              </p>
            ) : (
              <form
                noValidate
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!form.name.trim() || tooShort) return;
                  submit({ name: form.name, district: form.district || undefined, message: form.message });
                }}
                className="space-y-4 rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-sm"
              >
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="letter-name" className="block text-sm font-medium text-foreground mb-1.5">{l.name}</label>
                    <input id="letter-name" required maxLength={LETTER_LIMITS.name} autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={fieldClass} />
                  </div>
                  <div>
                    <label htmlFor="letter-district" className="block text-sm font-medium text-foreground mb-1.5">{l.district}</label>
                    <input id="letter-district" maxLength={LETTER_LIMITS.district} value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} className={fieldClass} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between items-baseline mb-1.5">
                    <label htmlFor="letter-message" className="block text-sm font-medium text-foreground">{l.message}</label>
                    <span className="text-xs text-muted-foreground tabular-nums">{l.chars(form.message.length, LETTER_LIMITS.messageMax)}</span>
                  </div>
                  <textarea
                    id="letter-message"
                    required
                    rows={5}
                    maxLength={LETTER_LIMITS.messageMax}
                    placeholder={l.placeholder}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    className={`${fieldClass} resize-none`}
                  />
                </div>
                <p role="alert" className={status === "error" ? "text-sm text-destructive" : "sr-only"}>
                  {status === "error" ? errorMessage : ""}
                </p>
                <button
                  type="submit"
                  disabled={status === "submitting" || !form.name.trim() || tooShort}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground py-3 font-bold disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                >
                  <Send size={16} aria-hidden="true" /> {status === "submitting" ? l.sending : l.send}
                </button>
              </form>
            )}
          </div>

          <div>
            <div className="flex items-baseline justify-between gap-4 mb-5">
              <h3 className="text-xl font-bold text-foreground">{l.wall}</h3>
              {written !== undefined && <p className="text-sm font-semibold text-primary">{l.written(fmtNum(written, lang))}</p>}
            </div>
            {wall === null ? (
              <div className="h-64 rounded-3xl bg-muted animate-pulse" aria-hidden="true" />
            ) : wall.length === 0 ? (
              <p className="rounded-3xl border border-dashed border-border p-10 text-center text-muted-foreground">{l.empty}</p>
            ) : (
              <ul className="max-h-[560px] overflow-y-auto pr-1 columns-1 sm:columns-2 gap-4 [&>li]:mb-4" tabIndex={0} aria-label={l.wall}>
                {wall.map((w, i) => (
                  <li
                    key={w.id}
                    className={`break-inside-avoid rounded-2xl p-5 shadow-sm border ${
                      i % 3 === 0 ? "bg-[#fff8e1] border-[#f1dfa6]" : i % 3 === 1 ? "bg-[#eaf6ef] border-[#c9e6d5]" : "bg-card border-border"
                    }`}
                  >
                    <p className="text-[#22302a] leading-relaxed whitespace-pre-line break-words">“{w.message}”</p>
                    <p className="mt-3 text-sm font-semibold text-[#3d4a43]">
                      — {w.name}
                      {w.district ? `, ${w.district}` : ""}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
