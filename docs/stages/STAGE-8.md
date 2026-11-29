# Stage 8: Real accounts, all of India, room locations, and closing loopholes

## What was built

**Accounts**

- **Email verification with a 6-digit code.** After signing up you land on "Check your inbox". Until you enter the code you can't use the app (Discover, Rooms and the rest send you back), and the API refuses with `403 EMAIL_NOT_VERIFIED`. Codes last 10 minutes, allow 5 tries, can be resent after 60 seconds, and at most 5 are sent per hour.
- **Forgot password** with the same kind of code. The page never says whether an email is registered.
- **Continue with Google** on the login and signup pages, using Google's own button. New Google users go to the quiz; if the email already has a FlatFit account, Google sign-in is linked to it. Google-only accounts can **set a password** later from Profile, and confirm account deletion by typing `DELETE`.
- **Show/Hide button** on every password field.

**Cities and places**

- **Every city and town in India** (4,242), as "City, State" so the two Aurangabads don't clash. It's a searchable box, not a 4,000-option dropdown. Old names work (Bangalore, Bombay, Mysore, Hubli, Belgaum…), even half-typed, and popular cities are one tap away. The list only downloads when the picker appears.
- **Room location**: optional building/street and PIN code, plus a map pin. Tap the map, drag the pin, or use your current location.
- **Location privacy, enforced by the server**: the owner and people they've matched with get the exact pin and address. Everyone else gets coordinates rounded to about 1 km (shown as a circle) and no street address.
- Example text in forms is now general ("e.g. Koramangala, Andheri West"), not tied to one city or college.

**Loopholes closed**

| Loophole                                                      | Fix                                                                                                                     |
| ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Fake or mistyped emails                                       | Email verification before using the app                                                                                 |
| Typos split cities ("Banglore" vs "Bengaluru")                | City must be one of the 4,242 names, checked on the server too                                                          |
| Move-in dates in 1999 or 2090                                 | Dates must be from today to a year ahead                                                                                |
| Phone numbers and UPI IDs in bios and listings (scam bait)    | Blocked in bios and room descriptions; chat shows a "visit before you pay" note when someone mentions money or a UPI ID |
| Spam: posting 500 listings or messaging everyone              | Per-user rate limits on listings, messages, likes, reports and photo uploads                                            |
| Dead accounts and stale rooms cluttering results              | "Active today" on cards; people inactive for 60 days leave Discover; rooms expire after 60 days                         |
| Suspended people kept using the app until their token expired | Every app request checks the database, so suspension works instantly                                                    |
| "Verified only" filter only filtered the first 20 people      | Done in the database query now, for Discover and Rooms                                                                  |
| Deleted photos and ID documents stayed on Cloudinary          | Replaced, deleted and reviewed images are removed from Cloudinary                                                       |
| Running the demo seed on production would wipe real data      | The seed refuses to run in production unless `ALLOW_DEMO_SEED=true`                                                     |

18 new tests (89 total) covering codes (wrong, expired, locked, reused), reset, Google sign-in and linking, unverified and suspended users being blocked, city and date checks, contact-info detection, location privacy, the verified filter and listing expiry.

## Endpoints

| Method | Path                                        | Who       | What it does                                                             |
| ------ | ------------------------------------------- | --------- | ------------------------------------------------------------------------ |
| POST   | `/api/auth/verify-email/send`               | logged in | Email a new code (429 if asked again within 60 s, or 5 times in an hour) |
| POST   | `/api/auth/verify-email`                    | logged in | Check the code, mark the email verified                                  |
| POST   | `/api/auth/forgot-password`                 | anyone    | Email a reset code (same answer whether or not the account exists)       |
| POST   | `/api/auth/reset-password`                  | anyone    | Email + code + new password; ends every session                          |
| POST   | `/api/auth/google`                          | anyone    | Exchange Google's ID token for a FlatFit session                         |
| GET    | `/api/matches/candidates?verifiedOnly=true` | user      | Only ID-verified people                                                  |
| GET    | `/api/listings?verifiedOnly=true`           | user      | Only rooms from ID-verified owners                                       |

## Setup you do once

Both are optional. Without them the app still works: codes are printed in the API terminal, and the Google button is hidden.

### 1. Real emails with Brevo (free, 300 emails a day)

> Update (Stage 9): FlatFit now sends from its own Gmail through the Gmail API. Brevo still works as a backup. See `STAGE-9.md`.

1. Sign up at **brevo.com**.
2. **Senders, Domains & Dedicated IPs → Senders → Add a sender.** Use your own email (for example your Gmail) and click the confirmation link Brevo sends you. Brevo only sends from verified senders.
3. **SMTP & API → API Keys → Generate a new API key.** Copy it (it's shown once).
4. In `server/.env`:
   ```
   BREVO_API_KEY=xkeysib-...
   MAIL_FROM_EMAIL=the-sender-you-verified@gmail.com
   MAIL_FROM_NAME=FlatFit
   ```
5. Restart `npm run dev` and sign up with a real address. Check spam the first time: mail from a Gmail sender via Brevo sometimes lands there. A custom domain fixes that later.

### 2. Continue with Google

1. Go to **console.cloud.google.com** and create a project called `FlatFit`.
2. **APIs & Services → OAuth consent screen**: choose **External**, fill in the app name, your email as support and developer contact, and save. While it's in "Testing", add your own Gmail under **Test users** (Google only lets test users sign in until you publish).
3. **APIs & Services → Credentials → Create credentials → OAuth client ID** → **Web application**.
   - **Authorised JavaScript origins:** `http://localhost:5173` and `http://localhost` (later, add your Vercel URL too).
   - Redirect URIs: leave empty (the button doesn't redirect).
4. Copy the **Client ID** (ends in `.apps.googleusercontent.com`). It is not secret; the client secret is not needed.
5. Put it in two places:
   - `server/.env`: `GOOGLE_CLIENT_ID=...` (the server checks tokens were made for this app)
   - `client/.env` (copy `client/.env.example`): `VITE_GOOGLE_CLIENT_ID=...`
6. Restart `npm run dev`. The button appears on /login and /signup.

## What you should be able to explain

1. **Why verify emails at all?** Without it anyone can sign up as `ceo@company.com`, and you can't reach people for password resets. It also slows down throwaway spam accounts.
2. **How are the codes stored?** Never as plain text. We store an HMAC-SHA256 of the code (keyed with a server secret), compare with `crypto.timingSafeEqual` so timing doesn't leak how many digits matched, and generate codes with `crypto.randomInt` (not `Math.random`, which is predictable).
3. **A 6-digit code has only a million options. Why is that safe?** Five wrong tries lock the code, codes expire in 10 minutes, and sending is rate-limited. An attacker gets 5 guesses out of a million.
4. **Why does "forgot password" say "if this email has an account…" every time?** If it said "no such account", anyone could check which emails are registered (user enumeration).
5. **How does Google sign-in work here?** Google's button gives the browser a signed **ID token** (a JWT). The server verifies the signature with Google's public keys, checks the audience is our client ID and that Google says the email is verified, then creates or finds the user and starts our own session. We never see the Google password.
6. **Why link a Google login to an existing account with the same email?** Google has proved they own that email, so it's the same person. We only link when Google marks the email verified.
7. **Why make passwordHash nullable instead of storing a random password for Google users?** It's honest: `hasPassword: false` lets the UI offer "Set a password" and lets deletion ask for `DELETE` instead of a password they don't know.
8. **How is suspension instant now?** Access tokens last 15 minutes and are stateless, so the token alone can't know about a suspension. `requireActiveUser` checks `isSuspended` and `emailVerified` in the database on each app request. That costs one indexed lookup by primary key, which is cheap.
9. **How does location privacy work, and why on the server?** The API rounds latitude and longitude to 2 decimals (about 1 km) and removes the street address for anyone who isn't the owner or matched with them. If we only hid it in React, anyone could read the exact pin in the network tab.
10. **Why "City, State" strings instead of a cities table?** India has duplicate city names in different states. A fixed list in a JSON file is simple, shared by client and server, and validated on both. A table with ids would be the next step if we needed per-city data.
11. **Why load the city list and the map lazily?** The list is ~100 KB and Leaflet ~150 KB. Dynamic `import()` puts them in separate chunks that only download on pages that use them, so the landing page stays fast.
12. **Why per-user rate limits instead of per-IP?** In India many people share one IP (college Wi-Fi, mobile carriers). Limiting by user id is fairer and harder to dodge once you need an account.
13. **How do listings expire?** A job runs every 6 hours (and once at start-up) and archives active listings older than 60 days. Search also hides listings whose available date passed more than 60 days ago.
