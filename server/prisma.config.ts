import 'dotenv/config';
import { defineConfig } from 'prisma/config';

// Prisma 7 keeps the connection URL here instead of inside schema.prisma.
// `prisma generate` only reads the schema and doesn't need a database, so the URL
// may be missing (e.g. when Vercel installs the project just to build the website).
// Commands that do need it (migrate, seed) fail with a clear error if it's empty.
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: { url: process.env.DATABASE_URL ?? '' },
});
