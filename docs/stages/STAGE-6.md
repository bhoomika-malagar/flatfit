# Stage 6: Photos (Cloudinary)

## What was built

- **Room photos:** up to 6 per listing, uploaded in parallel, with "Make cover" and "Remove". The first photo is the card cover, and the room page shows a gallery with thumbnails.
- **Profile photo:** add, change or remove it on the Profile page. It appears in the top bar, on swipe cards, matches, chats and room owner cards.
- People and rooms without photos keep the coloured initials and room illustration.
- **Signed direct uploads** to Cloudinary, with file type and size checks (JPG/PNG/WebP, under 5 MB).
- Images are **resized on the fly** by Cloudinary (`c_fill,w_640,h_400,q_auto,f_auto`), so a card loads a small, compressed version instead of the 4 MB original.
- The server only accepts photo URLs from **our own** Cloudinary account.
- 7 new tests (61 total), including a check against the worked example in Cloudinary's documentation.

## How an upload works

```
Browser                         FlatFit API                       Cloudinary
   │  POST /api/uploads/signature  │                                   │
   │  { kind: 'listing' } ───────► │ sign(folder + timestamp, SECRET)  │
   │ ◄──── { signature, apiKey,    │   (the secret never leaves)       │
   │        timestamp, folder }    │                                   │
   │                                                                   │
   │  POST file + signature ─────────────────────────────────────────► │ checks signature
   │ ◄────────────────────────────────────────── { secure_url } ────── │ stores + serves image
   │                                                                   │
   │  POST /api/listings { ..., photos: [secure_url] } ──► saved in Postgres (TEXT[])
```

## Setup

Add your keys to `server/.env` (never commit this file):

```
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
```

Without them the app still works; uploads just return `503 UPLOADS_DISABLED`.

## What you should be able to explain

1. **Why not store images in Postgres?** Databases are built for small structured rows. Images are large binary files that need cheap storage, resizing, compression and fast delivery worldwide (a CDN). We store only the URL.
2. **Why upload straight from the browser instead of through our server?** It's faster (one hop), and our API doesn't spend bandwidth, memory or disk on files. That matters on a small free server.
3. **What does the signature protect?** Only uploads our server approved, for a specific folder and time, are accepted. The API secret stays on the server. Without signing, anyone could use our account to host files.
4. **How is a signature made?** Sort the parameters, join them as `a=1&b=2`, append the secret, SHA-1 hash it. Cloudinary repeats the calculation and compares. Signatures expire after an hour.
5. **Why validate photo URLs on the server?** Someone could call the API directly and save any URL, like a tracking pixel or an offensive image, as their photo. We only accept `https://res.cloudinary.com/<our cloud>/image/upload/...`.
6. **What is on-the-fly image transformation?** Cloudinary builds a resized, compressed copy from options in the URL and caches it on its CDN. `f_auto` picks the best format for the browser (e.g. WebP), and `q_auto` picks a quality level.
7. **Why `Promise.allSettled` for multiple uploads?** It runs uploads in parallel and keeps the ones that succeeded even if one fails. `Promise.all` would throw away everything on the first error.
8. **What would you improve?** Delete photos from Cloudinary when a listing is deleted (a background clean-up job), add upload progress bars, and moderate images automatically.
