-- Videos added by staff (YouTube or Google Drive), shown in the About section.

-- CreateEnum
CREATE TYPE "VideoProvider" AS ENUM ('YOUTUBE', 'DRIVE');

-- CreateTable
CREATE TABLE "Video" (
    "id" TEXT NOT NULL,
    "title" TEXT,
    "provider" "VideoProvider" NOT NULL,
    "videoId" TEXT NOT NULL,
    "visible" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Video_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Video_visible_createdAt_idx" ON "Video"("visible", "createdAt");
