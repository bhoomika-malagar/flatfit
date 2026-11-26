# Stage 3: Room listings (full CRUD)

## What was built

- **`Listing` table** with enums for type, furnishing and status, plus a **composite index** on `(city, status, rent)` that matches the most common search.
- **Full CRUD API** with **authorization**: only the owner (or an admin) can edit or delete. A missing listing gives 404; someone else's gives 403.
- **Search** with filters (city, type, flat type, max rent), sorting, and **offset pagination** (`page`, `limit`, `total`, `totalPages`). Count and page queries run together in one transaction.
- **Rooms page**: filters stored in the URL, Previous/Next pagination, an "All rooms / My listings" tab, and empty states.
- **Room detail**: owner controls (edit, mark as filled / active again, delete with confirmation).
- **One form** reused for creating (`POST`) and editing (`PATCH`).
- 6 new tests (31 total).

## Endpoints

| Method | Path                                                         | What it does               | Status codes       |
| ------ | ------------------------------------------------------------ | -------------------------- | ------------------ |
| GET    | `/api/listings?city=&type=&bhk=&maxRent=&sort=&page=&limit=` | Search active listings     | 200, 400           |
| GET    | `/api/listings/mine`                                         | Your listings, any status  | 200                |
| GET    | `/api/listings/:id`                                          | One listing with its owner | 200, 404           |
| POST   | `/api/listings`                                              | Create                     | 201, 400           |
| PATCH  | `/api/listings/:id`                                          | Update fields or status    | 200, 400, 403, 404 |
| DELETE | `/api/listings/:id`                                          | Delete                     | 204, 403, 404      |

## What you should be able to explain

1. **What is CRUD, and how does it map to HTTP?** Create = POST, Read = GET, Update = PATCH/PUT, Delete = DELETE.
2. **Authentication vs authorization?** Authentication is _who are you_ (the JWT, a 401 if missing). Authorization is _are you allowed to do this_ (owner check, a 403 if not).
3. **Why 404 for a missing listing but 403 for someone else's?** The listing exists, but you lack permission. (Some APIs return 404 for both, to hide that it exists. That's a trade-off worth mentioning.)
4. **What is pagination and why use it?** Return results in pages (`LIMIT 12 OFFSET 12`) instead of everything at once. It's faster, uses less memory, and makes for a better UI. Offset pagination is simple. _Cursor_ pagination (we'll use it for chat) is better for large or fast-changing lists, because offsets get slow and can skip rows when new items are added.
5. **What is a database index, and why `(city, status, rent)`?** An index is like a book's index: the database jumps to matching rows instead of scanning the whole table. A _composite_ index matches queries that filter on those columns in that order. Our search is exactly `city = ? AND status = 'ACTIVE' AND rent <= ?`.
6. **Why are filters stored in the URL?** Searches can be shared and bookmarked, survive a refresh, and work with the Back button.
7. **Why validate query params?** Everything in a URL is a string chosen by the user. `?page=0` or `?sort=hack` must give a clean 400, not a crash.
8. **Why does `/mine` come before `/:id` in the router?** Express matches routes top to bottom. Otherwise "mine" would be treated as a listing id.
9. **What does invalidating `['listings']` do after a create, edit or delete?** It marks every cached listings query as stale, so search results and "My listings" refetch and show the change.
