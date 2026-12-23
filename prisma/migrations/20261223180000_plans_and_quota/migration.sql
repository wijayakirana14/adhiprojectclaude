-- CreateEnum
CREATE TYPE "PlanCode" AS ENUM ('PACK', 'PERSONAL', 'PRO');

-- CreateTable
CREATE TABLE "PlanGrant" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "plan" "PlanCode" NOT NULL,
    "quotaSec" INTEGER NOT NULL,
    "priceIdr" INTEGER NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "cancelledAt" TIMESTAMP(3),
    "note" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlanGrant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "QuotaCharge" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "usageEntryId" TEXT NOT NULL,
    "grantId" TEXT,
    "freeMonth" TEXT,
    "seconds" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "QuotaCharge_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PlanGrant_userId_expiresAt_idx" ON "PlanGrant"("userId", "expiresAt");

-- CreateIndex
CREATE INDEX "PlanGrant_createdAt_idx" ON "PlanGrant"("createdAt");

-- CreateIndex
CREATE INDEX "QuotaCharge_userId_freeMonth_idx" ON "QuotaCharge"("userId", "freeMonth");

-- CreateIndex
CREATE INDEX "QuotaCharge_grantId_idx" ON "QuotaCharge"("grantId");

-- AddForeignKey
ALTER TABLE "PlanGrant" ADD CONSTRAINT "PlanGrant_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlanGrant" ADD CONSTRAINT "PlanGrant_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "Admin"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuotaCharge" ADD CONSTRAINT "QuotaCharge_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuotaCharge" ADD CONSTRAINT "QuotaCharge_usageEntryId_fkey" FOREIGN KEY ("usageEntryId") REFERENCES "UsageEntry"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuotaCharge" ADD CONSTRAINT "QuotaCharge_grantId_fkey" FOREIGN KEY ("grantId") REFERENCES "PlanGrant"("id") ON DELETE SET NULL ON UPDATE CASCADE;
