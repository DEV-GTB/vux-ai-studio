# VUX AI Studio — 1-Week Preview Setup

This is the temporary setup for the demo week. It is written for someone who
has never opened the Vercel dashboard before. Follow it top to bottom.

**What is different during the preview**

- Sign-in is **username only**. No email, password, Google, or GitHub.
  The session is stored in the browser on that device.
- Chat asks **Gemini first** and automatically falls back to Cloudflare.
- Images are generated **only on Cloudflare**, with no watermark.
- The API runs as **Vercel serverless functions** in the same deployment as the
  website. There is no Render service and no Supabase dependency for this week.
- Studio, 3D, search, and the other tabs keep working. Hosted workspace
  execution (server-side file storage) is replaced by browser-local files.
- Supabase auth returns at the end of the week. Nothing needs to be deleted
  now; the old code path is still in the repository.

---

## 1. How the API is wired

Everything lives inside `forge-ai-studio-react/`:

| Path | Purpose |
|---|---|
| `api/[...path].js` | One catch-all function: health, chat, image, 3D, vision, news, search, feedback |
| `api/_providers.js` | Gemini / Cloudflare / Groq calls, image and vision helpers |
| `api/_simple3d.js` | Procedural GLB generator for text-to-3D |
| `vercel.json` | Registers `api/**/*.js` (60 s max) and rewrites every other path to the SPA |

The browser calls `/api/*` on the same origin, so there is no CORS setup and no
API URL to configure on the front end.

**Model routing**

| Setting | Value |
|---|---|
| Gemini model | `gemini-3.5-flash-lite` |
| Gemini fallback | `gemini-flash-lite-latest` |
| Cloudflare chat model | `@cf/meta/llama-3.3-70b-instruct-fp8-fast` |
| Cloudflare image model | `@cf/black-forest-labs/flux-1-schnell` |
| Cloudflare accounts | two account / key pairs, `_1` and `_2` |
| App rate limit | 120 requests per 15 minutes per IP |

Gemini's full `gemini-3.5-flash` model occasionally waits minutes for a slot.
The `-lite` models answer in 1–4 seconds, which is why they are the preview
default. If Gemini is slow, the chat route falls back to Cloudflare.

---

## 2. Vercel project settings

The Vercel project already points at the GitHub repository and redeploys when
`main` changes. These settings must stay the same:

| Setting | Value |
|---|---|
| Root Directory | `forge-ai-studio-react` |
| Framework Preset | Vite |
| Build command | `npm run build` |
| Output Directory | `dist` |
| Install command | `npm install` |

Do **not** set the Root Directory to the repository root: the Vite app and the
`api/` folder both live in `forge-ai-studio-react`.

---

## 3. Environment variables (Vercel)

Open:

1. <https://vercel.com/dashboard> → the VUX project.
2. **Settings → Environment Variables**.
3. Add each row below with **Production**, **Preview**, and **Development**
   checked. Paste the value with no quotes.
4. Save, then **Deployments → Redeploy** the newest commit so the functions pick
   up the new values.

Names are **server-side only**. Do not add a `VITE_` prefix — a `VITE_` variable
is baked into the browser bundle and would expose the keys.

| Name | Value source |
|---|---|
| `GEMINI_API_KEY` | Gemini API key |
| `CLOUDFLARE_ACCOUNT_ID_1` | Cloudflare account 1 ID |
| `CLOUDFLARE_API_KEY_1` | Cloudflare account 1 token |
| `CLOUDFLARE_ACCOUNT_ID_2` | Cloudflare account 2 ID |
| `CLOUDFLARE_API_KEY_2` | Cloudflare account 2 token |
| `GROQ_API_KEY` | Groq API key |
| `HF_TOKEN` | Hugging Face token |
| `TAVILY_API_KEY` | Tavily API key |

The exact values are kept out of Git on purpose. They live in the local file:

```
C:\Users\Lenovo\AppData\Local\Temp\vux-render-env.txt
```

Copy each `NAME=value` pair from that file into the Vercel form. If the file is
not available, use the values supplied with the handover message.

Optional, only if you use the extra tools: `TRIPO_API_KEY`, `NEWSAPI_KEY`,
`NEWSDATA_API_KEY`, `PIXABAY_API_KEY`. Their values are in the same file.

Model overrides are built in and do not need to be set. If you want to pin
them anyway, the accepted names are `GEMINI_MODEL`, `GEMINI_FALLBACK_MODEL`,
`CLOUDFLARE_CHAT_MODEL`, and `CLOUDFLARE_IMAGE_MODEL`.

Treat this file like a password list. Do not email it, screenshot it, or commit
it to Git.

---

## 4. Check the deploy

1. Open <https://vercel.com/dashboard> → the project → **Deployments**.
2. The newest deployment should be **Ready**.
3. Open:

   ```
   https://vux-ai-studio.vercel.app/api/health
   ```

   You should see:

   ```json
   {
     "status": "ok",
     "providers": {
       "gemini": true,
       "cloudflare": true,
       "groq": true,
       "huggingface": true
     },
     "anyProvider": true
   }
   ```

   If a provider is `false`, the matching key was not saved or has a typo.
   If the response is an HTML page, the function was not deployed and the
   project needs a redeploy.

**Local development**

`npm run dev` serves only the Vite front end and returns 404 for `/api/*`.
To run the API locally, install the Vercel CLI once and start from
`forge-ai-studio-react`:

```
npm i -g vercel
vercel dev
```

---

## 5. Test the preview in this order

Open <https://vux-ai-studio.vercel.app/auth>.

1. Type a username and press **Enter studio**.
2. The Home screen should greet you by that name.
3. Open **Chat** and ask: `What is 2+2? Answer with just the number.`
   The answer should appear within a few seconds.
4. Ask a longer question, for example:
   `Explain in three short sentences why the sky looks blue.`
5. Open **Image** and generate:
   `a polished blue glass cube on a dark studio background`
   The picture must have no watermark.
6. Open **Studio** and ask for a small function.
7. Open **3D Object** and generate `a simple blue cube`.
8. Open **Settings** and press **Log out**. You should land on `/auth`.

If chat shows a spinner for more than 20 seconds, open the health URL from step
4 and try once more. The first request after a deploy can be slower while the
function cold-starts.

---

## 6. What to tell people during the demo

- "Pick any username — no sign-up needed this week."
- "Chat, images, code, and 3D are all live."
- "Your chats stay in this browser only."
- Do not name the underlying AI provider or model in the demo. The product is
  VUX AI.

---

## 7. After one week: return to Supabase

When the week is over, the temporary login is removed in one place:
`forge-ai-studio-react/src/components/AuthPage.jsx`.

1. Restore the Supabase version of `AuthPage.jsx` from Git history, or ask for
   the switch-back change.
2. In Supabase → Authentication → URL Configuration, confirm these redirects:

   ```
   https://vux-ai-studio.vercel.app/auth/callback
   https://vux-ai-studio.vercel.app/**
   http://localhost:5173/**
   ```

3. Turn Google and GitHub providers back on.
4. Put the GitHub OAuth client secret in Supabase, not in the browser.
5. Test email sign-up, Google, and GitHub, then check the `profiles` table in
   the Supabase Table Editor.

No data needs to be migrated: the preview stores only a username in the
browser. The Render service can be suspended at that point; the Vercel
functions can stay because the production API can keep using them.
