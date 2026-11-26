// Runs inside each test file before anything is imported.
// Points the app at the TEST database so tests never touch your dev data.
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL ??= 'postgresql://flatfit:flatfit@localhost:5432/flatfit_test';
process.env.CLIENT_URL ??= 'http://localhost:5173';
process.env.JWT_ACCESS_SECRET ??= 'test-secret-that-is-at-least-32-characters-long';
process.env.BCRYPT_ROUNDS ??= '4'; // fast hashing in tests; real value is 12

// Fake Cloudinary credentials: signatures can be generated, nothing is uploaded
process.env.CLOUDINARY_CLOUD_NAME ??= 'test-cloud';
process.env.CLOUDINARY_API_KEY ??= '123456789';
process.env.CLOUDINARY_API_SECRET ??= 'test-secret';
