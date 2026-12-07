import { beforeEach, describe, expect, it, vi } from "vitest";

type Row = {
  id: string;
  amount: number;
  status: "PENDING" | "COMPLETED" | "FAILED" | "CANCELLED";
  paymentId: string | null;
  paymentTrxId: string | null;
  campaign?: string | null;
  createdAt: Date;
};

const db = vi.hoisted(() => ({ row: null as Row | null, transitions: 0 }));
const sp = vi.hoisted(() => ({ verify: vi.fn() }));

// Tiny in-memory stand-in for the Donation table, with the same atomic-update semantics.
vi.mock("@/lib/prisma", () => ({
  prisma: {
    donation: {
      findUnique: vi.fn(async ({ where }: { where: { paymentId: string } }) =>
        db.row && db.row.paymentId === where.paymentId ? { ...db.row } : null
      ),
      updateMany: vi.fn(async ({ where, data }: { where: { id: string; status: string }; data: Partial<Row> }) => {
        if (db.row && db.row.id === where.id && db.row.status === where.status) {
          Object.assign(db.row, data);
          db.transitions += 1;
          return { count: 1 };
        }
        return { count: 0 };
      }),
    },
  },
}));
vi.mock("@/lib/shurjopay", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/shurjopay")>()),
  verifyShurjoPayment: sp.verify,
}));

import { GET } from "@/app/api/shurjopay/return/route";

const ORDER = "NOK6b1595031eb64";
const call = (query: string) => GET(new Request(`http://localhost/api/shurjopay/return?${query}`));
const location = (r: Response) => new URL(r.headers.get("location")!).pathname;
// Shapes copied from real sandbox verification responses.
const verified = (over: Record<string, unknown> = {}) => ({
  order_id: ORDER,
  customer_order_id: "don_1",
  amount: "500.0000",
  sp_code: "1000",
  sp_message: "Success",
  transaction_status: "Success",
  bank_trx_id: "6b15950b",
  method: "Ebl Visa",
  ...over,
});

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://example.org");
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  sp.verify.mockReset();
  db.transitions = 0;
  db.row = { id: "don_1", amount: 500, status: "PENDING", paymentId: ORDER, paymentTrxId: null, createdAt: new Date() };
});

describe("shurjoPay return: success path", () => {
  it("completes a verified payment and stores the bank transaction id", async () => {
    sp.verify.mockResolvedValue(verified());
    expect(location(await call(`order_id=${ORDER}`))).toBe("/donate/success");
    expect(db.row).toMatchObject({ status: "COMPLETED", paymentTrxId: "6b15950b" });
    expect(sp.verify).toHaveBeenCalledWith(ORDER);
  });

  it("does not complete a payment for a different amount; leaves it for a human", async () => {
    sp.verify.mockResolvedValue(verified({ amount: "5.0000" }));
    expect(location(await call(`order_id=${ORDER}`))).toBe("/donate/pending");
    expect(db.row?.status).toBe("PENDING");
  });

  it("does not complete a payment whose order belongs to a different donation", async () => {
    sp.verify.mockResolvedValue(verified({ customer_order_id: "don_other" }));
    expect(location(await call(`order_id=${ORDER}`))).toBe("/donate/pending");
    expect(db.row?.status).toBe("PENDING");
  });

  it("does not complete when shurjoPay answers about a different order id", async () => {
    sp.verify.mockResolvedValue(verified({ order_id: "NOKsomethingelse" }));
    expect(location(await call(`order_id=${ORDER}`))).toBe("/donate/pending");
    expect(db.row?.status).toBe("PENDING");
  });
});

describe("shurjoPay return: Victory Day campaign", () => {
  it("sends a completed campaign donor back to the campaign page with the donor frame unlocked", async () => {
    db.row!.campaign = "warmth-2026";
    sp.verify.mockResolvedValue(verified());
    const res = await call(`order_id=${ORDER}`);
    const url = new URL(res.headers.get("location")!);
    expect(url.pathname).toBe("/victory");
    expect(url.searchParams.get("thanks")).toBe("1");
    expect(db.row?.status).toBe("COMPLETED");
  });

  it("a failed campaign donation still goes to the failed page (no thank-you)", async () => {
    db.row!.campaign = "warmth-2026";
    sp.verify.mockResolvedValue(verified({ sp_code: "1001", sp_message: "Failed" }));
    expect(location(await call(`order_id=${ORDER}`))).toBe("/donate/failed");
  });
});

describe("shurjoPay return: failed and cancelled come only from shurjoPay", () => {
  it("a failed payment is FAILED even though shurjoPay reports a received amount", async () => {
    // Real sandbox behaviour: sp_code 1001 with recived_amount filled in.
    sp.verify.mockResolvedValue(verified({ sp_code: "1001", sp_message: "Failed", transaction_status: "Failed", bank_trx_id: "" }));
    expect(location(await call(`order_id=${ORDER}`))).toBe("/donate/failed");
    expect(db.row?.status).toBe("FAILED");
  });

  it("a cancel recorded by shurjoPay is CANCELLED", async () => {
    sp.verify.mockResolvedValue(verified({ sp_code: "1061", sp_message: "Cancel", transaction_status: "Canceled", bank_trx_id: null }));
    expect(location(await call(`order_id=${ORDER}`))).toBe("/donate/failed");
    expect(db.row?.status).toBe("CANCELLED");
  });

  it("an unpaid (initiated) order stays PENDING and is not marked failed from the URL", async () => {
    sp.verify.mockResolvedValue(verified({ sp_code: "1068", sp_message: "initiated", transaction_status: null }));
    expect(location(await call(`order_id=${ORDER}&status=cancel`))).toBe("/donate/pending");
    expect(db.row?.status).toBe("PENDING");
  });

  it("an unknown sp_code is never treated as unpaid, even after a day", async () => {
    db.row!.createdAt = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
    sp.verify.mockResolvedValue(verified({ sp_code: "1099", sp_message: "Something new" }));
    expect(location(await call(`order_id=${ORDER}`))).toBe("/donate/pending");
    expect(db.row?.status).toBe("PENDING");
  });

  it("abandoned (initiated) checkouts expire after a day", async () => {
    db.row!.createdAt = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
    sp.verify.mockResolvedValue(verified({ sp_code: "1068", sp_message: "initiated" }));
    expect(location(await call(`order_id=${ORDER}`))).toBe("/donate/failed");
    expect(db.row?.status).toBe("CANCELLED");
  });
});

describe("shurjoPay return: replays and forgeries", () => {
  it("a replay of a completed donation changes nothing and never calls shurjoPay", async () => {
    db.row!.status = "COMPLETED";
    expect(location(await call(`order_id=${ORDER}`))).toBe("/donate/success");
    expect(sp.verify).not.toHaveBeenCalled();
    expect(db.transitions).toBe(0);
  });

  it("two simultaneous returns produce exactly one transition", async () => {
    sp.verify.mockResolvedValue(verified());
    await Promise.all([call(`order_id=${ORDER}`), call(`order_id=${ORDER}`)]);
    expect(db.row?.status).toBe("COMPLETED");
    expect(db.transitions).toBe(1);
  });

  it("unknown or missing order ids go to the failed page without asking shurjoPay", async () => {
    expect(location(await call("order_id=NOKunknown"))).toBe("/donate/failed");
    expect(location(await call(""))).toBe("/donate/failed");
    expect(sp.verify).not.toHaveBeenCalled();
  });
});

describe("shurjoPay return: errors must never lose a paid donation", () => {
  it("verification unreachable: stays PENDING and the donor sees the pending page", async () => {
    sp.verify.mockRejectedValue(new Error("timeout"));
    expect(location(await call(`order_id=${ORDER}`))).toBe("/donate/pending");
    expect(db.row?.status).toBe("PENDING");
  });

  it("verification unreachable for days: still never expired", async () => {
    db.row!.createdAt = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
    sp.verify.mockRejectedValue(new Error("network down"));
    await call(`order_id=${ORDER}`);
    expect(db.row?.status).toBe("PENDING");
  });
});
