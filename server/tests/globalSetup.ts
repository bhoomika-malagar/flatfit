import { execSync } from 'node:child_process';

/**
 * Runs once before the whole test suite:
 * applies all migrations to the test database, so its tables match schema.prisma.
 * (The flatfit_test database itself is created by docker/init-test-db.sql.)
 */
export default function setup() {
  if (process.env.SKIP_TEST_MIGRATE === '1') return;
  const url =
    process.env.DATABASE_URL ?? 'postgresql://flatfit:flatfit@localhost:5432/flatfit_test';
  execSync('npx prisma migrate deploy', {
    stdio: 'inherit',
    env: { ...process.env, DATABASE_URL: url },
  });
}
