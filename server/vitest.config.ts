import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    globalSetup: ['tests/globalSetup.ts'],
    setupFiles: ['tests/setup.ts'],
    // Test files share one database, so run them one after another
    fileParallelism: false,
    // Integration tests hit a real database; give slower machines more time
    testTimeout: 20_000,
    hookTimeout: 20_000,
  },
});
