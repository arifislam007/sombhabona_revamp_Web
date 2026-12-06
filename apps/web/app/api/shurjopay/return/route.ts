import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { siteUrl } from "@/lib/site-url";
import { reconcileDonation, type Outcome } from "@/lib/donations";

// shurjoPay sends the browser here after a payment (return_url) and after a cancel (cancel_url),
// both as ?order_id=<shurjoPay order id>. Anyone can type this URL, so the query string is used
// ONLY to find the donation; the outcome always comes from shurjoPay's verification API.
// Safe to hit repeatedly.
export async function GET(request: Request) {
  const base = siteUrl();
  const go = (path: string) => NextResponse.redirect(`${base}/donate/${path}`);
  const toPage = (outcome: Outcome) =>
    go(outcome === "COMPLETED" ? "success" : outcome === "PENDING" ? "pending" : "failed");

  const orderId = new URL(request.url).searchParams.get("order_id");
  if (!orderId) return go("failed");

  const donation = await prisma.donation.findUnique({ where: { paymentId: orderId } });
  if (!donation) return go("failed");

  // Already settled (refresh, replay, forged link): report the stored outcome, change nothing.
  if (donation.status !== "PENDING") return toPage(donation.status);

  const outcome = await reconcileDonation(donation);
  if (outcome !== "PENDING") return toPage(outcome);

  // Still PENDING: shurjoPay could not be reached, gave an unexpected answer, or shows the order as
  // never paid. Only the last one means "not completed"; otherwise the donor must not pay again.
  return go("pending");
}
