import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({
  letters: [] as { name: string; district: string | null; message: string }[],
  frames: 0,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    frameUse: {
      create: vi.fn(async ({ data }: { data: Record<string, never> }) => {
        db.frames += 1;
        return { id: "f", ...data };
      }),
    },
    victoryLetter: {
      create: vi.fn(async ({ data }: { data: { name: string; district: string | null; message: string } }) => {
        db.letters.push(data);
        return { id: `l${db.letters.length}`, ...data };
      }),
      findMany: vi.fn(async () => []),
    },
  },
}));
vi.mock("@/lib/mailer", () => ({ notifyStaff: vi.fn(async () => undefined) }));

import { POST as letter } from "@/app/api/victory/letters/route";
import { POST as frame } from "@/app/api/victory/frame/route";

let ip = 0;
// A fresh client IP per request keeps the in-memory rate limiter out of these tests.
const req = (url: string, body?: unknown) =>
  new Request(`http://localhost${url}`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": `10.0.0.${++ip}` },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

beforeEach(() => {
  db.letters.length = 0;
  db.frames = 0;
});

describe("photo frame count", () => {
  it("records one anonymous count per call", async () => {
    expect((await frame(req("/api/victory/frame"))).status).toBe(200);
    expect(db.frames).toBe(1);
  });

  it("refuses requests from other websites", async () => {
    const res = await frame(
      new Request("http://localhost/api/victory/frame", { method: "POST", headers: { origin: "https://evil.example" } })
    );
    expect(res.status).toBe(403);
    expect(db.frames).toBe(0);
  });
});
describe("letters to freedom fighters", () => {
  it("stores a valid letter for review", async () => {
    const res = await letter(req("/api/victory/letters", { name: "Rina", district: "Khulna", message: "Thank you for our freedom." }));
    expect(res.status).toBe(200);
    expect(db.letters).toEqual([{ name: "Rina", district: "Khulna", message: "Thank you for our freedom." }]);
  });

  it("rejects letters that are too short or too long, and unknown fields", async () => {
    for (const body of [
      { name: "A", message: "short" },
      { name: "A", message: "x".repeat(501) },
      { name: "", message: "Long enough message here" },
      { name: "A", message: "Long enough message here", status: "APPROVED" },
    ]) {
      expect((await letter(req("/api/victory/letters", body))).status).toBe(400);
    }
    expect(db.letters).toHaveLength(0);
  });
});
