-- Victory Day campaign: offline collection and distribution numbers, now managed in the admin area
-- (previously hard-coded in lib/warmth-campaign.ts).

-- CreateTable
CREATE TABLE "CampaignCounts" (
    "id" TEXT NOT NULL,
    "offlineBlankets" INTEGER NOT NULL DEFAULT 0,
    "offlineSweaters" INTEGER NOT NULL DEFAULT 0,
    "offlineDonors" INTEGER NOT NULL DEFAULT 0,
    "distBlankets" INTEGER NOT NULL DEFAULT 0,
    "distSweaters" INTEGER NOT NULL DEFAULT 0,
    "distAsOf" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CampaignCounts_pkey" PRIMARY KEY ("id")
);

-- Start from the numbers that were in the code, so the public page does not change on deploy.
INSERT INTO "CampaignCounts" ("id", "offlineBlankets", "offlineSweaters", "offlineDonors", "distBlankets", "distSweaters", "distAsOf", "updatedAt")
VALUES ('warmth-2026', 80, 1001, 0, 50, 300, '2027-01-01', CURRENT_TIMESTAMP);
