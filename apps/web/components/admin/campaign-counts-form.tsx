"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";
import { MAX_COUNT, type CampaignCountsInput } from "@/lib/warmth-campaign";

const inputClass =
  "w-full rounded-xl border border-border bg-input-background px-3 py-2 text-sm text-foreground tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-primary";

// Today's date in Dhaka as YYYY-MM-DD, for the "today" button.
const dhakaToday = () => new Date(Date.now() + 6 * 3600_000).toISOString().slice(0, 10);

function NumberField({ id, label, value, onChange }: { id: string; label: string; value: number; onChange: (n: number) => void }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs font-medium text-muted-foreground">
        {label}
      </label>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={0}
        max={MAX_COUNT}
        step={1}
        value={value}
        onChange={(e) => onChange(Math.max(0, Math.min(MAX_COUNT, Math.floor(Number(e.target.value) || 0))))}
        onFocus={(e) => e.target.select()}
        className={inputClass}
      />
    </div>
  );
}

export function CampaignCountsForm({
  initial,
  onlineItems,
  updatedAt,
}: {
  initial: CampaignCountsInput;
  onlineItems: { blankets: number; sweaters: number };
  updatedAt: string | null;
}) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const setOffline = (k: keyof CampaignCountsInput["offline"], n: number) =>
    setForm((f) => ({ ...f, offline: { ...f.offline, [k]: n } }));
  const setDist = (k: "blankets" | "sweaters", n: number) =>
    setForm((f) => ({ ...f, distributed: { ...f.distributed, [k]: n } }));

  const collected = {
    blankets: onlineItems.blankets + form.offline.blankets,
    sweaters: onlineItems.sweaters + form.offline.sweaters,
  };
  const overBlankets = form.distributed.blankets > collected.blankets;
  const overSweaters = form.distributed.sweaters > collected.sweaters;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/campaign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "Could not save.");
      setMessage({ ok: true, text: "Saved. The public page shows the new numbers within about 30 seconds." });
      router.refresh();
    } catch (err) {
      setMessage({ ok: false, text: err instanceof Error ? err.message : "Could not save." });
    }
    setBusy(false);
  }

  return (
    <form onSubmit={save} className="mb-8 rounded-2xl border border-border bg-card p-5">
      <h2 className="mb-1 font-display text-xl font-bold text-foreground">Collection &amp; distribution</h2>
      <p className="mb-5 text-sm text-muted-foreground">
        Update these as gifts come in and as blankets and sweaters are handed out. Online donations are counted
        automatically; enter only what came in outside the website.
        {updatedAt && <> Last saved {updatedAt}.</>}
      </p>

      <div className="grid gap-6 lg:grid-cols-2">
        <fieldset className="rounded-xl border border-border p-4">
          <legend className="px-1 text-sm font-semibold text-foreground">Collected offline (cash, bank, direct gifts)</legend>
          <div className="grid grid-cols-3 gap-3">
            <NumberField id="off-blankets" label="Blankets" value={form.offline.blankets} onChange={(n) => setOffline("blankets", n)} />
            <NumberField id="off-sweaters" label="Sweaters" value={form.offline.sweaters} onChange={(n) => setOffline("sweaters", n)} />
            <NumberField id="off-donors" label="Donors (people)" value={form.offline.donors} onChange={(n) => setOffline("donors", n)} />
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Total collected with online: <strong className="text-foreground">{collected.blankets.toLocaleString("en-US")}</strong> blankets ·{" "}
            <strong className="text-foreground">{collected.sweaters.toLocaleString("en-US")}</strong> sweaters (
            {(collected.blankets + collected.sweaters).toLocaleString("en-US")} of 1,971).
          </p>
        </fieldset>

        <fieldset className="rounded-xl border border-border p-4">
          <legend className="px-1 text-sm font-semibold text-foreground">Distributed to families so far</legend>
          <div className="grid grid-cols-3 gap-3">
            <NumberField id="dist-blankets" label="Blankets" value={form.distributed.blankets} onChange={(n) => setDist("blankets", n)} />
            <NumberField id="dist-sweaters" label="Sweaters" value={form.distributed.sweaters} onChange={(n) => setDist("sweaters", n)} />
            <div>
              <label htmlFor="dist-asof" className="mb-1 block text-xs font-medium text-muted-foreground">
                As of (date)
              </label>
              <input
                id="dist-asof"
                type="date"
                required
                value={form.distributed.asOf}
                onChange={(e) => setForm((f) => ({ ...f, distributed: { ...f.distributed, asOf: e.target.value } }))}
                className={inputClass}
              />
            </div>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Shown on the public card as &ldquo;এ পর্যন্ত বিতরণ&rdquo;. It is hidden while both numbers are 0.{" "}
            <button
              type="button"
              onClick={() => setForm((f) => ({ ...f, distributed: { ...f.distributed, asOf: dhakaToday() } }))}
              className="font-semibold text-primary underline-offset-2 hover:underline"
            >
              Set date to today
            </button>
          </p>
          {(overBlankets || overSweaters) && (
            <p role="alert" className="mt-2 text-xs font-medium text-destructive">
              More {overBlankets ? "blankets" : "sweaters"} handed out than collected. Please check the numbers (you can still save).
            </p>
          )}
        </fieldset>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          <Save size={14} aria-hidden="true" /> {busy ? "Saving…" : "Save numbers"}
        </button>
        <p role="status" className="text-sm">
          {message && <span className={message.ok ? "text-primary" : "text-destructive"}>{message.text}</span>}
        </p>
      </div>
    </form>
  );
}
