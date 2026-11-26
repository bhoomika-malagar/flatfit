# Stage 0: Foundation

## What was built

- **Monorepo** with npm workspaces: `client/` and `server/` share one `node_modules`, one lint config and one CI pipeline.
- **Express 5 API skeleton**: security headers (Helmet), CORS for the frontend, JSON parsing, cookies, request logging, a central error handler and a standard response envelope.
- **`GET /api/health`** checks that the API is up _and_ can reach Postgres (`SELECT 1`). It returns `503` if the database is down.
- **Prisma 7** connected to PostgreSQL 16 (Docker Compose locally). Models arrive stage by stage.
- **React 19 + Vite + Tailwind v4** app with the FlatFit design system (colour tokens, fonts, buttons) and the landing page. The footer calls `/api/health` live, which proves the browser → API → database chain works.
- **Quality gates**: ESLint, Prettier, TypeScript strict mode, Vitest + Supertest, and GitHub Actions running all of them on every push.

## Endpoints

| Method | Path          | Response                                                                           |
| ------ | ------------- | ---------------------------------------------------------------------------------- |
| GET    | `/api/health` | `200 { status: 'ok', database: 'up', uptimeSeconds }` or `503` when the DB is down |
| any    | unknown path  | `404 { success: false, error: { code: 'NOT_FOUND' } }`                             |

## What you should be able to explain

1. **Why separate `app.ts` from `server.ts`?** Tests import `createApp()` and use Supertest without opening a real port. `server.ts` only starts listening and handles shutdown.
2. **What is middleware in Express?** A function `(req, res, next)` that runs in order for every request. It can modify the request, end the response, or call `next()` to pass control on. Order matters: the error handler must be registered last.
3. **How do errors reach the error handler?** Express recognises a handler with 4 arguments `(err, req, res, next)`. Express 5 automatically forwards errors thrown in async route handlers. In Express 4 you needed `try/catch` + `next(err)` or a wrapper.
4. **Why validate env vars at startup?** Fail fast. A typo in `DATABASE_URL` should stop the server at boot with a clear message, not cause a 500 on some request later.
5. **What does CORS do, and why `credentials: true`?** Browsers block cross-origin requests unless the server allows the origin. `credentials: true` lets the browser send cookies, which we need for the refresh token in Stage 1.
6. **Why a single PrismaClient?** Each client holds a pool of database connections. Creating one per request would exhaust Postgres connections.
7. **What does Helmet do?** It sets security headers, e.g. `X-Content-Type-Options`, `Strict-Transport-Security`, and removes `X-Powered-By`.
8. **Why a consistent `{ success, data | error }` envelope?** The frontend can handle every response the same way. See `client/src/lib/api.ts`.
9. **What does CI give you?** Every push is checked for formatting, lint errors, type errors, failing tests and broken builds, so `main` always works.
10. **Why Postgres over MongoDB here?** The data is relational (users ↔ swipes ↔ matches ↔ messages) and needs constraints, like one swipe per pair and atomic match creation, which SQL handles natively.
