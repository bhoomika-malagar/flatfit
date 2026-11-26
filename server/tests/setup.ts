// Runs inside each test file before anything is imported.
// Points the app at the TEST database so tests never touch your dev data.
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL ??= 'postgresql://flatfit:flatfit@localhost:5432/flatfit_test';
process.env.CLIENT_URL ??= 'http://localhost:5173';
process.env.JWT_ACCESS_SECRET ??= 'test-secret-that-is-at-least-32-characters-long';
process.env.BCRYPT_ROUNDS ??= '4'; // fast hashing in tests; real value is 12
