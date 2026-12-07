-- Victory Day "Warmth of Victory" campaign (December 2026).

-- CreateEnum
CREATE TYPE "LetterStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- AlterTable
ALTER TABLE "Donation" ADD COLUMN "campaign" TEXT;

-- AlterTable
ALTER TABLE "VolunteerApplication" ADD COLUMN "source" TEXT;

-- CreateTable
CREATE TABLE "TributePress" (
    "id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TributePress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VictoryLetter" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "district" TEXT,
    "message" TEXT NOT NULL,
    "status" "LetterStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VictoryLetter_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Donation_campaign_status_idx" ON "Donation"("campaign", "status");

-- CreateIndex
CREATE INDEX "VolunteerApplication_source_idx" ON "VolunteerApplication"("source");

-- CreateIndex
CREATE UNIQUE INDEX "TributePress_token_key" ON "TributePress"("token");

-- CreateIndex
CREATE INDEX "VictoryLetter_status_createdAt_idx" ON "VictoryLetter"("status", "createdAt");
