// Turning a pasted YouTube / Google Drive link into something safe to embed.
// Only a validated video id is kept; player and thumbnail URLs are always rebuilt from it, so a
// pasted link can never inject its own address or markup into the page.
// Safe to import from client components.

export type VideoProvider = "YOUTUBE" | "DRIVE";
export type VideoRef = { provider: VideoProvider; videoId: string };

const YT_ID = /^[A-Za-z0-9_-]{11}$/;
const DRIVE_ID = /^[A-Za-z0-9_-]{20,100}$/;

/** Recognises the usual share links. Returns null for anything else. */
export function parseVideoLink(input: string): VideoRef | null {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const host = url.hostname.toLowerCase().replace(/^(www\.|m\.)/, "");
  const parts = url.pathname.split("/").filter(Boolean);

  // YouTube: youtu.be/ID, youtube.com/watch?v=ID, /shorts/ID, /embed/ID, /live/ID
  let yt: string | null = null;
  if (host === "youtu.be") yt = parts[0] ?? null;
  else if (host === "youtube.com" || host === "youtube-nocookie.com" || host === "music.youtube.com") {
    if (parts[0] === "watch") yt = url.searchParams.get("v");
    else if (["shorts", "embed", "live", "v"].includes(parts[0] ?? "")) yt = parts[1] ?? null;
  }
  if (yt !== null) return YT_ID.test(yt) ? { provider: "YOUTUBE", videoId: yt } : null;

  // Google Drive: drive.google.com/file/d/ID/view, /open?id=ID, /uc?id=ID
  if (host === "drive.google.com") {
    const id = parts[0] === "file" && parts[1] === "d" ? parts[2] : url.searchParams.get("id");
    return id && DRIVE_ID.test(id) ? { provider: "DRIVE", videoId: id } : null;
  }
  return null;
}

/** Player address for an iframe. */
export function embedUrl({ provider, videoId }: VideoRef, autoplay = false): string {
  if (provider === "YOUTUBE") {
    // youtube-nocookie: YouTube's privacy-enhanced player (no tracking cookies until play).
    return `https://www.youtube-nocookie.com/embed/${videoId}?rel=0${autoplay ? "&autoplay=1" : ""}`;
  }
  return `https://drive.google.com/file/d/${videoId}/preview`;
}

/** Still image for the card, or null where the provider has no public one (Drive). */
export function thumbnailUrl({ provider, videoId }: VideoRef): string | null {
  return provider === "YOUTUBE" ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : null;
}

/** Link to watch the video on the provider's own site (used in the admin list). */
export function watchUrl({ provider, videoId }: VideoRef): string {
  return provider === "YOUTUBE" ? `https://youtu.be/${videoId}` : `https://drive.google.com/file/d/${videoId}/view`;
}
