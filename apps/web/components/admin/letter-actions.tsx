"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Status = "PENDING" | "APPROVED" | "REJECTED";

const btn =
  "rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";

export function LetterActions({ id, status }: { id: string; status: Status }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function set(next: Status) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/letters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: next }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "Failed.");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed.");
    }
    setBusy(false);
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {status !== "APPROVED" && (
        <button type="button" disabled={busy} onClick={() => set("APPROVED")} className={`${btn} border-primary bg-primary text-primary-foreground hover:bg-primary-hover`}>
          Approve
        </button>
      )}
      {status !== "REJECTED" && (
        <button type="button" disabled={busy} onClick={() => set("REJECTED")} className={`${btn} border-border text-foreground hover:bg-muted`}>
          Reject
        </button>
      )}
      {status !== "PENDING" && (
        <button type="button" disabled={busy} onClick={() => set("PENDING")} className={`${btn} border-transparent text-muted-foreground hover:bg-muted`}>
          Undo
        </button>
      )}
      {error && <span role="alert" className="text-xs text-destructive">{error}</span>}
    </div>
  );
}
