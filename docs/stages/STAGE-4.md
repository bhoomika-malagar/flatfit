# Stage 4: The matching engine ⭐

This is the part of the project to lead with in interviews.

## How matching works

```
              ┌────────────────────────────┐
 my profile ─►│ 1. HARD FILTERS (SQL WHERE) │  same city, budgets overlap, both gender preferences OK,
              │    can these two ever live  │  move-in within 60 days, no smoking/pet dealbreaker,
              │    together?                │  not already swiped
              └─────────────┬──────────────┘
                            ▼  up to 200 people
              ┌────────────────────────────┐
              │ 2. SOFT SCORE (TypeScript)  │  F 20 + L 25 + A 15 + T 25 + S 15 = 100
              │    how well would they fit? │  each dimension returns a score AND a reason
              └─────────────┬──────────────┘
                            ▼
              ┌────────────────────────────┐
              │ 3. SORT best-first, top 20  │  → Discover deck
              └────────────────────────────┘
```

**Why split it?** Filtering in the database is fast and uses indexes, so we never load people who could never match. Scoring needs nuanced logic, which is clearer (and testable) as pure TypeScript functions.

**Explainability:** every score comes with a breakdown, like "Both asleep before 11 pm (25/25)" or "Talk about it: guests rarely vs most weekends". That builds user trust, and it's the feature that makes this project different from a listings site.

## Likes and matches

- `POST /api/swipes` saves a LIKE or PASS. A unique constraint on `(fromUserId, toUserId)` makes double-swiping impossible (409).
- After saving a LIKE, we check for a LIKE in the other direction. If there is one, a `Match` is created with the score at that moment.
- A pair is always stored as `(smaller id, larger id)`, so A–B and B–A can't both exist. The unique constraint on `(userAId, userBId)` enforces it.
- **Race condition:** if both people like each other at the same instant, each request saves its swipe _before_ checking for the other's. At least one will see both likes, and if both do, the unique constraint blocks the duplicate. There's a test that fires both likes in parallel.
- **Unmatch** deletes the match but keeps the swipes, so you won't be shown each other again.
- Room cards now show **your fit with the owner**.

## Endpoints

| Method | Path                               | What it does                                                     |
| ------ | ---------------------------------- | ---------------------------------------------------------------- |
| GET    | `/api/matches/candidates?limit=20` | Ranked people for Discover (400 `PROFILE_REQUIRED` if no quiz)   |
| POST   | `/api/swipes`                      | `{ toUserId, action: 'LIKE' \| 'PASS' }` → `{ matched, match? }` |
| GET    | `/api/matches`                     | Your matches, each with the other person's profile and breakdown |
| DELETE | `/api/matches/:id`                 | Unmatch (either person only)                                     |

## Demo data

`npm run db:seed -w server` creates 9 people and 6 rooms in Hubli. **Demo login: `demo@flatfit.demo` / `flatmate123`.** Riya, Ananya and Meera have already liked the demo account, so liking them back creates a match straight away. It's safe to re-run: only `@flatfit.demo` accounts are replaced.

## What you should be able to explain

1. **Walk me through your matching algorithm.** Hard filters in SQL → weighted score across five lifestyle dimensions → sort, top 20. Each dimension returns a score and a human-readable reason.
2. **Why those weights?** Sleep and tidiness affect daily life most (25 each), food is a strong cultural factor in India (20), and smoking/drinking and guests/pets are important but less frequent (15 each). They live in one place, so they're easy to tune.
3. **Why pure functions, and how did you test them?** No database or HTTP means fast, deterministic unit tests. We check that identical people score 100, that the score is symmetric, that it stays within 0–100, and that further-apart sleep times score lower.
4. **How do you prevent duplicate likes and duplicate matches?** Database unique constraints, plus ordering each pair so it can only be stored one way.
5. **What race condition exists, and how did you handle it?** Two simultaneous mutual likes could both miss each other or both create a match. Insert first, check second, and let the unique constraint dedupe.
6. **What's an optimistic UI update?** The card leaves (or the match disappears on unmatch) _before_ the server answers. If the request fails, we roll back. It makes the app feel instant.
7. **How would this scale to a million users?** Keep hard filters in SQL with indexes on `(city, budgetMin, budgetMax)`, precompute scores in a background job, cache candidate lists, and use a vector or feature store if scoring gets more complex.
8. **What's a seed script, and why make it idempotent?** It fills the database with realistic demo data. Being able to re-run it safely means anyone can reset a demo environment with one command.
