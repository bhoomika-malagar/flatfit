# FlatFit

**Find a flatmate who lives like you do.**

FlatFit is a flatmate-matching platform for Indian cities. Most rental apps match on the flat: rent, location, BHK. FlatFit matches on how people actually live: food habits, sleep schedule, smoking, tidiness and guests (the **FLATS** dimensions). It shows a compatibility score that explains itself, before anyone signs an 11-month rent agreement.

## Try it live

**https://flatfit-chi.vercel.app**

| Account                           | Email               | Password      |
| --------------------------------- | ------------------- | ------------- |
| Demo user (has matches and chats) | `demo@flatfit.demo` | `flatmate123` |

The demo account is a sandbox: it only sees other sample people, and real users never see it. Or sign up with your own email or Google to meet real people. Runs on free hosting, so the first visit can take up to a minute while the server wakes up.

![FlatFit landing page](docs/screenshots/landing.png)
![Discover: a match with its FLATS score explained](docs/screenshots/discover.png)

## What it does

- **Lifestyle quiz and explainable matching:** five FLATS dimensions scored out of 100, with a reason for every point. Hard filters for city, budget, move-in date, stay length, gender preference and dealbreakers run in the database query.
- **Swipe, match, chat:** mutual likes create a match (race-safe with a unique pair constraint); a "Liked you" list shows who's waiting for your answer, but nobody can message until it's mutual. Real-time chat over Socket.io with typing indicators, read receipts and meet-up proposals.
- **Rooms:** full CRUD with search, filters, pagination, Cloudinary photos and a map pin. The exact address is shown only to the owner and their matches; everyone else sees a ~1 km area.
- **Accounts:** email verification and password reset with 6-digit codes sent from FlatFit's Gmail (Gmail API), Google sign-in, JWT access tokens with rotating refresh cookies and reuse detection.
- **Trust and safety:** reports, blocks, ID verification, an admin panel with role-based access and an audit trail, instant suspension, scam warnings, contact-info filtering and per-user rate limits.
- **Quality:** 94 API tests (Vitest + Supertest against a real Postgres), strict TypeScript end to end, CI on every push, automatic deploys.

> Full problem statement, data model and roadmap: [`docs/PROJECT_BRIEF.md`](docs/PROJECT_BRIEF.md)

## Tech stack

**Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, React Router, TanStack Query, Zustand, React Hook Form + Zod
**Backend:** Node.js, Express 5, TypeScript, Zod, JWT, bcrypt, Socket.io, express-rate-limit
**Database:** PostgreSQL 16, Prisma 7
**Services:** Cloudinary (photos), Gmail API (email), Google Identity Services (sign-in), Leaflet + OpenStreetMap (maps)
**Tooling:** ESLint, Prettier, Vitest, Supertest, Docker Compose, GitHub Actions
**Hosting:** Vercel (website), Render (API), Neon (PostgreSQL)

## Progress

- [x] Stage 0: Foundation (monorepo, API skeleton, database, design system, CI)
- [x] Stage 1: Authentication (JWT + rotating refresh tokens, bcrypt, protected routes)
- [x] Stage 2: Profile and lifestyle quiz
- [x] Stage 3: Listings (full CRUD, search, pagination, ownership checks)
- [x] Stage 4: Matching engine and swipe deck (explainable scoring, mutual likes, race-safe matches)
- [x] Stage 5: Real-time chat and meet-ups (Socket.io, cursor pagination, read receipts)
- [x] Stage 6: Photos for rooms and profiles (Cloudinary signed uploads)
- [x] Stage 7: Trust and safety: reports, blocks, ID verification, admin panel with RBAC and audit trail
- [x] Stage 8: Email verification, Google sign-in, all Indian cities, room maps with location privacy, anti-spam and anti-scam checks
- [x] Stage 9: Deployed on Vercel, Render and Neon, with emails from FlatFit's Gmail (guide: [`docs/stages/STAGE-9.md`](docs/stages/STAGE-9.md))

## Run it locally

You need **Node 22+**, **Docker Desktop** and **Git**.

```bash
git clone https://github.com/bhoomika-malagar/flatfit.git
cd flatfit
npm install                          # installs client + server, generates the Prisma client
cp server/.env.example server/.env   # Windows PowerShell: copy server\.env.example server\.env
                                     # optional: Cloudinary, Gmail and Google keys (see docs/stages/STAGE-6, 8 and 9)
npm run db:up                        # starts Postgres in Docker
npm run db:migrate -w server         # creates the tables
npm run db:seed -w server            # demo people and rooms in Hubballi
npm run dev                          # API on :4000, web app on :5173
```

Open http://localhost:5173. The footer should say **"API and database online"**.

New accounts must confirm their email. Until FlatFit's Gmail is connected (STAGE-9.md), the 6-digit code is printed in the terminal running `npm run dev`.

**Demo logins** (password `flatmate123` for all):

- `demo@flatfit.demo`: a regular user. Like Riya or Ananya on Discover for an instant match, and check the chat with Meera.

Demo accounts live in their own space: they only see each other, real people never see them, and password changes, account deletion and uploads are switched off for them.

There's no demo admin (its password would be public). Sign up, then make your own account an admin: `npm run make-admin -w server -- you@example.com`. Reports and ID checks from the demo people are waiting in the Admin tab.

### Useful scripts

| Command                           | What it does                                                       |
| --------------------------------- | ------------------------------------------------------------------ |
| `npm run dev`                     | Starts the database, API and web app together                      |
| `npm run lint` / `npm run format` | ESLint / Prettier                                                  |
| `npm run typecheck`               | TypeScript checks for both apps                                    |
| `npm test`                        | API tests (needs the database running)                             |
| `npm run db:migrate -w server`    | Creates and applies a new migration after changing `schema.prisma` |
| `npm run db:studio -w server`     | Opens Prisma Studio to browse the database                         |

## Project structure

```
client/   React app (pages, components, hooks, design tokens in src/index.css)
server/   Express API (modules/<feature>/ routes → controller → service), Prisma schema
docs/     Brief, architecture, design notes, per-stage notes
```

See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for how a request flows through the system.
