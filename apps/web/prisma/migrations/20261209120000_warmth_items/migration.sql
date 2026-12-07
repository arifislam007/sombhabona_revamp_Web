-- Victory Day campaign: donors choose a mix of blankets and sweaters.

-- AlterTable
ALTER TABLE "Donation" ADD COLUMN "blankets" INTEGER,
ADD COLUMN "sweaters" INTEGER;
