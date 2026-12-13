import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({
  letters: [] as { name: string; district: string | null; message: string }[],
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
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
