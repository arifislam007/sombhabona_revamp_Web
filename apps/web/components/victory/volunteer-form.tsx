"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { CheckCircle, Users } from "lucide-react";
import { useFormSubmit } from "@/lib/use-form-submit";
import { fmtNum, type VDict, type VLang } from "@/lib/victory-i18n";
import { WARMTH } from "@/lib/warmth-campaign";

const fieldClass =
  "w-full px-4 py-2.5 rounded-xl border border-border bg-input-background text-foreground placeholder-muted-foreground text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-primary";

const faces = [3, 5, 7, 9].map((n) => `/gallery/volunteer-face-${n}.jpg`);

export function VolunteerForm({
  t,
  lang,
  joined,
  onJoined,
}: {
  t: VDict;
  lang: VLang;
  joined: number | undefined;
  onJoined: () => void;
}) {
  const v = t.volunteer;
  const [form, setForm] = useState({ name: "", email: "", phone: "", skill: "" });
  const { status, errorMessage, submit } = useFormSubmit("/api/volunteer");

  useEffect(() => {
    if (status === "success") onJoined();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  const ready = form.name.trim() && form.email.trim() && form.phone.trim() && form.skill;

  return (
    <section id="volunteer" aria-labelledby="volunteer-title" className="scroll-mt-20 py-16 lg:py-24 bg-muted/40 border-t border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
        <div>
          <p className="text-primary font-semibold mb-3">{v.label}</p>
          <h2 id="volunteer-title" className="text-3xl sm:text-4xl font-extrabold text-foreground mb-4 text-balance">{v.title}</h2>
          <p className="text-muted-foreground text-lg leading-relaxed mb-8">{v.sub}</p>
          <div className="flex items-center gap-4">
            <ul className="flex -space-x-3" aria-hidden="true">
              {faces.map((src) => (
                <li key={src} className="relative w-12 h-12 rounded-full overflow-hidden ring-2 ring-background bg-muted">
                  <Image src={src} alt="" fill sizes="48px" className="object-cover" />
                </li>
              ))}
            </ul>
            {joined !== undefined && joined > 0 && (
              <p className="text-sm font-semibold text-primary">{v.joined(fmtNum(joined, lang))}</p>
            )}
          </div>
        </div>

        <div className="rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-sm">
          {status === "success" ? (
            <p role="status" className="flex flex-col items-center gap-3 py-10 text-center text-lg font-semibold text-foreground">
              <CheckCircle size={44} aria-hidden="true" className="text-primary" /> {v.done}
            </p>
          ) : (
            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                if (!ready) return;
                submit({ ...form, source: WARMTH.id });
              }}
              className="space-y-4"
            >
              <div>
                <label htmlFor="wv-name" className="block text-sm font-medium text-foreground mb-1.5">{v.name}</label>
                <input id="wv-name" required maxLength={100} autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={fieldClass} />
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="wv-email" className="block text-sm font-medium text-foreground mb-1.5">{v.email}</label>
                  <input id="wv-email" type="email" required maxLength={254} autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={fieldClass} />
                </div>
                <div>
                  <label htmlFor="wv-phone" className="block text-sm font-medium text-foreground mb-1.5">{v.phone}</label>
                  <input id="wv-phone" type="tel" required maxLength={20} autoComplete="tel" placeholder="01XXXXXXXXX" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={fieldClass} />
                </div>
              </div>
              <fieldset>
                <legend className="block text-sm font-medium text-foreground mb-2">{v.skill}</legend>
                <div className="flex flex-wrap gap-2">
                  {v.skills.map((s) => (
                    <button
                      key={s}
                      type="button"
                      aria-pressed={form.skill === s}
                      onClick={() => setForm({ ...form, skill: s })}
                      className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                        form.skill === s ? "border-primary bg-primary text-primary-foreground" : "border-border text-foreground hover:border-primary/50"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </fieldset>
              <p role="alert" className={status === "error" ? "text-sm text-destructive" : "sr-only"}>
                {status === "error" ? errorMessage : ""}
              </p>
              <button
                type="submit"
                disabled={status === "submitting" || !ready}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground py-3 font-bold disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              >
                <Users size={16} aria-hidden="true" /> {status === "submitting" ? v.sending : v.submit}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
