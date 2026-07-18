# Parlem

**Parlem** ("to speak" in Catalan) is a location-aware language exchange app that connects people who want to practice languages with nearby native speakers — and vice versa. Unlike generic language apps, Parlem focuses on real-world, in-person meetups by surfacing cafés, libraries, and parks close to both users and letting them plan a meeting directly inside the chat.

---

## The Problem It Solves

Finding a local language exchange partner is surprisingly hard. Language learning platforms are either focused on solo practice (apps and courses) or on remote video calls with strangers across the world. Parlem fills the gap: it matches you with someone in your city who speaks what you're learning **and** is learning what you speak, then gives both of you the tools to meet up in person.

---

## Features

### Matching
- **Complementary language matching** — you only appear in someone's feed if you can teach each other something (bidirectional language overlap check)
- **Distance sorting** — matches are ranked by haversine distance so the closest people appear first
- **Filters** — filter the feed by gender and age range
- City privacy control — users can choose whether to show their city publicly

### Authentication
- Email / password registration and login with JWT (30-day tokens)
- **Google OAuth** sign-in via Passport.js
- **Password reset by email** — 6-digit verification code, 15-minute expiry, 3-attempt lockout, and per-IP rate limiting (3 requests / 15 min)

### Onboarding
- Guided 4-step flow: personal info → location → languages → goals & open-to
- Incomplete profiles are redirected to onboarding on every visit

### Connections
- Send, accept, decline, and cancel connection requests
- Deleting an accepted connection also removes the shared conversation

### Real-Time Chat
- Messages sent via REST API and broadcast in real time over **Socket.IO**
- **Meetup messages** — a special message type that embeds a chosen place (name, type, address, map pin) directly in the chat thread

### Explore & Meetup Planning
- **Explore map** — live OpenStreetMap view powered by Leaflet that shows nearby cafés, libraries, parks, and bookshops fetched from the Overpass API
- **MeetMap modal in chat** — radius-based place picker so users can propose a specific venue without leaving the conversation
- City autocomplete powered by the Photon/Komoot geocoding API

### Profiles
- Profile photo upload with drag-to-reposition focal point
- Bio, age, gender, languages spoken (with proficiency level), and languages being learned

### Safety
- Block and report users — reporting auto-blocks
- Blocked users are excluded from all match results bidirectionally

### Progressive Web App (PWA)
- Installable on Android and iOS home screens via Web App Manifest
- Service worker caches the app shell for offline loading (API and socket traffic bypassed)

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18, Vite, React Router v6, Tailwind CSS |
| **Maps** | Leaflet, React-Leaflet |
| **HTTP client** | Axios |
| **Real-time** | Socket.IO (client + server) |
| **Backend** | Node.js, Express.js |
| **Database** | SQLite via `better-sqlite3` |
| **Auth** | JWT (`jsonwebtoken`), bcrypt, Passport.js + `passport-google-oauth20` |
| **Email** | Nodemailer (Gmail SMTP) |
| **File uploads** | Multer |
| **Geocoding** | Photon / Komoot API (city autocomplete) |
| **Points of interest** | OpenStreetMap Overpass API |
| **PWA** | Service Worker, Web App Manifest |

---

## Screenshots

> _Screenshots coming soon._

| Home / Feed | Match Detail | Chat | Explore Map |
|---|---|---|---|
| _placeholder_ | _placeholder_ | _placeholder_ | _placeholder_ |

---

## Running Locally

### Prerequisites

- Node.js ≥ 18
- A Gmail account with an [App Password](https://support.google.com/accounts/answer/185833) enabled (for password-reset emails)
- A Google Cloud project with the OAuth 2.0 credentials for the Google Sign-In flow

### 1. Clone the repository

```bash
git clone https://github.com/Aliniguidula/Parlem.git
cd Parlem
```

### 2. Set up environment variables

Copy the example file and fill in your values:

```bash
cp server/.env.example server/.env
```

See [Environment Variables](#environment-variables) below for details on each key.

### 3. Install dependencies

```bash
npm run install:all
```

This installs packages for the root workspace, `server/`, and `client/` in one command.

### 4. Start the development servers

```bash
npm run dev
```

This uses `concurrently` to start both servers in parallel:

| Service | URL |
|---|---|
| Express API + Socket.IO | `http://localhost:3001` |
| Vite dev server (React) | `http://localhost:5173` |

The Vite dev server proxies all `/api`, `/uploads`, and `/socket.io` requests to `localhost:3001`, so the frontend only ever talks to its own origin.

### 5. Build for production

```bash
npm --prefix client run build
```

The compiled static files land in `client/dist/`. Serve them from Express or any static host.

---

## Environment Variables

All secrets live in `server/.env`. Copy `server/.env.example` and fill in each value:

```
server/.env.example
```

| Variable | Description |
|---|---|
| `EMAIL_USER` | Gmail address used to send password-reset emails |
| `EMAIL_PASS` | Gmail [App Password](https://support.google.com/accounts/answer/185833) (not your regular Gmail password) |
| `JWT_SECRET` | Long random string used to sign JWTs and session cookies |
| `GOOGLE_CLIENT_ID` | OAuth 2.0 client ID from Google Cloud Console |
| `GOOGLE_CLIENT_SECRET` | OAuth 2.0 client secret from Google Cloud Console |
| `FRONTEND_URL` | The URL of the frontend (e.g. `http://localhost:5173` in development) — used for OAuth redirect URIs |

> The `client/` folder has its own `client/.env.example` for any future Vite environment variables (must be prefixed with `VITE_`). No client-side env vars are required to run the app locally.

---

## Project Structure

```
parlem/
├── client/                 # Vite + React frontend
│   ├── public/             # Static assets, PWA manifest, service worker
│   └── src/
│       ├── components/     # BottomNav, MatchCard, MeetMap, PlaceCard, CityAutocomplete
│       ├── context/        # AuthContext (global auth state + axios defaults)
│       └── pages/          # One file per route
├── server/                 # Express backend
│   ├── middleware/         # JWT auth middleware
│   ├── routes/             # auth, users, matches, conversations, connections, reports, geo
│   ├── db.js               # better-sqlite3 singleton + schema init
│   ├── sockets.js          # Socket.IO connected-users map
│   └── index.js            # App entry point
└── package.json            # Root workspace scripts (dev, install:all)
```

---

## License

MIT
