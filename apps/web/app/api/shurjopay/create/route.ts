import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createShurjoPayment } from "@/lib/shurjopay";
import { clientIp, guardRequest } from "@/lib/api-guard";
import { siteUrl } from "@/lib/site-url";
import { MAX_PER_ITEM, WARMTH, basketTotal, itemPrices } from "@/lib/warmth-campaign";

// Bangladeshi mobile number (shurjoPay requires one): 01XXXXXXXXX, optionally with +88 / 88.
const BD_MOBILE = /^(?:\+?88)?01[3-9]\d{8}$/;

const schema = z
  .object({
    donorName: z.string().trim().min(1).max(100),
    email: z.string().trim().email().max(254).optional().or(z.literal("")),
    phone: z
      .string()
      .transform((v) => v.replace(/[\s-]/g, ""))
      .pipe(z.string().regex(BD_MOBILE, "Invalid mobile number")),
    amount: z.number().int().min(10).max(500_000).optional(),
    recurring: z.boolean().optional(),
    campaign: z.literal(WARMTH.id).optional(),
    // Victory Day campaign: how many blankets / sweaters. The price is worked out here, never sent.
    items: z
      .object({
        blankets: z.number().int().min(0).max(MAX_PER_ITEM),
        sweaters: z.number().int().min(0).max(MAX_PER_ITEM),
      })
      .strict()
      .refine((i) => i.blankets + i.sweaters > 0)
      .optional(),
  })
  .strict()
  // A campaign donation is a basket of items; any other donation is a plain amount.
  .refine((d) => (d.campaign ? d.items !== undefined && d.amount === undefined : d.amount !== undefined && !d.items));

export async function POST(request: Request) {
  const blocked = guardRequest(request, "shurjopay-create", { limit: 10, windowMs: 10 * 60_000 });
  if (blocked) return blocked;

  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid donation details." }, { status: 400 });
  }

  const items = parsed.data.items;
  const amount = items ? basketTotal(items, itemPrices()) : parsed.data.amount!;

  const donation = await prisma.donation.create({
    data: {
      donorName: parsed.data.donorName,
      email: parsed.data.email || undefined,
      phone: parsed.data.phone,
      amount,
      recurring: parsed.data.recurring ?? false,
      campaign: parsed.data.campaign,
      blankets: items?.blankets,
      sweaters: items?.sweaters,
      method: "SHURJOPAY",
      status: "PENDING",
    },
  });

  const ip = clientIp(request);
  try {
    // Both URLs go to the same handler: it asks shurjoPay what happened and never trusts the URL.
    const returnUrl = `${siteUrl()}/api/shurjopay/return`;
    const payment = await createShurjoPayment({
      donationId: donation.id,
      amount,
      customerName: parsed.data.donorName,
      customerPhone: parsed.data.phone,
      customerEmail: parsed.data.email || undefined,
      // shurjoPay requires an IP; behind no proxy (local dev) none is known.
      clientIp: ip === "unknown" ? "127.0.0.1" : ip,
      returnUrl,
      cancelUrl: returnUrl,
    });

    // The return handler finds the donation by this id, so make sure it is stored (one retry).
    for (let attempt = 1; ; attempt++) {
      try {
        await prisma.donation.update({ where: { id: donation.id }, data: { paymentId: payment.spOrderId } });
        break;
      } catch (err) {
        if (attempt >= 2) throw err;
      }
    }

    return NextResponse.json({ checkoutURL: payment.checkoutUrl });
  } catch (err) {
    // Log details server-side; never return internals (env var names, upstream errors) to the browser.
    console.error("Failed to start shurjoPay payment", { donationId: donation.id, err });
    await prisma.donation.update({ where: { id: donation.id }, data: { status: "FAILED" } });
    return NextResponse.json({ error: "Unable to start the online payment." }, { status: 502 });
  }
}
