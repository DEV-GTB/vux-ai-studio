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

## Part 0 — Current status (checked on 5 Dec 2026)

| Item | Status | Meaning |
|---|---|---|
| Supabase project `yzesegutwydukjcraeud` | ✅ Reachable | Auth API answers (`/auth/v1/settings`) |
| Database tables | ✅ **Created** | All 8 tables return HTTP 200. `profiles` is still empty until someone signs up |
| Google login | ✅ Enabled in Supabase | Client ID and secret configured |
| GitHub login | ⚠️ Enabled, secret not confirmed | Paste the real GitHub OAuth secret in Supabase |
| Vercel frontend | ✅ **Live** | `https://vux-ai-studio-two.vercel.app` loads |
| Backend API | ✅ **Live** | `https://vux-ai-studio-dr5j.onrender.com/api/health` answers |
| AI provider keys on Render | ❌ **Not set** | Health shows every provider `false` until the keys below are pasted |
| Email confirmation | ⚠️ ON | New email users must click a link before signing in |

The infrastructure exists. The remaining work is configuration, not code:
paste the AI keys into Render, redeploy, then test a signup so the database
records the first user.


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
   https://vux-ai-studio-two.vercel.app
   ```
   (replace it later with your real Vercel URL from Part 3)
3. **Redirect URLs** — add each line separately, including the `/**`:
   ```
   http://localhost:5173/**
   https://vux-ai-studio-two.vercel.app/**
   https://vux-ai-studio-two.vercel.app/auth/callback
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
   https://vux-ai-studio-two.vercel.app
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
   - **Homepage URL:** `https://vux-ai-studio-two.vercel.app`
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
   - **Name:** `vux-ai-studio` (the live service is `vux-ai-studio-dr5j`)
   - **Region:** closest to you
   - **Branch:** `main`
   - **Root Directory:** leave **empty**
   - **Runtime:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
   - **Instance Type:** Free
5. Click **Create Web Service**.

> The backend serves only the API. The React frontend is built and hosted by
> Vercel, so Render does **not** need `npm run build`.

### 3.2 Add environment variables

In Render → your service → **Environment → Add Environment Variable**.
The four AI providers below are enough to make Chat, Studio, Image, and 3D
work. Keys you do not have can be omitted.

| Key | Value |
|---|---|
| `NODE_ENV` | `production` |
| `NODE_VERSION` | `22` |
| `ALLOWED_ORIGIN` | `https://vux-ai-studio-two.vercel.app` |
| `GEMINI_API_KEY` | your Google Gemini key |
| `GROQ_API_KEY` | your Groq key |
| `CLOUDFLARE_ACCOUNT_ID_1` | first Cloudflare account id |
| `CLOUDFLARE_API_KEY_1` | first Cloudflare API token |
| `CLOUDFLARE_ACCOUNT_ID_2` | second Cloudflare account id |
| `CLOUDFLARE_API_KEY_2` | second Cloudflare API token |
| `HF_TOKEN` | your Hugging Face token |
| `SIMPLE_3D_FALLBACK` | `1` |
| `RATE_LIMIT_WINDOW_MS` | `900000` |
| `RATE_LIMIT_MAX` | `40` |

Optional, only if you have them:

| Key | Purpose |
|---|---|
| `POLLINATIONS_API_KEY` | keyless Pollinations now returns 401, so a key is required for that fallback |
| `TRIPO_API_KEY` | real AI 3D; the current key has no credits |
| `FAL_API_KEY` | paid image fallback |
| `CARTESIA_API_KEY` | text-to-speech |
| `APP_ACCESS_CODE` | adds an access-code gate to the API |

> Cloudflare account 1 is used first and account 2 second. Each account has its
> own daily free neuron allowance, which is why two accounts are listed.
> The legacy names `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` still work
> as a fallback for account 1.

Click **Save Changes**. Render redeploys automatically.

**✅ Check:** open:

```
https://vux-ai-studio-dr5j.onrender.com/api/health
```

`providers` must show `"gemini":true`, `"groq":true`, and `"cloudflare":true`.
`huggingface` is `true` when `HF_TOKEN` is set, but its free inference quota is
currently exhausted, so it is a last resort.

### 3.3 Wait for the first deploy

Render installs packages and starts `server.js`. The first build can take a
few minutes.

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

The live project is `https://vux-ai-studio-two.vercel.app`. If you ever need
to recreate it:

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
| `VITE_API_BASE_URL` | optional: `https://vux-ai-studio-dr5j.onrender.com` |

   `VITE_API_BASE_URL` must have **no trailing slash**. If it is omitted, the
   frontend calls `/api/*` on its own domain and `vercel.json` proxies those
   requests to the Render service. That proxy is what keeps the deployment
   working without a build-time variable.
5. Click **Deploy**.
6. Copy the production URL Vercel gives you.

### 4.1 After the first deploy

1. Go back to **Supabase → Authentication → URL Configuration** and set the
   **Site URL** to `https://vux-ai-studio-two.vercel.app`. Add the same URL with
   `/**` to **Redirect URLs**, plus `http://localhost:5173/**` for local work.
2. In **Render → Environment**, set `ALLOWED_ORIGIN` to the same Vercel URL.
3. Render redeploys automatically after saving env vars.

> Why `forge-ai-studio-react/vercel.json` exists: it rewrites every unknown
> path to `index.html` (so `/auth` works on a refresh) and forwards `/api/*`
> to the Render service. Without the API rewrite, the static site would answer
> `/api/health` with HTML instead of JSON.

**✅ Check (frontend):**

- `https://YOUR-SITE.vercel.app/` → landing page, full desktop width.
- `https://YOUR-SITE.vercel.app/auth` → login page (direct load, no 404).
- `https://YOUR-SITE.vercel.app/api/health` → JSON from Render. The same
  response is available at the Render URL directly.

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
