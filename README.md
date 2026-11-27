# FlatFit

**Find a flatmate who lives like you do.**

FlatFit is a flatmate-matching platform for Indian cities. Most rental apps match on the flat: rent, location, BHK. FlatFit matches on how people actually live: food habits, sleep schedule, smoking, tidiness and guests (the **FLATS** dimensions). It shows a compatibility score that explains itself, before anyone signs an 11-month rent agreement.

> Full problem statement, data model and roadmap: [`docs/PROJECT_BRIEF.md`](docs/PROJECT_BRIEF.md)

## Tech stack

**Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, React Router, TanStack Query, Zustand, React Hook Form + Zod
**Backend:** Node.js, Express 5, TypeScript, Zod, JWT, bcrypt, Socket.io
**Database:** PostgreSQL 16, Prisma 7
**Storage:** Cloudinary (photos)
**Tooling:** ESLint, Prettier, Vitest, Supertest, Docker Compose, GitHub Actions

## Progress

- [x] Stage 0: Foundation (monorepo, API skeleton, database, design system, CI)
- [x] Stage 1: Authentication (JWT + rotating refresh tokens, bcrypt, protected routes)
- [x] Stage 2: Profile and lifestyle quiz
- [x] Stage 3: Listings (full CRUD, search, pagination, ownership checks)
- [x] Stage 4: Matching engine and swipe deck (explainable scoring, mutual likes, race-safe matches)
- [x] Stage 5: Real-time chat and meet-ups (Socket.io, cursor pagination, read receipts)
- [x] Stage 6: Photos for rooms and profiles (Cloudinary signed uploads)
- [x] Stage 7: Trust and safety: reports, blocks, ID verification, admin panel with RBAC and audit trail
- [ ] Stage 8: Polish and deployment

## Run it locally

You need **Node 22+**, **Docker Desktop** and **Git**.

```bash
git clone https://github.com/bhoomika-malagar/flatfit.git
cd flatfit
npm install                          # installs client + server, generates the Prisma client
cp server/.env.example server/.env   # Windows PowerShell: copy server\.env.example server\.env
                                     # optional: add Cloudinary keys to server/.env for photo uploads
npm run db:up                        # starts Postgres in Docker
npm run db:migrate -w server         # creates the tables
npm run db:seed -w server            # demo people and rooms in Hubli
npm run dev                          # API on :4000, web app on :5173
```

Open http://localhost:5173. The footer should say **"API and database online"**.

**Demo logins** (password `flatmate123` for all):

- `demo@flatfit.demo`: a regular user. Like Riya or Ananya on Discover for an instant match, and check the chat with Meera.
- `admin@flatfit.demo`: an admin, with reports and ID checks waiting in the Admin tab.

To make your own account an admin: `npm run make-admin -w server -- you@example.com`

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
