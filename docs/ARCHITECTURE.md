# Architecture

## The big picture

```
 Browser (React app, :5173)
   │  fetch('/api/...')            ← in dev, Vite proxies /api to :4000
   ▼
 Express API (:4000)
   helmet → cors → json → cookies → logger → /api router → notFound → errorHandler
                                         │
                       modules/<feature>/routes.ts     (URL + HTTP verb, validation)
                                    controller.ts      (read req, call service, send response)
                                    service.ts         (business rules)
                                         │
                                   Prisma Client
                                         │
                                   PostgreSQL 16
```

## Why these layers?

- **Routes** only map URLs to controllers and attach middleware (auth, validation).
- **Controllers** translate HTTP into function calls. They never contain business rules, so the same service can be reused from a Socket.io handler later.
- **Services** hold the rules ("you can only edit your own listing", "a mutual like creates a match") and are the only layer that touches the database. They are easy to unit-test.

## Error handling

Any code can `throw ApiError.notFound('Listing not found')`. Express 5 forwards errors from async handlers to the central `errorHandler`, which turns them into:

```json
{ "success": false, "error": { "code": "NOT_FOUND", "message": "Listing not found" } }
```

Zod validation errors become `400 VALIDATION_ERROR` with field details. Unknown errors become `500`, and their details are hidden in production.

## Configuration

`server/src/config/env.ts` validates environment variables with Zod at startup. A missing `DATABASE_URL` stops the server immediately with a clear message, instead of failing on the first request.

## Testing

`app.ts` builds the app without listening on a port, so Supertest can send requests in memory. CI runs the tests against a real Postgres service container.
