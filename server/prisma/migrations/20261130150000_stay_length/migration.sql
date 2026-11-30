-- CreateEnum
CREATE TYPE "StayLength" AS ENUM ('SHORT', 'MEDIUM', 'LONG', 'VERY_LONG', 'FLEXIBLE');

-- AlterTable: existing people get FLEXIBLE ("not sure yet"), which matches everyone
ALTER TABLE "profiles" ADD COLUMN "stayLength" "StayLength" NOT NULL DEFAULT 'FLEXIBLE';
