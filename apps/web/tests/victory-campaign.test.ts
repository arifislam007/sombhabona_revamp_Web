import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({
  tokens: new Set<string>(),
  letters: [] as { name: string; district: string | null; message: string }[],
}));
const jar = vi.hoisted(() => ({ value: undefined as string | undefined, set: vi.fn() }));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    tributePress: {
      findUnique: vi.fn(async ({ where }: { where: { token: string } }) => (db.tokens.has(where.token) ? { id: "t" } : null)),
      create: vi.fn(async ({ data }: { data: { token: string } }) => {
        db.tokens.add(data.token);
        return { id: "t", ...data };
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
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: () => (jar.value ? { value: jar.value } : undefined),
    set: (name: string, value: string) => {
      jar.value = value;
      jar.set(name, value);
    },
  }),
}));

import { POST as tribute } from "@/app/api/victory/tribute/route";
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
  db.tokens.clear();
  db.letters.length = 0;
  jar.value = undefined;
  jar.set.mockReset();
  vi.unstubAllEnvs();
});

describe("4:31 PM tribute", () => {
  it("is closed before 16 December 4:31 PM", async () => {
    vi.stubEnv("WARMTH_TRIBUTE_OPENS_AT", new Date(Date.now() + 60_000).toISOString());
    const res = await tribute(req("/api/victory/tribute"));
    expect(res.status).toBe(409);
    expect(db.tokens.size).toBe(0);
  });

  it("counts one press per browser", async () => {
    vi.stubEnv("WARMTH_TRIBUTE_OPENS_AT", new Date(Date.now() - 60_000).toISOString());
    const first = await (await tribute(req("/api/victory/tribute"))).json();
    const again = await (await tribute(req("/api/victory/tribute"))).json();
    expect(first).toEqual({ ok: true, already: false });
    expect(again).toEqual({ ok: true, already: true });
    expect(db.tokens.size).toBe(1);
    expect(jar.set).toHaveBeenCalledTimes(1);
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
