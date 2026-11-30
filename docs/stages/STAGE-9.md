# Stage 9: Putting FlatFit online

## How it's hosted

```
 Browser ──► Vercel (flatfit-chi.vercel.app)
              │  React website, served from Vercel's global CDN
              │  /api/*  ──forwarded──►  Render (flatfit-api-nssf.onrender.com)
              │                            Express API + listing-expiry job
 Browser ─────────── live chat (WebSocket) ──►┘        │
                                                       ▼
                                               Neon (PostgreSQL)
```

| Piece    | Service      | Free plan                                           |
| -------- | ------------ | --------------------------------------------------- |
| Website  | Vercel       | Plenty for a portfolio project                      |
| API      | Render       | 750 hours/month; sleeps after 15 minutes idle       |
| Database | Neon         | 0.5 GB; wakes in under a second                     |
| Email    | Brevo        | 300 emails/day                                      |
| Pinger   | cron-job.org | Visits the API every 10 minutes so it doesn't sleep |

## Emails from FlatFit's Gmail

Codes are sent from a FlatFit Gmail (for example `flatfit.app@gmail.com`) using the **Gmail API**, not SMTP. Render's free plan blocks the SMTP ports, so "Gmail + app password" would work on your laptop and fail once deployed. The Gmail API uses normal HTTPS. And because Gmail itself sends the email, spam filters trust it more than a third-party service sending "on behalf of" a Gmail address.

Do this once, signed in to Google as **the FlatFit Gmail** (use an incognito window so your personal account doesn't get mixed in):

1. **console.cloud.google.com** → project dropdown → **New Project** → `FlatFit Mail` → Create, then select it. (A separate project keeps this apart from the Google sign-in setup.)
2. Search **Gmail API** → **Enable**.
3. Search **OAuth consent screen** → **Get started**: app name `FlatFit`, support email the FlatFit Gmail, audience **External**, contact email the FlatFit Gmail → Create.
4. **Audience** → **Test users** → **Add users** → the FlatFit Gmail → Save. (Google only lets you **publish** once the app has a public home page and privacy policy, which we get after deploying; see step 9.)
5. **Clients** → **Create client** → type **Desktop app**, name `FlatFit mailer` → Create. Copy the **Client ID** and **Client secret**.
6. In `server\.env`:
   ```
   MAIL_FROM_EMAIL=flatfit.app@gmail.com
   GMAIL_CLIENT_ID=...apps.googleusercontent.com
   GMAIL_CLIENT_SECRET=GOCSPX-...
   ```
7. Run `npm run gmail:connect -w server`. Open the link it prints, sign in as the FlatFit Gmail, then:
   - Google warns **"Google hasn't verified this app"**: that's expected for your own app. Click **Advanced → Go to FlatFit (unsafe)**.
   - Tick **Send email on your behalf** → Continue.
8. The terminal prints `GMAIL_REFRESH_TOKEN=...`. Paste that line into `server\.env`, restart `npm run dev`, and sign up with any email to test.

9. **After the website is live**, publish so the token stops expiring (Testing-mode tokens last 7 days):
   - **Branding** → Application home page `https://flatfit-chi.vercel.app`, Application privacy policy link `https://flatfit-chi.vercel.app/privacy`, Authorised domains → **Add domain** `flatfit-chi.vercel.app` → Save.
   - **Audience** → **Publish app** → Confirm. (If it's still grey, hover over it: the tooltip names what's missing.)
   - Run `npm run gmail:connect -w server` again and put the new `GMAIL_REFRESH_TOKEN` in `server\.env` and on Render.

The token can only **send** email (the `gmail.send` permission). It can't read FlatFit's inbox. To cut it off, remove FlatFit at myaccount.google.com/permissions.

## What changed in the code

- **`vercel.json`** (repo root): how Vercel builds the site, forwarding `/api/*` to Render, sending every other path to `index.html` (so refreshing `/rooms/abc` works), and **switching off Vercel's caching of API responses**.
- **`render.yaml`** (repo root): a Render "Blueprint" describing the API service (build, start, health check, region, environment variables). Render creates the service from it.
- **Start command runs `prisma migrate deploy`** first, so new migrations apply automatically on every deploy.
- **`Cache-Control: no-store`** on every API response, so no CDN or browser ever stores someone's chats or matches.
- **`trust proxy`** (`TRUST_PROXY=2` on Render): the API sits behind two proxies (Vercel, then Render's own), so without this every visitor would look like the same IP and share one rate limit.
- **Cookie is `SameSite=Lax`** in production too. Because Vercel forwards `/api`, the browser sees the website and API as one site, so the login cookie is first-party and works in Safari.
- **Live chat connects straight to Render** (`VITE_SOCKET_URL`). Vercel's forwarding can't carry WebSockets. The socket logs in with the access token, not the cookie, so the different address doesn't matter.
- **`CLIENT_URL` can list several websites**, separated by commas.
- **The server refuses to start in production with the example JWT secret.**

## Deploy, step by step

Do these in order. Sign up to each service **with your GitHub account**; it saves connecting them later.

### 1. Neon (database)

1. Go to **neon.tech** → Sign up with GitHub.
2. Create a project: name `flatfit`, region **AWS Asia Pacific (Singapore)** (closest to India and to Render's Singapore region).
3. On the dashboard, click **Connect**. Turn **Connection pooling off** (Prisma's migrations need a direct connection), then copy the connection string. It looks like:
   `postgresql://neondb_owner:abc123@ep-cool-name-123456.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require`
4. Delete `&channel_binding=require` from the end, so it ends in `?sslmode=require`. Keep this string private; it's the database password.

### 2. Create the tables and demo data (from your laptop, once)

In a **new** PowerShell terminal in the `flatfit` folder:

```powershell
$env:DATABASE_URL="paste-your-neon-string-here"
npm run db:deploy -w server
npm run db:seed -w server
```

Then **close that terminal** (the trash-can icon). It's pointing at the live database, and the seed deletes everything before adding demo data.

### 3. Render (API)

1. Go to **render.com** → Sign up with GitHub.
2. **New → Blueprint** → pick the `flatfit` repository. Render finds `render.yaml` and shows a service called **flatfit-api**.
3. Fill in the values it asks for:
   - `DATABASE_URL`: your Neon string from step 1
   - `CLIENT_URL`: `https://flatfit-chi.vercel.app` (you'll confirm the exact address in step 4)
   - `GOOGLE_CLIENT_ID`, `CLOUDINARY_*`: copy from your `server\.env`
   - `MAIL_FROM_EMAIL`, `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REFRESH_TOKEN`: copy from your `server\.env` (see "Emails from FlatFit's Gmail" below), or leave empty for now
4. Click **Apply**. The first build takes about 5 minutes.
5. Open `https://flatfit-api-nssf.onrender.com/api/health` (use your service's address from the top of its Render page). You should see `"database":"up"`.

**If the address isn't exactly `flatfit-api-nssf.onrender.com`** (Render adds letters when a name is taken), put your real address in `vercel.json` (the `/api` rewrite), commit and push.

### 4. Vercel (website)

1. Go to **vercel.com** → Sign up with GitHub.
2. **Add New → Project** → import `flatfit`. Leave **Root Directory** as it is (`./`); `vercel.json` already has the build settings.
3. Open **Environment Variables** and add:
   - `VITE_GOOGLE_CLIENT_ID`: your Google Client ID
   - `VITE_SOCKET_URL`: `https://flatfit-api-nssf.onrender.com` (your Render address)
4. Click **Deploy**. You get an address like `https://flatfit-chi.vercel.app`.
5. If it's different from what you put in `CLIENT_URL` on Render, update it there (Render → flatfit-api → Environment), and Render redeploys.

### 5. Google sign-in

Google Cloud console → **Clients** → your client → **Authorised JavaScript origins** → add `https://flatfit-chi.vercel.app` → Save. It can take a few minutes to start working.

While the consent screen is in **Testing**, only test users can use Google sign-in. To let anyone in, click **Publish app** on the Audience page. For basic sign-in (email and name only), Google doesn't need a review.

### 6. Keep the API awake

1. Go to **cron-job.org** → sign up (free).
2. **Create cronjob**: URL `https://flatfit-api-nssf.onrender.com/api/health`, schedule **every 10 minutes**, save.

### 7. Make yourself admin on the live site

Sign up on the live site with your real email first, then in a new terminal:

```powershell
$env:DATABASE_URL="paste-your-neon-string-here"
npm run make-admin -w server -- your-email@gmail.com
```

Close that terminal afterwards.

### 8. Check everything works

- [ ] The footer says "API and database online"
- [ ] Sign up: the code arrives by email from the FlatFit Gmail (or, without the Gmail setup, appears in Render → Logs)
- [ ] Continue with Google works
- [ ] Demo login `demo@flatfit.demo` / `flatmate123`, Discover shows people
- [ ] Refresh the page on `/rooms`: you stay logged in (the cookie works)
- [ ] Open a chat in two browsers: messages appear instantly (WebSockets work)
- [ ] Upload a room photo (Cloudinary works)
- [ ] Post a room with a map pin; the map shows real streets

From now on, **every `git push` to main redeploys both** Vercel and Render automatically.

## What you should be able to explain

1. **Why three hosts instead of one?** Each piece needs something different. The website is static files, best served from a CDN close to users (Vercel). The API must run continuously for WebSockets and the scheduled job, which serverless platforms can't do (Render). The database needs persistent storage and backups (Neon).
2. **What's a reverse proxy, and why put Vercel in front of the API?** A server that forwards requests to another server. Here it makes the API look like it's on the same site as the website, so the login cookie is first-party (`SameSite=Lax`) and isn't blocked by browsers that block third-party cookies.
3. **Why turn off caching for the API?** A CDN that caches `/api/matches` could show one person's matches to the next visitor. `Cache-Control: no-store` plus the Vercel header make sure every request reaches the API.
4. **What does `trust proxy` do?** Behind proxies, the connection comes from the proxy, and the real visitor's IP is in the `X-Forwarded-For` header. `trust proxy = 2` tells Express to trust exactly two proxies' worth of that header, no more, so people can't fake their IP to dodge rate limits.
5. **How do database changes reach production?** Migrations are SQL files in git. On each deploy, `prisma migrate deploy` applies any that haven't run yet, in order, and never generates new ones (that's `migrate dev`, only for development).
6. **Where do secrets live?** In each platform's environment variables, never in git. The server validates them at startup and refuses to run with a placeholder JWT secret.
7. **What's the cold-start problem and how did you handle it?** Free Render services sleep after 15 idle minutes, and the next request waits ~30–50 seconds while it wakes. A scheduled ping to `/api/health` every 10 minutes keeps it awake. The real fix would be a paid always-on instance.
8. **What happens on `git push`?** Vercel and Render both watch the `main` branch. Vercel builds the website; Render builds the API, runs migrations and swaps to the new version once `/api/health` answers, so there's no downtime. GitHub Actions runs lint, typecheck and tests on the same push.
9. **Why the Gmail API instead of SMTP or an email service?** Free hosts block SMTP ports to stop spam, so SMTP fails after deploying. The Gmail API is plain HTTPS, sends from FlatFit's real address, and Gmail-sent mail passes spam checks. It uses OAuth: the server keeps a refresh token limited to "send email", swaps it for a 1-hour access token when needed, and never knows the Gmail password. The limit is roughly 500 emails a day; a growing app would move to a service like Amazon SES with its own domain. `sendEmail()` hides which provider is used, so that's a one-file change.
10. **How would this scale?** Add more API instances behind Render's load balancer; Socket.io would then need a Redis adapter so a message sent on one instance reaches people connected to another. Use Neon's connection pooler for many connections, and move the expiry job to a dedicated cron service so it doesn't run once per instance.
