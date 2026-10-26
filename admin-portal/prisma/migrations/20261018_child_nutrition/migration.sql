-- Newborn Registration & Child Nutrition Monitoring
-- Applied via `prisma db push` (Neon). This file documents the schema delta.

-- FamilyMember: child tracking fields (extends existing profile — no duplicate table)
ALTER TABLE "family_members" ADD COLUMN IF NOT EXISTS "dateOfBirth" TEXT;
ALTER TABLE "family_members" ADD COLUMN IF NOT EXISTS "memberCategory" TEXT NOT NULL DEFAULT 'GENERAL';
ALTER TABLE "family_members" ADD COLUMN IF NOT EXISTS "guardianName" TEXT;
ALTER TABLE "family_members" ADD COLUMN IF NOT EXISTS "guardianPhone" TEXT;
ALTER TABLE "family_members" ADD COLUMN IF NOT EXISTS "birthWeight" TEXT;
ALTER TABLE "family_members" ADD COLUMN IF NOT EXISTS "childHealthCardId" TEXT;
ALTER TABLE "family_members" ADD COLUMN IF NOT EXISTS "feedingType" TEXT;
ALTER TABLE "family_members" ADD COLUMN IF NOT EXISTS "nutritionRisk" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "family_members" ADD COLUMN IF NOT EXISTS "nextCheckupDue" TEXT;
ALTER TABLE "family_members" ADD COLUMN IF NOT EXISTS "referralStatus" TEXT NOT NULL DEFAULT 'NONE';
ALTER TABLE "family_members" ADD COLUMN IF NOT EXISTS "lastLengthCm" TEXT;
ALTER TABLE "family_members" ADD COLUMN IF NOT EXISTS "lastWeightKg" TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS "family_members_childHealthCardId_key" ON "family_members"("childHealthCardId");
CREATE INDEX IF NOT EXISTS "family_members_nutritionRisk_nextCheckupDue_idx" ON "family_members"("nutritionRisk", "nextCheckupDue");
CREATE INDEX IF NOT EXISTS "family_members_memberCategory_idx" ON "family_members"("memberCategory");

-- Visit: growth / nutrition capture on the same visit row
ALTER TABLE "visits" ADD COLUMN IF NOT EXISTS "lengthCm" TEXT;
ALTER TABLE "visits" ADD COLUMN IF NOT EXISTS "muacCm" TEXT;
ALTER TABLE "visits" ADD COLUMN IF NOT EXISTS "feedingHistory" TEXT;
ALTER TABLE "visits" ADD COLUMN IF NOT EXISTS "nutritionNotes" TEXT;
ALTER TABLE "visits" ADD COLUMN IF NOT EXISTS "referralNeeded" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "visits" ADD COLUMN IF NOT EXISTS "followUpDueDate" TEXT;

-- Nutrition audit trail on family_members
ALTER TABLE "family_members" ADD COLUMN IF NOT EXISTS "nutritionRiskFlaggedAt" TIMESTAMP(3);
ALTER TABLE "family_members" ADD COLUMN IF NOT EXISTS "nutritionRiskFlaggedBy" TEXT;
ALTER TABLE "family_members" ADD COLUMN IF NOT EXISTS "nutritionResolvedAt" TIMESTAMP(3);
ALTER TABLE "family_members" ADD COLUMN IF NOT EXISTS "nutritionResolvedBy" TEXT;
ALTER TABLE "family_members" ADD COLUMN IF NOT EXISTS "nutritionRiskReasons" TEXT;
