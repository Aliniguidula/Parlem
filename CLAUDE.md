# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Install all dependencies
npm run install:all

# Run dev (both servers in parallel)
npm run dev          # starts server on :3001 and client on :5173

# Individual servers
npm --prefix server run dev   # nodemon, auto-restart on changes
npm --prefix client run dev   # Vite HMR

# Production build
npm --prefix client run build
```

## Architecture

**Monorepo** with two packages: `server/` (Express + Socket.IO) and `client/` (Vite + React).

In development, Vite proxies `/api`, `/uploads`, and `/socket.io` to `http://localhost:3001`, so the client only needs to hit its own origin.

### Backend (`server/`)

- `index.js` — Express app + HTTP server + Socket.IO setup. Socket.IO handles real-time message delivery only; persistence goes through the REST API.
- `db.js` — `better-sqlite3` singleton with `initDB()` that creates all tables. DB file is `server/parlem.db` (gitignored).
- `middleware/auth.js` — JWT verify middleware; exports `auth` and `JWT_SECRET`.
- `routes/auth.js` — `/api/auth/register` and `/api/auth/login`. Returns `{ token, isNew }`.
- `routes/users.js` — `/api/users/me` (GET/PUT) and `/:id` (GET). Multer handles photo uploads to `server/uploads/` (served as static).
- `routes/matches.js` — `/api/matches` GET. Runs the complementary-language matching algorithm (haversine distance sort).
- `routes/conversations.js` — CRUD for conversations + messages. Conversations use `UNIQUE(user1_id, user2_id)` where ids are sorted ascending.
- `routes/reports.js` — Block and report endpoints; reporting auto-blocks.

### Frontend (`client/src/`)

- `context/AuthContext.jsx` — Global auth state. Sets `axios.defaults.headers` on login. `isNew: true` from the auth response redirects to `/onboarding`.
- `App.jsx` — Router. `PrivateRoute` redirects to `/onboarding` when `user.native_language` is null (incomplete profile).
- `pages/Onboarding.jsx` — 4-step flow: about / location / languages / goals. Calls `PUT /api/users/me` on finish.
- `pages/Chat.jsx` — Connects Socket.IO on mount; sends messages via REST and broadcasts via socket for real-time delivery to the other party.
- `components/MatchCard.jsx` — Read-only card used by Home feed.

### Matching Algorithm

Two users match when:
1. My spoken languages (including native) overlap with their learning languages, **AND**
2. Their spoken languages (including native) overlap with my learning languages.

Matched users are sorted by haversine distance. Users without `native_language` or `age` set are excluded from results.

### PWA

`client/public/manifest.json` + `client/public/sw.js` registered in `main.jsx`. The service worker caches the app shell and skips caching for `/api`, `/socket.io`, and `/uploads`.

## Database Schema (SQLite)

Key tables: `users`, `user_languages` (spoken/learning split by `is_learning` flag), `conversations` (always `user1_id < user2_id`), `messages`, `blocks`, `reports`.

## Color Palette

| Token      | Value     | Usage              |
|------------|-----------|--------------------|
| `primary`  | `#E8623A` | CTA, active states |
| `secondary`| `#F4A261` | Language badges    |
| `cream`    | `#FFF8F2` | Page background    |
| `dark`     | `#1A1A2E` | Body text          |
