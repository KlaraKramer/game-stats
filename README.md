# Game Stats Tracker

Track daily scores for **GeoPaint**, **ChronoPhoto**, **Wordle**, and **Extraplot**.

- **Frontend:** Vite + React (deployed on Vercel)
- **Backend:** Express + Mongoose (deployed on Render)
- **Database:** MongoDB (MongoDB Atlas free tier)

## Project structure

```
GameStats/
├── client/   # Vite + React app (deployed to Vercel)
├── server/   # Express API (deployed to Render)
└── README.md
```

## Features

- Signup/login with JWT auth — each user gets their own stats
- Landing page with a tile grid for all four games
- Per-game stats page: line chart (x-axis = date, y-axis = score)
  - GeoPaint / ChronoPhoto / Extraplot → "points"
  - Wordle → "rows to spare"
- "Play" section with a configurable game link
- "Enter today's score" field (re-entering today's score updates it)

## Local development

1. Start MongoDB locally (or skip straight to the Atlas setup below and use that URI).

2. **Server** (`server/`):

   ```bash
   cd server
   cp .env.example .env        # edit MONGODB_URI / JWT_SECRET / VAPID settings
   npm install
   npx web-push generate-vapid-keys
   npm run dev
   ```

   Copy the generated VAPID public and private keys into `.env`; keep the private key secret. Set `VAPID_SUBJECT` to a contact URI such as `mailto:you@example.com`.

   Runs on http://localhost:5000.

3. **Client** (`client/`):

   ```bash
   cd client
   cp .env.example .env        # VITE_API_URL=http://localhost:5000
   npm install
   npm run dev
   ```

   Runs on http://localhost:5173.

## Deployment walkthrough

### 1. Push to GitHub

```bash
git init
git add .
git commit -m "Game stats tracker"
```

Create a repo on GitHub (e.g. `gamestats`) and push it. You need the code on GitHub because both Render and Vercel deploy from a connected repo.

### 2. MongoDB Atlas (database)

1. Go to https://www.mongodb.com/cloud/atlas → sign up → create a free **M0** cluster.
2. Under **Database Access**, add a database user (username + password — save these).
3. Under **Network Access**, add `0.0.0.0/0` (allow from anywhere — required for Render, whose outbound IPs are dynamic).
4. **Connect → Drivers → Node.js** and copy the connection string. It looks like:
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority`
5. Replace `USER`/`PASSWORD` with your database user's credentials and add the DB name:
   `...mongodb.net/gamestats?retryWrites=true&w=majority`

### 3. Render (backend)

1. Go to https://render.com → sign up (free tier is fine).
2. **New → Web Service** → connect your GitHub repo.
3. Settings:
   - **Name:** `gamestats-api` (anything)
   - **Region:** closest to you
   - **Root Directory:** `server`
   - **Runtime:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** Free
4. Generate VAPID keys locally from the `server/` directory with `npx web-push generate-vapid-keys`. Keep the private key secret.
5. **Environment variables** (add these in the Render dashboard):
   - `MONGODB_URI` = the Atlas connection string from step 2
   - `JWT_SECRET` = any long random string (e.g. from `openssl rand -hex 32`)
   - `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` = the generated VAPID keys
   - `VAPID_SUBJECT` = a contact URI such as `mailto:you@example.com`
6. Deploy. Render gives you a URL like `https://gamestats-api.onrender.com`.
   Verify with `https://<your-api>.onrender.com/api/health` → should return `{"ok":true}`.

> Note: free-tier Render services spin down after ~15 min of inactivity and take ~30–60 s to wake up on the next request. Normal for hobby apps.

### 4. Vercel (frontend)

1. Go to https://vercel.com → sign up.
2. **Add New → Project** → import your GitHub repo.
3. Settings:
   - **Framework Preset:** Vite
   - **Root Directory:** `client`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist` (auto-detected)
4. **Environment variable:**
   - `VITE_API_URL` = `https://<your-api>.onrender.com` (your Render URL, no trailing slash)
5. Deploy. You get `https://your-project.vercel.app`.

`client/vercel.json` (already included) rewrites all routes to `index.html` so React Router deep links like `/game/wordle` work on refresh.

### 5. Adding game links

Edit `client/src/games.js` and set the `link` field for each game (e.g. `link: "https://www.nytimes.com/games/wordle/"`). The "Play" button on each stats page picks it up automatically. Commit + push — both platforms auto-redeploy.

## API reference

| Method | Endpoint            | Auth | Description                          |
|--------|---------------------|------|--------------------------------------|
| POST   | `/api/auth/signup`  | –    | `{ username, password }` → JWT      |
| POST   | `/api/auth/login`   | –    | `{ username, password }` → JWT      |
| GET    | `/api/auth/me`     | Bearer | Current user                       |
| GET    | `/api/scores/:game` | Bearer | All scores for that game (asc by date) |
| POST   | `/api/scores`       | Bearer | `{ game, score }` — upserts today's score |
| GET    | `/api/health`       | –    | Health check                         |

Valid game ids: `geopaint`, `chronophoto`, `wordle`, `extraplot`.
