# Stage 2: Profiles and the lifestyle quiz

## What was built

- **`Profile` table** (one per user, a 1:1 relation): basics (age, city, budget, move-in date, areas, bio) and the 10 lifestyle answers grouped by FLATS. Enums in the database (`Food`, `SleepTime`, `Smoking` …) mean only valid answers can be stored.
- **Profiles API** with validation, including a cross-field rule: minimum budget ≤ maximum budget.
- **Quiz** (14 questions + a details step) saves with one `PUT`. Retaking it starts pre-filled with your previous answers.
- **Profile page** with real data, inline editing (`PATCH`), change password, log out and delete account.
- One list of questions (`client/src/lib/profile.ts`) drives both the quiz and the labels on profile pages, so they can never disagree.
- 7 new tests (25 total).

## Endpoints

| Method | Path                    | What it does                                          |
| ------ | ----------------------- | ----------------------------------------------------- |
| GET    | `/api/profiles/me`      | Your profile, or `null` if you haven't taken the quiz |
| PUT    | `/api/profiles/me`      | Create or fully replace your profile (the quiz)       |
| PATCH  | `/api/profiles/me`      | Change some fields (edit profile)                     |
| GET    | `/api/profiles/:userId` | Someone else's public profile (no email)              |

## What you should be able to explain

1. **PUT vs PATCH?** PUT sends the _whole_ resource and replaces it; doing it twice gives the same result (it's _idempotent_). PATCH sends only the fields that change.
2. **What is an upsert?** "Update if it exists, otherwise insert", done in one database operation. The quiz uses it, so taking it the first time and retaking it are the same request.
3. **What is a 1:1 relation and how is it stored?** Each user has at most one profile. `profiles.userId` is both the primary key and a foreign key to `users.id`, so the database itself prevents a second profile.
4. **Why enums in the database?** The database rejects anything outside the allowed values, even if a bug in the API let something through. That's defence in depth.
5. **What does `onDelete: Cascade` do?** Deleting a user automatically deletes their profile, so no orphaned rows are left behind.
6. **Why does `GET /profiles/me` return `null` instead of 404?** "You haven't done the quiz yet" is a normal state, not an error. The frontend uses `null` to show the "Take the quiz" button.
7. **What are query keys and cache invalidation (TanStack Query)?** Each piece of server data is cached under a key like `['profile','me']`. After saving, we update or invalidate that key, so every screen showing it refreshes automatically.
8. **Why is the question list shared between the quiz and the profile page?** It's a single source of truth: change a label once and every screen updates.
