# VUX AI Studio — Complete Deployment Guide (beginner friendly)

This guide takes you from zero to a working site:

```
GitHub  ──►  Vercel (frontend, static)
   │
   └──────►  Render (backend API, Node/Express)
                     │
                     └──►  Supabase (auth + database)
```

> **Important:** Vercel can only host the static React build. The `/api/*`
> features (chat, images, 3D, music, search, news…) live in `server.js` and
> must be deployed to a Node host such as **Render**. If you skip the backend,
> the UI loads but every AI action fails.

---

## Part 0 — What is broken right now (checked on 3 Dec 2026)

| Item | Status | Meaning |
|---|---|---|
| Supabase project `yzesegutwydukjcraeud` | ✅ Reachable | Auth API answers (`/auth/v1/settings`) |
| Database tables | ❌ **Missing** | Every table returns `PGRST205: Could not find the table` |
| Google login | ✅ Enabled in Supabase | Client ID is configured |
| GitHub login | ⚠️ Enabled but placeholder credentials | Needs a real GitHub OAuth App |
| Vercel project `vux-ai-studio` | ❌ **Does not exist** | `vux-ai-studio.vercel.app` returns `DEPLOYMENT_NOT_FOUND` |
| Backend API deployment | ❌ **Not deployed** | The frontend calls `/api/*` and nothing answers |
| Email confirmation | ⚠️ ON | New email users must click a link before signing in |

So the answer to “is the server/DB setup correct?” is **no — not yet**.
The code is mostly ready; three things were never completed:

1. The SQL schema was never executed in Supabase.
2. The Vercel project was deleted (or lives in a team this account cannot see).
3. The Node backend was never deployed.

Follow Parts 1–4 below in order. Each part ends with a **✅ Check** so you know
it worked before moving on.

---

## Part 1 — Supabase (database + login)

### 1.1 Get your keys

1. Open <https://supabase.com/dashboard> and select project **vux-ai-studio**
   (ref `yzesegutwydukjcraeud`).
2. Go to **Project Settings → API**.
3. Copy these two values and keep them in Notepad:
   - **Project URL** → `https://yzesegutwydukjcraeud.supabase.co`
   - **Publishable key** (starts with `sb_publishable_…`) — safe for the browser.
4. **Never** copy the `service_role` / secret key into the frontend or GitHub.

### 1.2 Create the database tables

The repo contains the ready-made file **`supabase/schema.sql`**.

1. In Supabase, open **SQL Editor → New query**.
2. Open `supabase/schema.sql` from this repo, copy **all** of it.
3. Paste into the editor and click **Run** (or press `Ctrl+Enter`).
4. It is safe to run twice — it will not delete existing data.

This creates 8 tables, indexes, row-level security, an `updated_at` trigger,
and a trigger that automatically creates a `profiles` row for every new user.

**✅ Check:** run this in the SQL Editor:

```sql
select table_name
from information_schema.tables
where table_schema = 'public'
order by table_name;
```

You must see exactly these 8 rows:

```
conversations
embeddings
files
generations
messages
profiles
projects
usage
```

If you see fewer, the script did not finish — scroll up in the SQL Editor and
read the red error message, fix it, and run the file again.

### 1.3 Tell Supabase where to send users after login

1. Go to **Authentication → URL Configuration**.
2. **Site URL**:
   ```
   https://vux-ai-studio.vercel.app
   ```
   (replace it later with your real Vercel URL from Part 3)
3. **Redirect URLs** — add each line separately, including the `/**`:
   ```
   http://localhost:5173/**
   https://vux-ai-studio.vercel.app/**
   https://vux-ai-studio.vercel.app/auth/callback
   ```
4. Click **Save**.

> The frontend now builds its redirect from `window.location.origin`, so it
> works on localhost, preview URLs, and production without code changes.
> Supabase will still refuse any origin that is not in this list.

### 1.4 Email sign-up

1. Go to **Authentication → Providers → Email**.
2. For quick testing, turn **Confirm email** OFF.
   For production, turn it ON and configure **Authentication → Emails**
   (Supabase's built-in mailer allows only a few messages per hour).
3. Keep **Enable sign-ups** ON.

**✅ Check:** go to **Authentication → Users**. Sign-ups will appear here
after you test the login page.

### 1.5 Google login

You already have a Google Client ID. If you ever need to recreate it:

1. Open <https://console.cloud.google.com/apis/credentials>.
2. **Create credentials → OAuth client ID → Web application**.
3. **Authorized JavaScript origins**:
   ```
   https://yzesegutwydukjcraeud.supabase.co
   http://localhost:5173
   https://vux-ai-studio.vercel.app
   ```
4. **Authorized redirect URI** (exactly this, it is Supabase, not your site):
   ```
   https://yzesegutwydukjcraeud.supabase.co/auth/v1/callback
   ```
5. Copy the **Client ID** and **Client secret**.
6. In Supabase: **Authentication → Providers → Google** → paste both → **Save**.

### 1.6 GitHub login (currently using fake credentials)

1. Open <https://github.com/settings/developers> → **OAuth Apps → New OAuth App**.
2. Fill in:
   - **Application name:** `VUX AI Studio`
   - **Homepage URL:** `https://vux-ai-studio.vercel.app`
   - **Authorization callback URL:**
     ```
     https://yzesegutwydukjcraeud.supabase.co/auth/v1/callback
     ```
3. Click **Register application**.
4. Click **Generate a new client secret**. Copy the Client ID and the secret
   immediately (GitHub shows the secret only once).
5. In Supabase: **Authentication → Providers → GitHub** → paste both → **Save**.

**✅ Check:** both Google and GitHub show **Enabled** in Supabase Providers.

---

## Part 2 — Put the code on GitHub

You already have `https://github.com/DEV-GTB/vux-ai-studio`.
If you ever start from scratch:

1. Open <https://github.com/new>.
2. **Repository name:** `vux-ai-studio`
3. Choose **Public** (free) → **Create repository**.
4. In PowerShell, inside the project folder:

```powershell
cd "C:\Users\Lenovo\OneDrive\Documents\forge-ai-studio- Copy"
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/DEV-GTB/vux-ai-studio.git
git push -u origin main
```

**Never commit `.env`.** The repo's `.gitignore` already blocks it.
Use `.env.example` as the template instead.

**✅ Check:** open the repo in a browser. You should see the folders
`forge-ai-studio-react`, `routes`, `lib`, `supabase`, and `server.js`.
You must **not** see `.env`, `node_modules`, `dist`, or `.vercel`.

---

## Part 3 — Deploy the backend to Render (required for AI features)

### 3.1 Create the service

1. Open <https://render.com> and sign in with GitHub.
2. Click **New → Web Service**.
3. Connect the `DEV-GTB/vux-ai-studio` repository.
4. Use these settings:
   - **Name:** `vux-ai-studio-api` (or anything you like)
   - **Region:** closest to you
   - **Branch:** `main`
   - **Root Directory:** leave **empty**
   - **Runtime:** `Node`
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`
   - **Instance Type:** Free
5. Click **Create Web Service**.

> `render.yaml` already contains most of this. You can instead use
> **New → Blueprint** and pick the repo, but creating the Web Service manually
> is easier to understand the first time.

### 3.2 Add environment variables

In Render → your service → **Environment → Add Environment Variable**.
Add the ones you actually use (empty keys are fine to omit):

| Key | Value |
|---|---|
| `NODE_ENV` | `production` |
| `ALLOWED_ORIGIN` | `https://vux-ai-studio.vercel.app` (your real Vercel URL) |
| `CLOUDFLARE_ACCOUNT_ID` | your Cloudflare account id |
| `CLOUDFLARE_API_TOKEN` | your Cloudflare token |
| `HF_TOKEN` | your Hugging Face token |
| `GEMINI_API_KEY` | your Google Gemini key |
| `POLLINATIONS_API_KEY` | your Pollinations key (`sk_…`) |
| `TRIPO_API_KEY` | optional (3D) |

> Stage 1 of this project says Cloudflare is the default text provider and
> Hugging Face `Qwen/Qwen3-235B-A22B-Instruct-2507` is the default chat model.
> Keep the matching `CLOUDFLARE_CHAT_MODEL` / `HF_CHAT_MODEL` variables if the
> code reads them in your deployment.

### 3.3 Wait for the first deploy

Render installs packages, runs the frontend build, then starts `server.js`.
The first build can take 5–10 minutes.

**✅ Check:** open:

```
https://YOUR-SERVICE.onrender.com/api/health
```

You should get JSON starting with `{"status":"ok", ...}`.
If you get “Application failed to respond”, open **Logs** in Render and read the
first red error.

### 3.4 Two Render limitations you must know

1. **Free instances sleep** after ~15 minutes of inactivity. The first request
   afterwards can take 30–60 seconds. That is normal on the free plan.
2. **Hosted execution is intentionally disabled.** `server.js` blocks
   `/api/terminal`, `/api/project/run`, `/api/project/fix`, and
   `/api/workspace` when `NODE_ENV=production`. The Studio code/file editor
   features that need those routes will not work on the public site.
   Do **not** enable them publicly unless you fully understand the security
   risk (they run commands on the server). They still work locally on
   `http://localhost:5173`.

Also note: `data/` (feedback, memory, news cache) uses the local disk, which is
**ephemeral** on Render's free plan and is erased on every redeploy.

---

## Part 4 — Deploy the frontend to Vercel

The old Vercel project no longer exists. Create it again:

1. Open <https://vercel.com/new>.
2. Import the `DEV-GTB/vux-ai-studio` repository.
3. Configure the project:
   - **Project Name:** `vux-ai-studio` (if taken in your account, Vercel will
     pick a suffix — that is fine)
   - **Framework Preset:** `Vite`
   - **Root Directory:** click **Edit** and choose `forge-ai-studio-react`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **Install Command:** `npm install`
4. Open **Environment Variables** and add:

| Key | Value |
|---|---|
| `VITE_SUPABASE_URL` | `https://yzesegutwydukjcraeud.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | your `sb_publishable_…` key |
| `VITE_API_BASE_URL` | your Render URL, e.g. `https://vux-ai-studio-api.onrender.com` |

   `VITE_API_BASE_URL` must have **no trailing slash**.
5. Click **Deploy**.
6. Copy the production URL Vercel gives you.

### 4.1 After the first deploy

1. Go back to **Supabase → Authentication → URL Configuration** and replace
   `https://vux-ai-studio.vercel.app` with the URL Vercel just gave you.
   Add `http://localhost:5173/**` as well if you develop locally.
2. In **Render → Environment**, set `ALLOWED_ORIGIN` to the same Vercel URL.
3. Render redeploys automatically after saving env vars.

> Why `forge-ai-studio-react/vercel.json` exists: it rewrites every unknown
> path to `index.html`. Without it, opening `https://your-site.vercel.app/auth`
> directly (or refreshing the page) returns a 404.

**✅ Check (frontend):**

- `https://YOUR-SITE.vercel.app/` → landing page, full desktop width.
- `https://YOUR-SITE.vercel.app/auth` → login page (direct load, no 404).
- `https://YOUR-SITE.vercel.app/api/health` → should **not** be used; the API is
  on Render. Use the Render URL for that.

**✅ Check (end to end):**

1. Click **Get Started** → you land on `/auth`.
2. Create an email account (with confirmation off) → you land on `/home`.
3. Supabase → **Authentication → Users** shows the new user.
4. Supabase → **Table Editor → profiles** shows a matching row (created by the
   trigger).
5. Open Chat and send a message → the Render log shows the request and a reply
   arrives.

---

## Part 5 — Custom domain (optional)

1. Buy a domain (Namecheap, Cloudflare, etc.).
2. Vercel → your project → **Settings → Domains → Add**.
3. Copy the DNS records Vercel shows into your registrar.
4. Add the new domain to **Supabase → URL Configuration** and to
   **Render → `ALLOWED_ORIGIN`**.
5. Update the Google/GitHub OAuth apps if the *homepage* changed
   (the callback stays `https://yzesegutwydukjcraeud.supabase.co/auth/v1/callback`).

---

## Part 6 — Local development

Two terminals.

**Terminal 1 — backend:**

```powershell
cd "C:\Users\Lenovo\OneDrive\Documents\forge-ai-studio- Copy"
copy .env.example .env
notepad .env
npm install
npm run dev
```

Backend: <http://localhost:3001>

**Terminal 2 — frontend:**

```powershell
cd "C:\Users\Lenovo\OneDrive\Documents\forge-ai-studio- Copy\forge-ai-studio-react"
copy ..\.env.example .env
notepad .env
npm install
npm run dev
```

Frontend: <http://localhost:5173>
Vite proxies `/api` to `http://127.0.0.1:3001` automatically.

---

## Part 7 — Quick troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| `PGRST205 Could not find the table` | Schema never ran | Run `supabase/schema.sql` (Part 1.2) |
| Login says “Auth failed” | Wrong URL/key, or email not confirmed | Check `.env`; confirm the email or turn confirmation off |
| `redirect_uri_mismatch` (Google) | Redirect URI is not the Supabase callback | Add `https://yzesegutwydukjcraeud.supabase.co/auth/v1/callback` |
| OAuth returns to a “deployment not found” page | Hardcoded old URL / missing allow-list entry | Redeploy, then add the new URL to Supabase redirects |
| Site loads but chat/images fail | Backend missing or `VITE_API_BASE_URL` wrong | Deploy Render, set the URL, redeploy Vercel |
| `DEPLOYMENT_NOT_FOUND` | Vercel project deleted | Recreate it (Part 4) |
| `/auth` works, refresh gives 404 | Missing SPA rewrite | Keep `forge-ai-studio-react/vercel.json` |
| Render sleeps / slow first load | Free plan | Wait, or upgrade |
| Studio “hosted execution disabled” | Safety block in `server.js` | Expected on public hosting; use local dev |

---

## Part 8 — Security checklist

- [ ] `.env` is not on GitHub (`git status` must not list it).
- [ ] Only the **publishable** Supabase key is in Vercel.
- [ ] The **service_role** key is nowhere in the frontend.
- [ ] Row Level Security is ON for all 8 tables.
- [ ] AI provider keys exist only in Render's environment variables.
- [ ] Google/GitHub secrets are stored only in Supabase.
- [ ] `ALLOWED_ORIGIN` lists only your real site.
- [ ] Hosted terminal/workspace routes stay disabled in production.

---

### Files that matter

| File | Purpose |
|---|---|
| `supabase/schema.sql` | The SQL you paste into Supabase (idempotent) |
| `forge-ai-studio-react/vercel.json` | SPA deep-link rewrites for Vercel |
| `render.yaml` | Render blueprint for the Node backend |
| `server.js` | Express API + serves `forge-ai-studio-react/dist` |
| `forge-ai-studio-react/src/lib/api.js` | Chooses `VITE_API_BASE_URL` in production |
| `forge-ai-studio-react/src/components/AuthPage.jsx` | Email + Google + GitHub login |
| `.env.example` | Template for every environment variable |

> `vux-backend/` is an unfinished Python/FastAPI scaffold. The React app does
> **not** call it. You can ignore it (or delete it later) — do not deploy it
> expecting it to power the site.
