"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { BedDouble, Heart, Minus, Plus, Shield, Shirt } from "lucide-react";
import { fmtNum, fmtTaka, type VDict, type VLang } from "@/lib/victory-i18n";
import { MAX_PER_ITEM, WARMTH, basketTotal, type ItemCounts, type Prices, type WarmItem } from "@/lib/warmth-campaign";

// Shown until the live prices arrive; the server always charges its own prices.
const DEFAULT_PRICES: Prices = { blankets: 200, sweaters: 400 };
const ITEMS: { key: WarmItem; Icon: typeof BedDouble }[] = [
  { key: "blankets", Icon: BedDouble },
  { key: "sweaters", Icon: Shirt },
];
// Same rule as the server (shurjoPay needs a Bangladeshi mobile number).
const BD_MOBILE = /^(?:\+?88)?01[3-9]\d{8}$/;

const inputClass =
  "w-full px-4 py-2.5 rounded-xl border border-border bg-input-background text-foreground text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-primary";
const stepBtn =
  "flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-primary text-primary hover:bg-primary hover:text-primary-foreground disabled:border-border disabled:text-muted-foreground disabled:hover:bg-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2";

const clamp = (n: number) => Math.min(MAX_PER_ITEM, Math.max(0, Math.floor(Number.isFinite(n) ? n : 0)));

export function DonateForm({ t, lang, prices }: { t: VDict; lang: VLang; prices: Prices | null }) {
  const p = prices ?? DEFAULT_PRICES;
  const [items, setItems] = useState<ItemCounts>({ blankets: 1, sweaters: 0 });
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const d = t.donate;

  // Coming back from shurjoPay with the back button restores the page with `submitting` stuck on.
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => e.persisted && setSubmitting(false);
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  const total = basketTotal(items, p);
  const hasItems = items.blankets + items.sweaters > 0;
  const setQty = (key: WarmItem, n: number) => {
    setItems((cur) => ({ ...cur, [key]: clamp(n) }));
    setError(null);
  };
  // Relative to the latest value, so quick repeated taps all count.
  const step = (key: WarmItem, delta: number) => {
    setItems((cur) => ({ ...cur, [key]: clamp(cur[key] + delta) }));
    setError(null);
  };
  const summary = ITEMS.filter(({ key }) => items[key] > 0)
    .map(({ key }) => d.count[key](fmtNum(items[key], lang)))
    .join(" + ");

  async function donate(e: React.FormEvent) {
    e.preventDefault();
    const phoneOk = BD_MOBILE.test(phone.replace(/[\s-]/g, ""));
    const problem = !hasItems ? d.pickOne : !name.trim() ? d.errName : !phoneOk ? d.errPhone : null;
    if (problem) {
      setError(problem);
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/shurjopay/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ donorName: name, phone, email, campaign: WARMTH.id, items }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.checkoutURL) throw new Error(data.error);
      window.location.href = data.checkoutURL;
    } catch {
      setError(d.errStart);
      setSubmitting(false);
    }
  }

  return (
    <section id="donate" aria-labelledby="donate-title" className="scroll-mt-20 py-16 lg:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
        <div>
          <h2 id="donate-title" className="text-3xl sm:text-4xl font-extrabold text-foreground mb-4 text-balance">
            {d.title}
          </h2>
          <p className="text-muted-foreground text-lg leading-relaxed mb-8">{d.sub}</p>
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl ring-1 ring-border">
            <Image
              src="/gallery/community-victory-day.jpg"
              alt=""
              fill
              sizes="(min-width: 1024px) 40vw, 100vw"
              className="object-cover object-[50%_30%]"
            />
          </div>
        </div>

        <form onSubmit={donate} noValidate className="bg-card rounded-3xl p-6 sm:p-8 border border-border shadow-sm">
          <fieldset className="mb-5">
            <legend className="sr-only">{d.title}</legend>
            <ul className="space-y-3">
              {ITEMS.map(({ key, Icon }) => {
                const label = d.items[key];
                const qty = items[key];
                return (
                  <li
                    key={key}
                    className={`flex items-center gap-3 rounded-2xl border-2 p-3 sm:p-4 transition-colors ${
                      qty > 0 ? "border-primary bg-primary/5" : "border-border"
                    }`}
                  >
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Icon size={24} aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-bold text-foreground">{label}</span>
                      <span className="block text-sm text-muted-foreground">{d.each(fmtTaka(p[key], lang))}</span>
                    </span>
                    <span className="flex items-center gap-2">
                      <button type="button" onClick={() => step(key, -1)} disabled={qty === 0} aria-label={d.less(label)} className={stepBtn}>
                        <Minus size={16} aria-hidden="true" />
                      </button>
                      <input
                        type="text"
                        inputMode="numeric"
                        aria-label={d.qty(label)}
                        value={qty}
                        onChange={(e) => setQty(key, Number(e.target.value.replace(/[^\d]/g, "")))}
                        onFocus={(e) => e.target.select()}
                        className="h-10 w-14 rounded-xl border border-border bg-input-background text-center text-lg font-bold tabular-nums text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      />
                      <button type="button" onClick={() => step(key, 1)} disabled={qty >= MAX_PER_ITEM} aria-label={d.more(label)} className={stepBtn}>
                        <Plus size={16} aria-hidden="true" />
                      </button>
                    </span>
                  </li>
                );
              })}
            </ul>

            {/* Live total: updates as soon as a quantity changes. */}
            <div className="mt-4 flex items-end justify-between gap-3 rounded-2xl bg-deep px-5 py-4 text-white" aria-live="polite">
              <span className="min-w-0">
                <span className="block text-xs uppercase tracking-wider text-white/70">{d.total}</span>
                <span className="block text-sm text-white/90 truncate">{summary || d.pickOne}</span>
              </span>
              <span className="font-display text-3xl font-extrabold tabular-nums text-secondary">{fmtTaka(total, lang)}</span>
            </div>
          </fieldset>
          <div className="space-y-3 mb-5">
            <div>
              <label htmlFor="warmth-name" className="block text-sm font-medium text-foreground mb-1.5">{t.donate.name}</label>
              <input id="warmth-name" autoComplete="name" maxLength={100} value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label htmlFor="warmth-phone" className="block text-sm font-medium text-foreground mb-1.5">{t.donate.phone}</label>
              <input id="warmth-phone" type="tel" autoComplete="tel" inputMode="tel" placeholder="01XXXXXXXXX" maxLength={20} value={phone} onChange={(e) => setPhone(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label htmlFor="warmth-email" className="block text-sm font-medium text-foreground mb-1.5">{t.donate.email}</label>
              <input id="warmth-email" type="email" autoComplete="email" maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
            </div>
          </div>

          <p role="alert" className={error ? "mb-3 text-sm text-destructive" : "sr-only"}>{error ?? ""}</p>

          <button
            type="submit"
            disabled={submitting || !hasItems}
            className="w-full flex items-center justify-center gap-2 border-2 border-cta-foreground bg-cta hover:bg-cta-hover text-cta-foreground py-4 rounded-xl font-bold text-base shadow-lg shadow-black/15 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <Heart size={18} aria-hidden="true" />
            {submitting ? d.redirecting : d.button(fmtTaka(total, lang))}
          </button>

          <p className="text-center text-xs text-muted-foreground mt-4 flex items-center justify-center gap-1">
            <Shield size={12} aria-hidden="true" /> {t.donate.secure}
          </p>
          <div className="mt-3 rounded-xl border border-border bg-white px-2 py-2">
            <Image
              src="/payments/shurjopay-pay-with.png"
              alt="Pay with Mastercard, Visa, American Express, DBBL Nexus, UnionPay, bKash, Nagad, Rocket, Upay, Tap, OK Wallet, mCash, Islami Bank, AB Bank and Trust Bank. Powered by shurjoPay."
              width={1698}
              height={51}
              sizes="(min-width: 1024px) 560px, 100vw"
              className="block w-full h-auto"
            />
          </div>
        </form>
      </div>
    </section>
  );
}
