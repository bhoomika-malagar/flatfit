# Stage 1: Authentication

## What was built

**Backend**

- `User` and `RefreshToken` tables (Prisma models + migration `20261116120000_stage1_auth`).
- Passwords hashed with **bcrypt** (cost 12). The plain password is never stored or returned.
- **Access token**: a JWT signed with HS256, valid for 15 minutes, sent as `Authorization: Bearer …`.
- **Refresh token**: 48 random bytes in an `httpOnly` cookie, valid for 7 days. Only its SHA-256 hash is stored.
- **Rotation + reuse detection**: every refresh replaces the token. If an old token is used again, the whole login "family" is revoked.
- `requireAuth` middleware (puts `req.user` on the request) and `requireRole('ADMIN')` for Stage 6.
- Zod validation middleware, a rate limit on login/register (10 per 15 min per IP), and a 400 for malformed JSON.
- 18 integration tests run against a real Postgres test database.

**Frontend**

- Zustand store for the session. The access token lives **in memory only**.
- `api()` attaches the token and, on `TOKEN_EXPIRED`, refreshes once and retries. Parallel refreshes share one request.
- Sign up and Log in use React Hook Form + Zod: errors appear under each field, and server errors map to the right field.
- `RequireAuth` / `GuestOnly` route guards. After logging in, users return to the page they first asked for.
- Name in the top bar and profile come from the real user. Log out works.

## Endpoints

| Method | Path                 | Auth   | Body                            | Success                                  |
| ------ | -------------------- | ------ | ------------------------------- | ---------------------------------------- |
| POST   | `/api/auth/register` | –      | `name, email, password, intent` | `201 { user, accessToken }` + cookie     |
| POST   | `/api/auth/login`    | –      | `email, password`               | `200 { user, accessToken }` + cookie     |
| POST   | `/api/auth/refresh`  | cookie | –                               | `200 { user, accessToken }` + new cookie |
| POST   | `/api/auth/logout`   | cookie | –                               | `204`, cookie cleared                    |
| GET    | `/api/auth/me`       | Bearer | –                               | `200 { user }`                           |
| PATCH  | `/api/auth/password` | Bearer | `currentPassword, newPassword`  | `204`, all sessions ended                |
| DELETE | `/api/auth/me`       | Bearer | `password`                      | `204`, account + sessions deleted        |

Errors: `400 VALIDATION_ERROR` (with `details` per field), `401 UNAUTHORIZED`, `401 TOKEN_EXPIRED`, `409 CONFLICT` (email taken), `429 TOO_MANY_REQUESTS`.

## The login flow

```
Sign up / log in ──► server checks password with bcrypt
                     ├─ JSON:   { user, accessToken }        → kept in memory (Zustand)
                     └─ Cookie: ff_refresh=<random> httpOnly → browser keeps it, JS can't read it

Every API call ──► Authorization: Bearer <accessToken>
                     └─ 401 TOKEN_EXPIRED? → POST /auth/refresh (cookie sent automatically)
                                            → new accessToken + new cookie → retry the call

Page reload ──► memory is wiped → AuthBootstrap calls /auth/refresh → session restored
```

## What you should be able to explain

1. **Why hash passwords with bcrypt and not SHA-256?** bcrypt is deliberately slow and salted. SHA-256 runs billions of times a second on a GPU, so leaked hashes of common passwords would be cracked quickly. bcrypt's cost factor (12) makes every guess expensive, and the salt means two users with the same password get different hashes.
2. **Why two tokens instead of one?** A short-lived access token limits the damage if one leaks (15 minutes). The long-lived refresh token is sent only to `/api/auth/*`, can't be read by JavaScript, and can be revoked because it's stored in the database. You get stateless checks on every request plus the ability to log someone out.
3. **Why keep the access token in memory and not localStorage?** Any script running on the page, including one injected through an XSS bug, can read localStorage. Memory is lost on reload, which is why the refresh cookie exists.
4. **What do `httpOnly`, `secure` and `sameSite` do?** `httpOnly`: JavaScript can't read the cookie. `secure`: it's only sent over HTTPS. `sameSite`: controls whether other sites can make the browser send it, which is CSRF protection. We use `lax` locally and `none` + `secure` in production because the frontend and API are on different domains.
5. **What is refresh token rotation and reuse detection?** Each refresh token works once. If a used token shows up again, either the user or an attacker has a copy. We can't tell which, so we revoke every token from that login and force a new login.
6. **Why store only a hash of the refresh token?** If the database leaks, the attacker gets hashes, not working sessions. SHA-256 is enough here because the token is random and 48 bytes long, so it can't be guessed.
7. **Why does login give the same error for a wrong email and a wrong password, and why compare against a dummy hash?** So an attacker can't find out which emails are registered, either from the message or from how long the response takes.
8. **Why does the frontend share one refresh request?** If two calls both get `TOKEN_EXPIRED` and each refreshes, the second sends a token the first already used. Reuse detection would then log the user out.
9. **What is a race condition in registration, and how is it avoided?** "Check if the email exists, then insert" can let two simultaneous requests both pass the check. We rely on the database's unique index instead and turn Prisma error `P2002` into a 409.
10. **Why validate on both client and server?** Client validation gives instant feedback. Server validation is the real protection, because anyone can send requests without the UI.
11. **Why `safeNext()` on the login redirect?** Without it, `/login?next=https://evil.site` would send users to a phishing page after logging in (an "open redirect").

**Known trade-off:** two browser tabs refreshing at the exact same moment can trigger reuse detection. Production systems add a short grace period for the previous token. That's a good improvement to mention in an interview.
