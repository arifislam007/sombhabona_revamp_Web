import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({ created: [] as Record<string, unknown>[] }));
const sp = vi.hoisted(() => ({ create: vi.fn() }));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    donation: {
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        db.created.push(data);
        return { id: "don_1", ...data };
      }),
      update: vi.fn(async () => ({})),
    },
  },
}));
vi.mock("@/lib/shurjopay", () => ({ createShurjoPayment: sp.create }));

import { POST } from "@/app/api/shurjopay/create/route";
import { basketTotal } from "@/lib/warmth-campaign";

let ip = 0;
const donate = (body: Record<string, unknown>) =>
  POST(
    new Request("http://localhost/api/shurjopay/create", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": `10.1.0.${++ip}` },
      body: JSON.stringify({ donorName: "Rina", phone: "01712345678", ...body }),
    })
  );

beforeEach(() => {
  db.created.length = 0;
  sp.create.mockReset().mockResolvedValue({ checkoutUrl: "https://pay.example/x", spOrderId: "SP1" });
  vi.unstubAllEnvs();
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://example.org");
});

describe("Victory Day basket (blankets ৳200, sweaters ৳400)", () => {
  it("adds up any mix of blankets and sweaters", () => {
    const prices = { blankets: 200, sweaters: 400 };
    expect(basketTotal({ blankets: 1, sweaters: 0 }, prices)).toBe(200);
    expect(basketTotal({ blankets: 0, sweaters: 1 }, prices)).toBe(400);
    expect(basketTotal({ blankets: 3, sweaters: 2 }, prices)).toBe(1400);
  });

  it("charges the server's price for the basket and records the items", async () => {
    const res = await donate({ campaign: "warmth-2026", items: { blankets: 3, sweaters: 2 } });
    expect(res.status).toBe(200);
    expect(db.created[0]).toMatchObject({ amount: 1400, blankets: 3, sweaters: 2, campaign: "warmth-2026" });
    expect(sp.create).toHaveBeenCalledWith(expect.objectContaining({ amount: 1400 }));
  });

  it("follows the prices set on the server", async () => {
    vi.stubEnv("WARMTH_BLANKET_PRICE", "250");
    vi.stubEnv("WARMTH_SWEATER_PRICE", "450");
    await donate({ campaign: "warmth-2026", items: { blankets: 1, sweaters: 1 } });
    expect(db.created[0]).toMatchObject({ amount: 700 });
  });

  it("never accepts a total from the browser, an empty basket, or silly quantities", async () => {
    for (const body of [
      { campaign: "warmth-2026", items: { blankets: 1, sweaters: 0 }, amount: 10 },
      { campaign: "warmth-2026", items: { blankets: 0, sweaters: 0 } },
      { campaign: "warmth-2026", items: { blankets: -1, sweaters: 3 } },
      { campaign: "warmth-2026", items: { blankets: 1.5, sweaters: 0 } },
      { campaign: "warmth-2026", items: { blankets: 501, sweaters: 0 } },
      { campaign: "warmth-2026" },
      { items: { blankets: 1, sweaters: 0 } },
    ]) {
      expect((await donate(body)).status).toBe(400);
    }
    expect(db.created).toHaveLength(0);
  });

  it("ordinary donations still use a plain amount", async () => {
    await donate({ amount: 1500 });
    expect(db.created[0]).toMatchObject({ amount: 1500 });
    expect(db.created[0].blankets).toBeUndefined();
  });
});
