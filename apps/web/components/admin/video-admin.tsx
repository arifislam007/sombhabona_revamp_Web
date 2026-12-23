"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { parseVideoLink } from "@/lib/video-links";

const inputClass =
  "w-full rounded-xl border border-border bg-input-background px-3 py-2 text-sm text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary";
const btn =
  "rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";

async function call(url: string, method: string, body?: unknown) {
  const res = await fetch(url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "Something went wrong.");
}

export function AddVideoForm() {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const recognised = url.trim() ? parseVideoLink(url) : null;

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      await call("/api/admin/videos", "POST", { url, title: title || undefined });
      setUrl("");
      setTitle("");
      setMessage({ ok: true, text: "Video added. It is now on the website." });
      router.refresh();
    } catch (err) {
      setMessage({ ok: false, text: err instanceof Error ? err.message : "Could not add the video." });
    }
    setBusy(false);
  }

  return (
    <form onSubmit={add} className="mb-8 rounded-2xl border border-border bg-card p-5">
      <h2 className="mb-1 font-bold text-foreground">Add a video</h2>
      <p className="mb-4 text-sm text-muted-foreground">
        Paste a YouTube link or a Google Drive video link. For Drive, set sharing to{" "}
        <strong>Anyone with the link → Viewer</strong>, otherwise visitors cannot play it.
      </p>
      <div className="grid gap-3 md:grid-cols-[2fr_1fr_auto] md:items-end">
        <div>
          <label htmlFor="video-url" className="mb-1 block text-xs font-medium text-muted-foreground">
            Video link
          </label>
          <input
            id="video-url"
            required
            maxLength={500}
            placeholder="https://youtu.be/… or https://drive.google.com/file/d/…"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="video-title" className="mb-1 block text-xs font-medium text-muted-foreground">
            Title (optional)
          </label>
          <input id="video-title" maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} />
        </div>
        <button
          type="submit"
          disabled={busy || !recognised}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          <Plus size={14} aria-hidden="true" /> {busy ? "Adding…" : "Add video"}
        </button>
      </div>
      <p role="status" className="mt-2 min-h-5 text-xs">
        {message ? (
          <span className={message.ok ? "text-primary" : "text-destructive"}>{message.text}</span>
        ) : url.trim() ? (
          recognised ? (
            <span className="text-primary">Recognised: {recognised.provider === "YOUTUBE" ? "YouTube" : "Google Drive"} video</span>
          ) : (
            <span className="text-destructive">Not a YouTube or Google Drive video link yet.</span>
          )
        ) : null}
      </p>
    </form>
  );
}

export function VideoActions({ id, visible }: { id: string; visible: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await fn();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed.");
    }
    setBusy(false);
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        disabled={busy}
        onClick={() => run(() => call(`/api/admin/videos/${id}`, "PATCH", { visible: !visible }))}
        className={`${btn} border-border text-foreground hover:bg-muted`}
      >
        {visible ? "Hide" : "Show"}
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={() => {
          if (window.confirm("Delete this video from the website?")) run(() => call(`/api/admin/videos/${id}`, "DELETE"));
        }}
        className={`${btn} border-transparent text-destructive hover:bg-destructive/10`}
      >
        Delete
      </button>
      {error && <span role="alert" className="text-xs text-destructive">{error}</span>}
    </div>
  );
}
