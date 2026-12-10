# VUX AI Studio — 1-Week Preview Setup

This is the temporary setup for the 50-chat demo. It is written for someone who
has never opened the Render or Vercel dashboards before. Follow it top to
bottom.

**What is different during the preview**

- Sign-in is **username only**. No email, password, Google, or GitHub.
  The session is stored in the browser on that device.
- Chat asks **Gemini first** and automatically falls back to Cloudflare.
- Images are generated **only on Cloudflare**, with no watermark.
- Studio, 3D, search, and the other tabs keep working. Supabase is not used
  for auth or storage during this week.
- Supabase auth returns at the end of the week. Nothing needs to be deleted
  now; the old code path is still in the repository.

---

## 1. Get the environment file

A ready-to-paste list lives on the machine that prepared the project:

```
C:\Users\Lenovo\AppData\Local\Temp\vux-render-env.txt
```

It contains every key and value Render needs. Treat it like a password file.
Do not email it, screenshot it, or commit it to Git.

The important values are:

| Setting | Value |
|---|---|
| Gemini model | `gemini-3.5-flash-lite` |
| Gemini fallback | `gemini-flash-lite-latest` |
| Gemini image model | `gemini-2.5-flash-image` |
| Cloudflare chat model | `@cf/meta/llama-3.3-70b-instruct-fp8-fast` |
| Cloudflare image model | `@cf/black-forest-labs/flux-1-schnell` |
| Cloudflare accounts | two account / token pairs, `_1` and `_2` |
| App rate limit | 120 requests per 15 minutes per IP |

Gemini's full `gemini-3.5-flash` model occasionally waits minutes for a slot.
The `-lite` models answer in 1–4 seconds, which is why they are the preview
default. If Gemini is ever slow, the chat route gives it 9 seconds and then
Cloudflare answers.

---

## 2. Render (the API)

1. Open <https://dashboard.render.com> and sign in.
2. Open the service `vux-ai-studio-dr5j`.
3. Choose **Environment** in the left menu.
4. Click **Add Environment Variable** once per line in the file from step 1.
   Paste the key on the left and the value on the right.
   Do not add quotes around the value.
5. Click **Save Changes**. Render redeploys automatically.
6. Wait for the deploy to finish, then open:

   ```
   https://vux-ai-studio-dr5j.onrender.com/api/health
   ```

   You should see:

   ```json
   {
     "status": "ok",
     "providers": {
       "gemini": true,
       "huggingface": true,
       "groq": true,
       "cloudflare": true
     },
     "anyProvider": true
   }
   ```

   If a provider is `false`, the matching key was not saved or has a typo.

**Render settings that must stay the same**

| Setting | Value |
|---|---|
| Runtime | Node 22 |
| Build command | `npm install` |
| Start command | `npm start` |
| Health check | `/api/health` |
| Instance | Free |

The free instance sleeps after a quiet period. The first request after a sleep
can take 30–60 seconds. Open the health URL once before showing the demo.

---

## 3. Vercel (the website)

The Vercel project already points at the GitHub repository and redeploys when
`main` changes. After this change is pushed, check:

1. Open <https://vercel.com/dashboard>.
2. Open the VUX project.
3. Open the **Deployments** tab.
4. The newest deployment should be **Ready**.
5. If it is not there, click **Redeploy** on the newest commit.

No Vercel environment variables are needed. `/api/*` is rewritten to Render by
`forge-ai-studio-react/vercel.json`, so the browser uses the same address for
the page and the API.

**Vercel settings that must stay the same**

| Setting | Value |
|---|---|
| Root Directory | `forge-ai-studio-react` |
| Framework | Vite |
| Build command | `npm run build` |
| Output Directory | `dist` |

---

## 4. Test the preview in this order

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

If chat shows a spinner for more than 20 seconds, the API is probably waking
up. Reload the health URL from step 2 and try once more.

---

## 5. What to tell people during the demo

- "Pick any username — no sign-up needed this week."
- "Chat, images, code, and 3D are all live."
- "Your chats stay in this browser only."
- Do not name the underlying AI provider or model in the demo. The product is
  VUX AI.

---

## 6. After one week: return to Supabase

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
browser.
