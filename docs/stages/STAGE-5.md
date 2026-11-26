# Stage 5: Real-time chat and meet-ups

## What was built

- **Messages** and **meet-up requests**, both belonging to a match. A match _is_ the conversation, so unmatching deletes the chat (cascade).
- **Socket.io** on the same port as the API. Connections are authenticated with the same JWT, and each user joins a private room `user:<id>`.
- **Live events:** new message, message deleted, messages read, meet-up updated, typing, new match, match removed.
- **Cursor pagination** for chat history ("Load earlier messages").
- **Read receipts** ("seen"), an **unread badge** in the nav, **typing indicator**, **soft delete** of your own messages.
- **Meet-ups:** propose a place and time; the other person accepts or declines; the proposer can cancel.
- The demo account starts with a chat and a meet-up request from Meera.
- 9 new tests (54 total), including one that opens a **real socket** and checks a message arrives live, and one that rejects a bad token.

## How a message travels

```
Riya types "Hi!" and presses Send
  │
  ├─► POST /api/matches/:id/messages      (normal REST: auth, validation, 201)
  │      └─ server saves it in Postgres FIRST
  │      └─ then emits 'message:new' to rooms user:riya AND user:aditi
  │
  └─► Aditi's browser (socket open since login)
         └─ RealtimeBridge receives 'message:new'
         └─ adds it to the TanStack Query cache for that chat
         └─ the chat screen re-renders — no polling, no refresh
```

## Endpoints and events

| Method     | Path                                       | What it does                                                    |
| ---------- | ------------------------------------------ | --------------------------------------------------------------- |
| GET        | `/api/matches/:id/messages?before=&limit=` | Older messages, cursor-paginated                                |
| POST       | `/api/matches/:id/messages`                | Send (then pushed live)                                         |
| POST       | `/api/matches/:id/read`                    | Mark the other person's messages read                           |
| DELETE     | `/api/messages/:id`                        | Soft-delete your own message                                    |
| GET / POST | `/api/matches/:id/meetups`                 | List / propose a meet-up                                        |
| PATCH      | `/api/meetups/:id`                         | `ACCEPTED`, `DECLINED` (other person) or `CANCELLED` (proposer) |

Socket events (server → client): `message:new`, `message:deleted`, `messages:read`, `meetup:updated`, `typing`, `match:new`, `match:removed`. Client → server: `typing`.

## What you should be able to explain

1. **HTTP vs WebSockets?** HTTP is request → response: the browser must ask. A WebSocket stays open, so the server can push the moment something happens. Polling ("ask every 2 seconds") wastes requests and still lags.
2. **Why send messages over REST but receive them over the socket?** REST reuses validation, auth, rate limits and error handling, and the message is safely in the database before anyone is told. The socket is only for pushing.
3. **How is the socket authenticated?** The access token goes in the handshake (`auth: { token }`). The server verifies it before accepting the connection. If it's expired, the client refreshes and reconnects.
4. **What are rooms?** Named groups of connections. Each user joins `user:<id>`, so "send to Aditi" reaches every tab and device she has open.
5. **Cursor vs offset pagination for chat?** New messages keep arriving. With page numbers, everything shifts and you'd see duplicates or miss messages. A cursor ("older than this timestamp") is stable, and it uses the `(matchId, createdAt)` index.
6. **What is a soft delete, and why use it here?** Set `deletedAt` instead of removing the row. The chat keeps its shape ("Message deleted") and the action is auditable. The text is never sent again.
7. **How does the frontend stay consistent?** One `RealtimeBridge` turns socket events into TanStack Query cache updates. Screens only read the cache. New messages are de-duplicated by id, because the sender gets them both from the POST response and the socket.
8. **How would you scale this to many servers?** Each server only knows its own sockets. Use the Socket.io Redis adapter so an event emitted on server A reaches users connected to server B. Keep "save first, then push" so nothing is lost.
