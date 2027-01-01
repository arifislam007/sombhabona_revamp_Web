import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ admin: true, saved: [] as unknown[], invalidated: 0 }));

vi.mock("@/lib/admin-auth", () => ({ isAdmin: async () => state.admin }));
vi.mock("@/lib/warmth-counts", () => ({
  saveCampaignCounts: vi.fn(async (input: unknown) => {
    state.saved.push(input);
  }),
}));
vi.mock("@/lib/warmth-stats", () => ({
  invalidateCampaignStats: () => {
    state.invalidated += 1;
  },
}));

import { POST } from "@/app/api/admin/campaign/route";

let ip = 0;
const save = (body: unknown) =>
  POST(
    new Request("http://localhost/api/admin/campaign", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": `10.2.0.${++ip}` },
      body: JSON.stringify(body),
    })
  );

const valid = {
  offline: { blankets: 80, sweaters: 1001, donors: 12 },
  distributed: { blankets: 50, sweaters: 300, asOf: "2027-01-01" },
};

beforeEach(() => {
  state.admin = true;
  state.saved.length = 0;
  state.invalidated = 0;
});

describe("admin: Victory Day collection & distribution", () => {
  it("saves the numbers and refreshes the public counters", async () => {
    expect((await save(valid)).status).toBe(200);
    expect(state.saved).toEqual([valid]);
    expect(state.invalidated).toBe(1);
  });

  it("refuses anyone who is not logged in", async () => {
    state.admin = false;
    expect((await save(valid)).status).toBe(401);
    expect(state.saved).toHaveLength(0);
  });

  it.each([
    ["negative", { ...valid, offline: { ...valid.offline, blankets: -1 } }],
    ["fractional", { ...valid, distributed: { ...valid.distributed, sweaters: 2.5 } }],
    ["too large", { ...valid, offline: { ...valid.offline, sweaters: 100_001 } }],
    ["not a number", { ...valid, offline: { ...valid.offline, donors: "ten" } }],
    ["impossible date", { ...valid, distributed: { ...valid.distributed, asOf: "2027-02-31" } }],
    ["wrong date format", { ...valid, distributed: { ...valid.distributed, asOf: "01/01/2027" } }],
    ["missing part", { offline: valid.offline }],
    ["extra field", { ...valid, goal: 5 }],
  ])("rejects %s values", async (_label, body) => {
    expect((await save(body)).status).toBe(400);
    expect(state.saved).toHaveLength(0);
  });
});
