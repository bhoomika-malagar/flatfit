-- Shared demo accounts live in their own space, apart from real users
ALTER TABLE "users" ADD COLUMN "isDemo" BOOLEAN NOT NULL DEFAULT false;
UPDATE "users" SET "isDemo" = true WHERE "email" LIKE '%@flatfit.demo';

-- The old demo admin's password was public in seed.ts: remove that account
DELETE FROM "users" WHERE "email" = 'admin@flatfit.demo';
