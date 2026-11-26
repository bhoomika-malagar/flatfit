-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('WOMAN', 'MAN', 'NON_BINARY');

-- CreateEnum
CREATE TYPE "GenderPreference" AS ENUM ('SAME', 'ANY');

-- CreateEnum
CREATE TYPE "Food" AS ENUM ('VEG', 'EGG', 'NON_VEG');

-- CreateEnum
CREATE TYPE "Frequency" AS ENUM ('OFTEN', 'SOMETIMES', 'RARELY');

-- CreateEnum
CREATE TYPE "SleepTime" AS ENUM ('EARLY', 'LATE', 'VERY_LATE', 'SHIFTS');

-- CreateEnum
CREATE TYPE "Smoking" AS ENUM ('NEVER', 'OUTSIDE', 'ANYWHERE');

-- CreateEnum
CREATE TYPE "Drinking" AS ENUM ('NEVER', 'SOMETIMES', 'FINE');

-- CreateEnum
CREATE TYPE "CleaningStyle" AS ENUM ('CHART', 'MAID', 'AD_HOC');

-- CreateEnum
CREATE TYPE "Pets" AS ENUM ('HAVE', 'OK', 'PREFER_NOT', 'ALLERGIC');

-- CreateTable
CREATE TABLE "profiles" (
    "userId" TEXT NOT NULL,
    "age" INTEGER NOT NULL,
    "gender" "Gender" NOT NULL,
    "occupation" TEXT NOT NULL,
    "bio" TEXT NOT NULL DEFAULT '',
    "city" TEXT NOT NULL,
    "areas" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "budgetMin" INTEGER NOT NULL,
    "budgetMax" INTEGER NOT NULL,
    "moveInDate" TIMESTAMP(3) NOT NULL,
    "genderPreference" "GenderPreference" NOT NULL DEFAULT 'ANY',
    "food" "Food" NOT NULL,
    "cooking" "Frequency" NOT NULL,
    "sleep" "SleepTime" NOT NULL,
    "wfh" "Frequency" NOT NULL,
    "smoking" "Smoking" NOT NULL,
    "drinking" "Drinking" NOT NULL,
    "dishes" INTEGER NOT NULL,
    "cleaning" "CleaningStyle" NOT NULL,
    "guests" INTEGER NOT NULL,
    "pets" "Pets" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "profiles_pkey" PRIMARY KEY ("userId")
);

-- CreateIndex
CREATE INDEX "profiles_city_idx" ON "profiles"("city");

-- AddForeignKey
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
