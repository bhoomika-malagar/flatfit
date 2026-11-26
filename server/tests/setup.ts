// Test defaults. CI sets DATABASE_URL to its own Postgres service.
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL ??= 'postgresql://flatfit:flatfit@localhost:5432/flatfit_test';
process.env.CLIENT_URL ??= 'http://localhost:5173';
