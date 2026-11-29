-- CreateEnum
CREATE TYPE "CodePurpose" AS ENUM ('VERIFY_EMAIL', 'RESET_PASSWORD');

-- AlterTable
ALTER TABLE "listings" ADD COLUMN     "addressLine" TEXT,
ADD COLUMN     "latitude" DOUBLE PRECISION,
ADD COLUMN     "longitude" DOUBLE PRECISION,
ADD COLUMN     "pincode" TEXT;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "emailVerified" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "googleId" TEXT,
ADD COLUMN     "lastActiveAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ALTER COLUMN "passwordHash" DROP NOT NULL;

-- CreateTable
CREATE TABLE "email_codes" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "purpose" "CodePurpose" NOT NULL,
    "codeHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "consumedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "email_codes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "email_codes_userId_purpose_idx" ON "email_codes"("userId", "purpose");

-- CreateIndex
CREATE UNIQUE INDEX "users_googleId_key" ON "users"("googleId");

-- AddForeignKey
ALTER TABLE "email_codes" ADD CONSTRAINT "email_codes_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ── Data changes (hand-written) ──

-- Accounts that existed before email verification keep working
UPDATE "users" SET "emailVerified" = true;

-- Cities now use the official "City, State" names from the full list of Indian cities
UPDATE "profiles" SET "city" = 'Hubballi, Karnataka' WHERE lower("city") IN ('hubli', 'hubballi');
UPDATE "profiles" SET "city" = 'Dharwad, Karnataka' WHERE lower("city") = 'dharwad';
UPDATE "profiles" SET "city" = 'Bengaluru, Karnataka' WHERE lower("city") IN ('bengaluru', 'bangalore');
UPDATE "profiles" SET "city" = 'Pune, Maharashtra' WHERE lower("city") = 'pune';
UPDATE "listings" SET "city" = 'Hubballi, Karnataka' WHERE lower("city") IN ('hubli', 'hubballi');
UPDATE "listings" SET "city" = 'Dharwad, Karnataka' WHERE lower("city") = 'dharwad';
UPDATE "listings" SET "city" = 'Bengaluru, Karnataka' WHERE lower("city") IN ('bengaluru', 'bangalore');
UPDATE "listings" SET "city" = 'Pune, Maharashtra' WHERE lower("city") = 'pune';
