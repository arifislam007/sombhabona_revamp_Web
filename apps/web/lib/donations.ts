import { prisma } from "@/lib/prisma";
import type { Donation } from "@/lib/generated/prisma/client";
import { SP_CODE, verifyShurjoPayment, type VerificationResult } from "@/lib/shurjopay";

// A payment only counts if shurjoPay says Success (sp_code 1000) AND it is the order we created
// (shurjoPay order id + our donation id) AND it is for exactly the amount we stored.
// Never look at received_amount: shurjoPay fills it in for FAILED payments too.
export function isVerified(donation: Pick<Donation, "id" | "amount" | "paymentId">, facts: VerificationResult): boolean {
  const amount = Number(facts.amount);
  return (
    facts.sp_code === SP_CODE.SUCCESS &&
    facts.order_id === donation.paymentId &&
    facts.customer_order_id === donation.id &&
    Number.isFinite(amount) &&
    amount === donation.amount
  );
}

export type Outcome = "COMPLETED" | "FAILED" | "CANCELLED" | "PENDING";

// Atomic PENDING -> final transition; a concurrent request cannot overwrite it.
export async function markDonation(
  id: string,
  status: "COMPLETED" | "FAILED" | "CANCELLED",
  paymentTrxId?: string | null
): Promise<void> {
  await prisma.donation.updateMany({
    where: { id, status: "PENDING" },
    data: { status, ...(paymentTrxId ? { paymentTrxId } : {}) },
  });
}

const EXPIRE_AFTER_MS = 24 * 60 * 60 * 1000;

/**
 * Decide a PENDING donation from shurjoPay's own records (verification API).
 * Never marks FAILED/CANCELLED unless shurjoPay says so; on any doubt (network error,
 * unexpected code, details that do not match) it stays PENDING to be retried or reviewed.
 */
export async function reconcileDonation(donation: Donation): Promise<Outcome> {
  if (donation.status !== "PENDING") return donation.status;
  if (!donation.paymentId) return "PENDING";

  let facts: VerificationResult;
  try {
    facts = await verifyShurjoPayment(donation.paymentId);
  } catch (err) {
    console.error("shurjoPay verification failed", { donationId: donation.id, err });
    return "PENDING";
  }

  if (isVerified(donation, facts)) {
    await markDonation(donation.id, "COMPLETED", facts.bank_trx_id);
    return "COMPLETED";
  }

  if (facts.sp_code === SP_CODE.SUCCESS) {
    // Money was taken but details do not match what we stored: needs a human.
    console.error("shurjoPay successful payment does not match donation", {
      donationId: donation.id,
      paymentId: donation.paymentId,
    });
    return "PENDING";
  }

  if (facts.sp_code === SP_CODE.FAILED || facts.sp_code === SP_CODE.CANCELLED) {
    const status = facts.sp_code === SP_CODE.CANCELLED ? "CANCELLED" : "FAILED";
    await markDonation(donation.id, status);
    return status;
  }

  if (facts.sp_code !== SP_CODE.INITIATED) {
    // A code we do not know: never guess that no money was taken. Leave it for a human.
    console.error("Unexpected shurjoPay status; leaving donation PENDING", {
      donationId: donation.id,
      spCode: facts.sp_code,
      spMessage: facts.sp_message,
    });
    return "PENDING";
  }

  // Initiated = the donor never paid. shurjoPay checkout sessions expire within minutes, so after
  // a day it can no longer be paid: close the abandoned checkout.
  if (Date.now() - donation.createdAt.getTime() > EXPIRE_AFTER_MS) {
    await markDonation(donation.id, "CANCELLED");
    return "CANCELLED";
  }
  return "PENDING";
}
