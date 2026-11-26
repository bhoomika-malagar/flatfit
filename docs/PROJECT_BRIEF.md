# FlatFit: master project brief

> Paste this whole file into an AI coding agent (Antigravity, Claude Code, Cursor) at the start of a session.
> Then say which stage to build, e.g. "Build Stage 2 according to the brief."
> This file is the single source of truth for the project.

---

## 0. How to work on this project (instructions for the AI agent)

- Owner: **Bhoomika Malagar** (GitHub: `bhoomika-malagar`, repo: `flatfit`). This is a portfolio project for SDE placements, so code must be clean, typed, tested and easy to explain in an interview.
- Build **one stage at a time**. Each stage goes on its own branch (`stage-N-short-name`), is merged into `main` through a PR, and uses conventional commit messages (`feat:`, `fix:`, `chore:`, `docs:`, `test:`).
- Before writing code for a stage, list the files you'll create or change and the API endpoints, then build.
- Do not change the tech stack, folder structure, response envelope or design tokens without asking.
- At the end of each stage:
  1. `npm run format && npm run lint && npm run typecheck && npm test && npm run build` must all pass.
  2. Write `docs/stages/STAGE-N.md`: what was built, the API endpoints, and **"What you should be able to explain"** (5–10 likely interview questions about this stage, each with a short answer).
  3. Update the README's progress checklist.
- Teach while building. Explain _why_ behind each important decision in code comments and in the stage doc. Prefer clear code over clever code.
- Never commit `.env` files, secrets, ID numbers or real personal data.

---

## 1. Problem statement

**Context.** Millions of students and young professionals move to Bengaluru, Pune, Hyderabad, Hubli and other Indian cities every year, and most share a rented flat to afford it. Rent agreements usually lock people in for **11 months**, yet flatmates are chosen through WhatsApp groups, Facebook posts and brokers, often after a single call.

**Problem.** Existing platforms match on _listing_ attributes (rent, location, BHK). They ignore _lifestyle compatibility_: sleep schedule, cleanliness, guests, smoking, food habits (veg/non-veg matters a lot in India), pets and work-from-home noise. Mismatches cause daily conflict, early exits, lost deposits and bad years.

**Solution.** FlatFit is a web platform where users build a lifestyle profile, see **ranked matches with an explainable compatibility score** ("87% fit: you both sleep before 11:30 and both do dishes the same night"), chat in real time, plan a meet-up before moving in, and build trust through verification and reporting.

**Users.** (a) People who have a room and need a flatmate. (b) People looking for a room or someone to rent with.

**Success metrics.** Match → chat conversion, chat → meet-up conversion, % of verified profiles, reports per 100 matches.

**Business model.** Paid verified listings and listing boosts (Razorpay, test mode in this project).

### Pros, cons and mitigations

| Pros                                                      | Risks                                       | Mitigation                                             |
| --------------------------------------------------------- | ------------------------------------------- | ------------------------------------------------------ |
| Real, relatable pain                                      | Two-sided marketplace (no users = no value) | Seed realistic demo data                               |
| Real algorithm, not only CRUD                             | Dishonest self-reporting                    | Verification badges, reports, meet before moving in    |
| Clear monetization                                        | Safety when meeting strangers               | Block/report, verified badges, safety tips             |
| India-specific (food, 11-month leases, gender preference) | Privacy law (DPDP Act 2023)                 | Never store ID numbers; store only verification status |
| Covers real-time, trust & safety and payments             | Competitors (NoBroker, Flatmate.in)         | Differentiator: explainable lifestyle matching         |

---

## 2. Tech stack (fixed)

| Layer        | Choice                                                                                                        | Why                                        |
| ------------ | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| Frontend     | React 19 + Vite + TypeScript                                                                                  | Industry standard, fast, type-safe         |
| Styling      | Tailwind CSS v4 (tokens in `client/src/index.css` `@theme`)                                                   | Design system in one place                 |
| Routing      | React Router 7                                                                                                |                                            |
| Server state | TanStack Query                                                                                                | Caching, refetching, loading/error states  |
| Client state | Zustand (added in Stage 1 for the auth session)                                                               | Small, simple global state                 |
| Forms        | React Hook Form + Zod                                                                                         | Same validation rules as the backend       |
| Backend      | Node 22 + Express 5 + TypeScript (ESM)                                                                        | REST API                                   |
| Database     | PostgreSQL 16 + Prisma 7 (with `@prisma/adapter-pg`)                                                          | Relational data, constraints, transactions |
| Real-time    | Socket.io (Stage 5)                                                                                           | Chat, typing, notifications                |
| Auth         | JWT access token (15 min, in memory) + refresh token (7 days, httpOnly cookie, rotated, hashed in DB), bcrypt |                                            |
| Uploads      | Multer + Cloudinary (Stage 2)                                                                                 |                                            |
| Tests        | Vitest + Supertest                                                                                            |                                            |
| DevOps       | Docker Compose (local Postgres), GitHub Actions CI                                                            |                                            |
| Deploy       | Vercel (client), Render (API), Neon (Postgres)                                                                | Free tiers                                 |

### Folder structure

```
flatfit/
├── client/                      React app
│   └── src/
│       ├── components/{ui,layout,landing,...}
│       ├── pages/               one file per route
│       ├── hooks/               useXxx hooks (TanStack Query lives here)
│       ├── lib/api.ts           fetch wrapper, unwraps the response envelope
│       └── index.css            design tokens
├── server/
│   ├── prisma/schema.prisma
│   ├── prisma.config.ts
│   ├── src/
│   │   ├── config/env.ts        Zod-validated env vars
│   │   ├── lib/prisma.ts        single PrismaClient
│   │   ├── middleware/          errorHandler, auth, validate, rateLimit
│   │   ├── modules/<feature>/   <feature>.routes.ts → .controller.ts → .service.ts → .schemas.ts
│   │   ├── utils/               ApiError, response helpers
│   │   ├── routes.ts            mounts every module under /api
│   │   ├── app.ts               builds the Express app (imported by tests)
│   │   └── server.ts            starts listening
│   └── tests/
├── docs/                        brief, architecture, design, stage notes
├── docker-compose.yml
└── .github/workflows/ci.yml
```

### API conventions

- Base path `/api`. Plural nouns (`/listings`, `/matches`). Correct HTTP verbs and status codes (201 on create, 204 on delete, 400/401/403/404/409 as appropriate).
- Success: `{ "success": true, "data": ... }`. Error: `{ "success": false, "error": { "code", "message", "details?" } }`.
- Validate every request body, params and query with Zod. Throw `ApiError` for expected errors; the central `errorHandler` formats everything.
- Lists support pagination (`?page=&limit=` or cursor for chat), filtering and sorting.
- Controllers stay thin. Business logic lives in services. Only services talk to Prisma.

---

## 3. Data model (target)

```
User            id, email (unique), passwordHash, role (USER|ADMIN), isVerified, createdAt, updatedAt
RefreshToken    id, userId, tokenHash, expiresAt, revokedAt
Profile         userId (1:1), name, age, gender, occupation, bio, photos[], city, areas[]
LifestylePrefs  userId (1:1)
                food (VEG|EGG|NON_VEG), sleepTime, wakeTime,          ← FLATS: F, L
                smoking (NEVER|OUTSIDE|ANYWHERE), drinking,           ← A
                cleanliness (1-5),                                    ← T
                guests (1-5), noiseTolerance (1-5),                   ← S
                pets, wfh, genderPreference, budgetMin, budgetMax, moveInDate, dealbreakers[]
Listing         id, ownerId, type (HAVE_ROOM|NEED_ROOM), city, locality, rent, deposit, bhk,
                furnishing, amenities[], photos[], availableFrom, status (ACTIVE|FILLED|ARCHIVED), isBoosted
Swipe           fromUserId, toUserId, action (LIKE|PASS)   @@unique([fromUserId, toUserId])
Match           id, userAId, userBId, score, scoreBreakdown (Json), createdAt   @@unique([userAId, userBId])
Conversation    id, matchId (1:1)
Message         id, conversationId, senderId, body, readAt, deletedAt, createdAt
MeetupRequest   id, matchId, proposedById, proposedAt, place, status (PENDING|ACCEPTED|DECLINED|CANCELLED)
Report          id, reporterId, targetUserId, reason, details, status (OPEN|RESOLVED|DISMISSED)
Block           blockerId, blockedId   @@unique
Verification    id, userId, docType, status (PENDING|APPROVED|REJECTED), reviewedById, reviewedAt
Payment         id, userId, listingId, razorpayOrderId, amount, status
```

---

## 4. The matching engine (Stage 4, the centrepiece)

Lives in `server/src/modules/matching/`. The scoring functions must be **pure** and unit-tested.

1. **Hard filters (in SQL, via Prisma `where`):** same city; budget ranges overlap; gender preferences compatible both ways; move-in dates within ±30 days; no dealbreaker conflict (e.g. "no smokers" vs a smoker); neither user has blocked the other; not already swiped.
2. **Soft score, 0–100**, weighted sum of FLATS sub-scores (weights in `matching.config.ts`):
   - Food 20: same = full; VEG vs NON_VEG = 0; EGG is partial.
   - Lights out 25: overlap of sleep windows, with a penalty per hour of difference.
   - Air 15: smoking/drinking compatibility.
   - Tidiness 25: `1 - |a - b| / 4`.
   - Social 15: guests + noise tolerance difference.
3. **Explainability:** return `scoreBreakdown: { dimension, score, max, reason, fits: boolean }[]`. The UI shows the reasons on the match card.
4. **Mutual like → Match** inside a `prisma.$transaction`: insert the Swipe, check for the reverse LIKE, create the Match + Conversation atomically. The unique constraint prevents duplicates under race conditions.

---

## 5. CRUD coverage

| Resource            | Create              | Read                                | Update                    | Delete                |
| ------------------- | ------------------- | ----------------------------------- | ------------------------- | --------------------- |
| Auth/User           | register            | `GET /auth/me`                      | change password           | delete account        |
| Profile + Lifestyle | onboarding quiz     | view own/other                      | edit                      | cascades with account |
| Listings            | post                | list (filter/sort/paginate), detail | edit, mark filled         | delete                |
| Swipes              | like/pass           | –                                   | undo last                 | –                     |
| Matches             | auto on mutual like | list                                | –                         | unmatch               |
| Messages            | send                | paginated history                   | mark read                 | delete own (soft)     |
| Meet-ups            | propose             | list                                | accept/decline/reschedule | cancel                |
| Reports/Blocks      | report/block        | admin queue                         | admin resolves            | unblock               |
| Verification        | submit              | admin queue                         | approve/reject            | –                     |

---

## 6. Stages

**Frontend-first:** every screen already exists in `client/src/pages` using sample data from `client/src/mocks/data.ts` (shapes match the planned API). Each stage builds the backend for its feature, then replaces the mock import on those screens with a TanStack Query hook in `client/src/hooks`. Keep the existing UI and design; extend it rather than rebuilding. Delete a mock once nothing imports it.

Screens: `/` landing, `/signup`, `/login`, `/onboarding` (quiz), `/discover` (swipe deck), `/matches`, `/chat/:id`, `/rooms`, `/rooms/:id`, `/rooms/new`, `/profile`, `/admin`. Run `VITE_DEMO_MODE=true npm run dev -w client` to skip login and get a menu that jumps between them (no API needed).

**Migrations:** after changing `schema.prisma`, run `npm run db:migrate -w server -- --name <change>` and commit the generated folder under `server/prisma/migrations/`.

| #   | Stage                    | Scope                                                                                                                                                                                                                                  | Concepts to learn                                                           |
| --- | ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| 0   | Foundation ✅            | Monorepo, TS, ESLint/Prettier, Docker Postgres, Prisma, Express skeleton with error handling + `/api/health`, landing page with design system, CI, docs                                                                                | Project structure, env validation, middleware, CI                           |
| 1   | Auth                     | `POST /auth/register`, `/login`, `/refresh`, `/logout`, `GET /auth/me`; bcrypt; JWT access + rotating refresh cookie; `requireAuth` middleware; rate limiting on auth; Signup/Login pages; Zustand auth store; protected routes; tests | Hashing, JWT vs sessions, cookies (httpOnly, SameSite), XSS/CSRF trade-offs |
| 2   | Profile + quiz           | Multi-step lifestyle quiz (12 questions grouped by FLATS), Profile + LifestylePrefs CRUD, photo upload to Cloudinary, profile page                                                                                                     | Form state, multipart uploads, 1:1 relations, enums                         |
| 3   | Listings                 | Listing CRUD, ownership checks, search with filters (city, rent range, BHK, type), sorting, pagination, indexes, listing pages                                                                                                         | REST design, query params, indexes, pagination                              |
| 4   | Matching                 | Engine (section 4), `GET /matches/candidates`, `POST /swipes`, `GET /matches`, `DELETE /matches/:id`; swipe deck UI (drag/keyboard), match card with reasons; thorough unit tests                                                      | Algorithms, transactions, unique constraints, optimistic UI                 |
| 5   | Chat + meet-ups          | Socket.io authenticated with JWT; rooms per conversation; messages persisted; typing + read receipts; cursor pagination; meet-up proposals                                                                                             | WebSockets vs polling, event-driven design                                  |
| 6   | Trust & safety           | Verification submission + admin review, report/block, admin dashboard, RBAC `requireRole('ADMIN')`, Helmet/CORS review, rate limits                                                                                                    | RBAC, OWASP basics                                                          |
| 7   | Payments, polish, deploy | Razorpay test checkout + webhook signature verification for verified listing/boost, empty/error states, accessibility pass, Swagger docs at `/api/docs`, seed script, deploy (Vercel/Render/Neon), demo GIF in README                  | Payments, webhooks, deployment                                              |

---

## 7. Design system (from the moodboard; keep it)

Mood: playful and bold, like a notebook pinned with stickers. Inspirations: pastel cards with serif headings and coral pill buttons; a cream editorial page with a striped hero, a marquee strip and a dashed "take the quiz" box; a ruled index-grid header with tall colour panels led by huge letters.

- **Colours** (Tailwind tokens): `paper #F1ECE1`, `paper-deep #E8E0D0`, `ink #22201C`, `ink-soft #5B554C`, `tomato #E4472B` (the action colour, buttons only), `butter #F3CB4E`, `sky #9FC1EE`, `blush #F0A3C4`, `mint #BEE3CC`, `cobalt #3465D9`.
- **FLATS colours** are fixed everywhere: Food = mint, Lights out = cobalt, Air = sky, Tidiness = butter, Social = blush. Use them for score bars, quiz steps and chips.
- **Type:** Gloock (display serif, headings and big numbers), Archivo variable (body/UI; the 125% width is used for the giant FLATS letters). Sentence case everywhere. No all-caps labels.
- **Shapes:** 2px ink borders; ruled grid cells for headers/footers; pill buttons with a hard bottom shadow; cards at 24–28px radius; a turned card behind the active card; round stickers; one hand-drawn squiggle per page at most; `.marker` highlighter used once per page; `.grid-paper` texture for hero sections.
- **Motion:** only one orchestrated moment per screen (e.g. the score counting up). Respect `prefers-reduced-motion`. Swipe gestures in Stage 4 track the pointer and are interruptible.
- **Copy:** plain, specific, Indian context (₹, BHK, chai, 11-month agreement). Buttons say what happens ("Take the quiz", "Send request"). Errors say what went wrong and how to fix it.
- **Accessibility:** visible focus ring (cobalt), keyboard support for every interaction, alt text and labels, contrast AA.

---

## 8. Recruiter pitch

"I built FlatFit, a flatmate-matching platform for India's rental market. Instead of matching on listings, it ranks people by lifestyle compatibility using a weighted scoring engine with hard-constraint filtering in SQL and an explainable score breakdown. It's a React + TypeScript frontend with an Express REST API on PostgreSQL via Prisma, JWT auth with refresh-token rotation, real-time chat over Socket.io, role-based admin moderation, Razorpay payments and CI on GitHub Actions."
