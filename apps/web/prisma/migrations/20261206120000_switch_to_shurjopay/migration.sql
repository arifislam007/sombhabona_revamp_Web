-- Switch online donations from bKash to shurjoPay.
-- Columns are renamed in place, so existing bKash donations keep their payment and transaction ids.
ALTER TYPE "DonationMethod" ADD VALUE 'SHURJOPAY';

ALTER TABLE "Donation" RENAME COLUMN "bkashPaymentId" TO "paymentId";
ALTER TABLE "Donation" RENAME COLUMN "bkashTrxId" TO "paymentTrxId";
ALTER INDEX "Donation_bkashPaymentId_key" RENAME TO "Donation_paymentId_key";
