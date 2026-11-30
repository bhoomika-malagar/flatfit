# Stage 7: Trust and safety, admin panel

## What was built

**For users**

- **Report** someone from their swipe card, the chat header, or their room page. Pick a reason, add details, and optionally block them at the same time. Reported people never learn who reported them.
- **Block**: removes any match and chat between you, and hides you from each other everywhere (Discover, Rooms, likes). Blocking is stored one way but works both ways. Unblock from Profile → Blocked people.
- **Get verified**: upload a photo of a college, employee or government ID. An admin reviews it and approves (you get the badge) or rejects with a reason.

**For admins**

- **Role-based access control (RBAC):** `/api/admin/*` needs `role = ADMIN` (401 for guests, 403 for users). The Admin tab and page only appear for admins, and everyone else gets a normal 404.
- **Admin panel**: stats, an ID check queue (approve, or reject with a reason), and a report queue (suspend or dismiss).
- **Suspend**: the person can't log in, every session ends immediately, and they disappear from Discover and Rooms. Other open reports about them are closed with the same decision. Suspensions can be lifted.
- **Audit trail**: every decision stores _who_ made it and _when_, and the panel shows it ("Approved by FlatFit Admin, 27 Nov, 8:02 pm").
- **`npm run make-admin -w server -- you@example.com`** makes an account an admin. There's deliberately no website button for this.

**Privacy by design:** we never store ID numbers, and the ID photo link is deleted from our database as soon as an admin decides. Only the outcome is kept.

10 new tests (71 total): blocks hide people and delete chats, one open report per person, RBAC 401/403, verification approval clears the photo, suspension ends sessions and blocks login.

## Endpoints

| Method      | Path                             | Who   | What it does                                                    |
| ----------- | -------------------------------- | ----- | --------------------------------------------------------------- |
| POST        | `/api/reports`                   | user  | Report someone (409 if you already have an open report on them) |
| GET / POST  | `/api/blocks`                    | user  | List / block (removes the match)                                |
| DELETE      | `/api/blocks/:userId`            | user  | Unblock                                                         |
| GET / POST  | `/api/verifications/me`          | user  | Your latest request / send a new one                            |
| GET         | `/api/admin/stats`               | admin | Counts for the dashboard                                        |
| GET / PATCH | `/api/admin/verifications[/:id]` | admin | Queue / approve or reject                                       |
| GET / PATCH | `/api/admin/reports[/:id]`       | admin | Queue / suspend or dismiss                                      |
| PATCH       | `/api/admin/users/:id`           | admin | Lift (or set) a suspension                                      |

**Demo login:** `demo@flatfit.demo` / `flatmate123`. For the admin side, make your own account an admin with `npm run make-admin -w server -- you@example.com` (2 reports and 2 ID checks are waiting). _(Updated after launch: the seed no longer creates `admin@flatfit.demo`, because a password in a public repo is public.)_

## What you should be able to explain

1. **What is RBAC, and where is it enforced?** Permissions come from a role (USER, ADMIN). It's enforced on the **server** with `requireAuth` + `requireRole('ADMIN')` on the whole admin router. Hiding the tab in React is only for convenience. Never trust the frontend for security.
2. **401 vs 403?** 401: we don't know who you are (log in). 403: we know who you are, and you're not allowed.
3. **Why do non-admins see a 404 for `/admin` instead of "forbidden"?** So the page doesn't advertise that it exists, which slightly reduces what attackers learn.
4. **Why is the first admin created by a script, not an API?** If any API could grant ADMIN, a single bug there could hand anyone full control. Granting the highest privilege should require direct database access.
5. **What happens when someone is suspended, step by step?** In one transaction: the report is resolved with the admin's id and time, `isSuspended` is set, and all their refresh tokens are revoked. Their access token stops being useful within 15 minutes, login and refresh return 403 `ACCOUNT_SUSPENDED`, and every search filters `isSuspended: false`.
6. **Why check suspension _after_ the password at login?** Otherwise "account suspended" would confirm to anyone that an email is registered.
7. **How does blocking work in the data model?** A `blocks` table with a composite primary key `(blockerId, blockedId)`, so blocking twice is impossible. For any query we collect "people I blocked + people who blocked me" and exclude them. Blocking also deletes the match inside a transaction, and the cascade removes the chat.
8. **What's an audit trail, and why does it matter?** A record of who did what and when (`resolvedById`, `resolvedAt`, `resolution`). For moderation it means accountability, the ability to review decisions, and protection if a decision is challenged.
9. **How do you handle sensitive data like IDs?** Data minimisation: never store ID numbers, ask people to cover them, delete the document link once reviewed, and keep only "verified: yes/no". That fits the spirit of India's DPDP Act.
10. **Why is the report dialog rendered at page level?** Blocking removes the chat or swipe card it was opened from. If the dialog lived inside that component, it would disappear before showing "Thanks". We found this with a browser test.
