import { describe, expect, it } from "vitest";
import { embedUrl, parseVideoLink, thumbnailUrl } from "@/lib/video-links";

const YT = "5RkZPt3-Tug";
const DRIVE = "1AbCdEfGhIjKlMnOpQrStUvWxYz012345";

describe("parseVideoLink", () => {
  it.each([
    [`https://youtu.be/${YT}?si=iFGy-y9BDDQy6EGB`],
    [`https://www.youtube.com/watch?v=${YT}&t=30s`],
    [`https://m.youtube.com/watch?v=${YT}`],
    [`https://youtube.com/shorts/${YT}`],
    [`https://www.youtube.com/embed/${YT}`],
    [`https://www.youtube.com/live/${YT}`],
    [`  https://youtu.be/${YT}  `],
  ])("reads a YouTube link: %s", (link) => {
    expect(parseVideoLink(link)).toEqual({ provider: "YOUTUBE", videoId: YT });
  });

  it.each([
    [`https://drive.google.com/file/d/${DRIVE}/view?usp=sharing`],
    [`https://drive.google.com/file/d/${DRIVE}/preview`],
    [`https://drive.google.com/open?id=${DRIVE}`],
    [`https://drive.google.com/uc?id=${DRIVE}&export=download`],
  ])("reads a Google Drive link: %s", (link) => {
    expect(parseVideoLink(link)).toEqual({ provider: "DRIVE", videoId: DRIVE });
  });

  it.each([
    ["not a link"],
    ["https://vimeo.com/123456"],
    ["https://youtu.be/short"],
    [`https://evil.example/watch?v=${YT}`],
    [`https://youtube.com.evil.example/watch?v=${YT}`],
    ["javascript:alert(1)"],
    [`https://youtu.be/${YT}"><script>`],
    ["https://drive.google.com/drive/folders/abc"],
  ])("rejects anything else: %s", (link) => {
    expect(parseVideoLink(link)).toBeNull();
  });
});

describe("embed and thumbnail addresses are rebuilt from the id", () => {
  it("YouTube uses the privacy-enhanced player and a thumbnail", () => {
    const ref = { provider: "YOUTUBE" as const, videoId: YT };
    expect(embedUrl(ref)).toBe(`https://www.youtube-nocookie.com/embed/${YT}?rel=0`);
    expect(embedUrl(ref, true)).toContain("autoplay=1");
    expect(thumbnailUrl(ref)).toBe(`https://i.ytimg.com/vi/${YT}/hqdefault.jpg`);
  });

  it("Drive uses the preview player and has no public thumbnail", () => {
    const ref = { provider: "DRIVE" as const, videoId: DRIVE };
    expect(embedUrl(ref)).toBe(`https://drive.google.com/file/d/${DRIVE}/preview`);
    expect(thumbnailUrl(ref)).toBeNull();
  });
});
