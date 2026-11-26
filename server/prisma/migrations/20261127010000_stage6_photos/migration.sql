-- AlterTable
ALTER TABLE "listings" ADD COLUMN     "photos" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "profiles" ADD COLUMN     "photoUrl" TEXT;
