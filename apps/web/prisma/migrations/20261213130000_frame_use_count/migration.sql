-- Count of people who made a Victory Day photo frame (anonymous; no photo or personal data).

-- CreateTable
CREATE TABLE "FrameUse" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FrameUse_pkey" PRIMARY KEY ("id")
);
