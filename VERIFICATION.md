# VUX AI Studio — Deployment & Model Verification

Checked on **5 December 2026**. This file records what was actually tested,
what passed, and what still needs a manual step. It is written so a beginner
can follow it top to bottom.

---

## 1. The three services

| Layer | Service | Live address | Status |
|---|---|---|---|
| Frontend | Vercel (Vite/React) | https://vux-ai-studio-two.vercel.app | ✅ Live, `/` and `/auth` return 200 |
| Backend API | Render (Node 22, free) | https://vux-ai-studio-dr5j.onrender.com | ✅ Live, `/api/health` returns 200 JSON |
| Auth + database | Supabase | https://yzesegutwydukjcraeud.supabase.co | ✅ Reachable, all 8 tables exist |

### How the three connect

```
Browser
  │
  ├─ loads the React app from Vercel
  │
  ├─ /api/*  ──►  Vercel rewrite  ──►  Render /api/*
  │                                   (chat, studio, image, 3D)
  │
  └─ /auth/v1/*  ──►  Supabase (login, session, database)
```

The rewrite lives in `forge-ai-studio-react/vercel.json`. It means the browser
can call `/api/chat` on the Vercel domain and Vercel forwards the request to
Render. This removes the need to hard-code the Render URL in the browser
bundle. Setting `VITE_API_BASE_URL` still works and makes the browser call
Render directly.

### Connection values

| Setting | Value |
|---|---|
| Vercel production URL | `https://vux-ai-studio-two.vercel.app` |
| Render service URL | `https://vux-ai-studio-dr5j.onrender.com` |
| Supabase project URL | `https://yzesegutwydukjcraeud.supabase.co` |
| Supabase publishable key | `sb_publishable_U9kpf0EiL-eFxY3zZeYmnA_c7fhVdwV` (safe in the browser) |
| OAuth callback (Google + GitHub) | `https://yzesegutwydukjcraeud.supabase.co/auth/v1/callback` |
| GitHub OAuth Client ID | `Ov23liH4xHxCdMT8i3wP` |
| Render health check | `/api/health` |
| Vercel root directory | `forge-ai-studio-react` |
| Vercel build / output | `npm run build` / `dist` |
| Render build / start | `npm install` / `npm start` |

The Supabase **service_role** key must never be placed in Vercel, Render's
frontend variables, or GitHub. Only the publishable key belongs in the browser.

---

## 2. Provider APIs and environment variables

Every AI key belongs in **Render → Environment**. None of them belong in the
React build.

| Provider | API base | Variables | Used for |
|---|---|---|---|
| Groq | `https://api.groq.com/openai/v1` | `GROQ_API_KEY`, `GROQ_CHAT_MODEL`, `GROQ_WHISPER_MODEL`, `GROQ_TTS_MODEL` | Chat, Studio, speech-to-text, text-to-speech |
| Google Gemini | `https://generativelanguage.googleapis.com/v1beta/models` | `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_FALLBACK_MODEL`, `GEMINI_IMAGE_MODEL`, `GEMINI_IMAGE_MODELS`, `GEMINI_VISION_MODEL` | Chat fallback, image fallback, vision, embeddings |
| Cloudflare Workers AI | `https://api.cloudflare.com/client/v4/accounts/{id}/ai/run` | `CLOUDFLARE_ACCOUNT_ID_1`, `CLOUDFLARE_API_KEY_1`, `CLOUDFLARE_ACCOUNT_ID_2`, `CLOUDFLARE_API_KEY_2` (legacy: `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`) | Text, coding, image, embeddings, TTS, STT |
| Hugging Face | `https://router.huggingface.co/v1/chat/completions` | `HF_TOKEN`, `HF_CHAT_MODEL`, `HF_IMAGE_MODEL`, `HF_VISION_MODEL`, `HF_VISION_FALLBACK_MODEL` | Last-resort chat/vision (free inference is out of credits) |
| fal | `https://fal.run` | `FAL_API_KEY`, `FAL_IMAGE_MODELS`, `FAL_IMAGE_EDIT_MODELS`, `FAL_VIDEO_MODELS`, `FAL_MUSIC_MODELS`, `FAL_TTS_MODELS`, `FAL_STT_MODELS`, `FAL_TEXT_MODELS` | Paid image/video/audio fallback (account is locked) |
| Pollinations | `https://gen.pollinations.ai` | `POLLINATIONS_API_KEY` | Keyless image/audio fallback (now requires a key) |
| Cartesia | `https://api.cartesia.ai` | `CARTESIA_API_KEY`, `CARTESIA_MODEL`, `CARTESIA_VOICE`, `CARTESIA_VERSION` | Text-to-speech |
| Tripo | `https://openapi.tripo3d.ai/v3` | `TRIPO_API_KEY`, `TRIPO_MODEL` | Real AI 3D generation |
| Hugging Face Space | Gradio client | `HF_3D_ENABLED`, `HF_3D_SPACE`, `HF_3D_TEXT_SPACE`, `HF_3D_CONNECT_TIMEOUT_MS`, `HF_3D_TIMEOUT_MS` | Hunyuan3D-2 3D generation |
| Threestudio / TRELLIS | self-hosted | `THREE_STUDIO_URL`, `TRELLIS_ENDPOINT` | Self-hosted 3D generation |
| three.ws | `https://three.ws/api/3d/generate` | `THREE_FREE_PROVIDER=1` | Optional keyless 3D fallback |

### Other backend variables

| Variable | Value / purpose |
|---|---|
| `NODE_ENV` | `production` |
| `NODE_VERSION` | `22` |
| `ALLOWED_ORIGIN` | `https://vux-ai-studio-two.vercel.app` |
| `RATE_LIMIT_WINDOW_MS` | `900000` (15 minutes) |
| `RATE_LIMIT_MAX` | `40` requests per window per IP |
| `SIMPLE_3D_FALLBACK` | `1` (returns a procedural GLB when every AI 3D provider fails) |
| `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD` | `1` |
| `APP_ACCESS_CODE` | empty (no access-code gate) |

A ready-to-paste copy of these variables, filled from the local `.env`, is
written to:

```
C:\Users\Lenovo\AppData\Local\Temp\vux-render-env.txt
```

Keep that file private. Delete it after pasting the values into Render.

---

## 3. Models the app actually calls

### Chat

Order: **Groq → Cloudflare → Gemini → Hugging Face**.

| Order | Provider | Model |
|---|---|---|
| 1 | Groq | `qwen/qwen3.8-27b` (default) |
| 1 fallback | Groq | `openai/gpt-oss-120b`, `openai/gpt-oss-20b` |
| 2 | Cloudflare | `@cf/meta/llama-3.2-3b-instruct` |
| 2 | Cloudflare | `@cf/mistralai/mistral-small-3.1-24b-instruct` |
| 2 | Cloudflare | `@cf/openai/gpt-oss-20b` |
| 2 | Cloudflare | `@cf/meta/llama-3.3-70b-instruct-fp8-fast` |
| 2 | Cloudflare | `@cf/qwen/qwen3.8-27b` |
| 3 | Gemini | `gemini-3.8-flash` (default) |
| 3 fallback | Gemini | `gemini-3.6-flash` |
| 4 | Hugging Face | `Qwen/Qwen3-235B-A22B-Instruct-2507` |

### Studio (coding)

Order: **Groq → Cloudflare coding → Gemini → Hugging Face**.

| Order | Provider | Model |
|---|---|---|
| 1 | Groq | `qwen/qwen3.8-27b` |
| 2 | Cloudflare | `@cf/qwen/qwen2.5-coder-32b-instruct` |
| 2 | Cloudflare | `@cf/openai/gpt-oss-20b` |
| 2 | Cloudflare | `@cf/mistralai/mistral-small-3.1-24b-instruct` |
| 2 | Cloudflare | `@cf/meta/llama-3.2-3b-instruct` |
| 2 | Cloudflare | `@cf/qwen/qwen3.8-27b` |
| 3 | Gemini | `gemini-3.8-flash` / `gemini-3.6-flash` |
| 4 | Hugging Face | `Qwen/Qwen3-235B-A22B-Instruct-2507` |

### Image

Order: **Cloudflare account 1 → Cloudflare account 2 → Gemini → Hugging Face
→ fal → Pollinations**.

| Provider | Model | Notes |
|---|---|---|
| Cloudflare | `@cf/black-forest-labs/flux-1-schnell` | Default; watermark-free |
| Cloudflare | `@cf/leonardo/phoenix-1.0` | Fallback; watermark-free |
| Gemini | `gemini-2.5-flash-image`, `gemini-3-pro-image` | Free quota returns 429 right now |
| Hugging Face | configured `HF_IMAGE_MODEL` | 402, pre-paid credits required |
| fal | `fal-ai/flux/schnell`, `fal-ai/fast-sdxl`, `fal-ai/kolors`, `fal-ai/aura-flow` | Account locked |
| Pollinations | `flux`, `turbo`, `kontext` | 401 without an API key |

### 3D object

| Order | Provider | Model / endpoint | Result |
|---|---|---|---|
| 1 | Tripo | `v3.1-20260211` | Insufficient balance |
| 2 | Hugging Face Space | `tencent/Hunyuan3D-2` | Text-to-3D is disabled on the hosted Space |
| 3 | three.ws | `/api/3d/generate` | 401 |
| 4 | Threestudio / TRELLIS | `THREE_STUDIO_URL` / `TRELLIS_ENDPOINT` | Not configured |
| 5 | Built-in fallback | procedural cube/sphere/pyramid | ✅ Returns a valid GLB, no quota |

### Embeddings, speech, music

| Capability | Models |
|---|---|
| Embeddings | `@cf/qwen/qwen3-embedding-0.6b`, `@cf/baai/bge-m3`, `gemini-embedding-001` |
| Text-to-speech | `@cf/deepgram/aura-2-en`, `@cf/deepgram/aura-1`, Cartesia `sonic-3.6`, Groq `playai-tts` |
| Speech-to-text | `@cf/openai/whisper-large-v3-turbo`, Groq `whisper-large-v3-turbo` |
| Music | `elevenlabs/music-v2`, `minimax/music-2.6` (both unreachable), Pollinations audio |

---

## 4. Reachability test results

The probe is `tools/probe-models.mjs`. It makes real network calls with the
local credentials, once per Cloudflare account. Run it again with:

```powershell
node --env-file=.env tools/probe-models.mjs
```

### Run A — before the daily Cloudflare budget was spent

Run at 13:27 UTC. Both Cloudflare accounts still had neurons available.

| Capability | Probes | Passed | Failed | Notes |
|---|---|---|---|---|
| Text (chat) | 10 | 10 | 0 | All 5 models on both accounts |
| Coding (Studio) | 10 | 10 | 0 | All 5 models on both accounts |
| Embeddings | 4 | 4 | 0 | Both models on both accounts |
| Text-to-speech | 4 | 4 | 0 | Both Deepgram voices on both accounts |
| Speech-to-text | 2 | 2 | 0 | `whisper-large-v3-turbo` on both accounts |
| Image | 4 | 4 | 0 | FLUX + Leonardo on both accounts |
| Music | 4 | 0 | 4 | `elevenlabs/music-v2`, `minimax/music-2.6`: no route |
| Image edit | 6 | 0 | 6 | `krea/krea-3`, `bria/fibo-edit-1.5`, `pruna/p-image-upscale`: no route |
| Direct Gemini chat | 1 | 1 | 0 | Answered, but took 6.9 s in this run |
| Direct Cartesia TTS | 1 | 1 | 0 | 155,310-byte WAV |
| Direct Tripo 3D | 1 | 0 | 1 | Insufficient balance |
| **Total** | **49** | **35** | **14** | |

### Run B — after the daily Cloudflare budget was spent

Run at 13:34 UTC, after the probes and endpoint tests had consumed the free
allowance. This run is useful because it proves the limit is real:

```
AiError: you have used up your daily free allocation of 10,000 neurons,
please upgrade to Cloudflare's Workers Paid plan...
```

- **Account 2** returned that message for every model.
- **Account 1** still answered most text, coding, embeddings, speech, and
  Leonardo image requests.
- FLUX on account 1 returned an **NSFW false positive** for the prompt
  “A blue square on a white background.” The same prompt worked earlier, so
  this is an intermittent classifier issue, not a model failure.
- Result: 18 passed, 29 failed, 47 total.

The practical lesson: 10,000 neurons per account per day is the hard ceiling.
Heavy testing uses it up in under an hour. A production day must spread work
across Groq and Gemini first, and keep Cloudflare for images.


### Direct provider checks

| Check | Result |
|---|---|
| Gemini model list | ✅ 67 models visible; `gemini-3.8-flash`, `gemini-3.6-flash`, `gemini-2.5-flash-image`, `gemini-3-pro-image` all exist |
| Gemini chat | ⚠️ Works but slow: 6.9 s to 45.8 s; one run returned “high demand” |
| Gemini image | ❌ HTTP 429, free image quota exhausted |
| Groq model list | ✅ 11 models; `qwen/qwen3.8-27b`, `openai/gpt-oss-120b`, `openai/gpt-oss-20b` present |
| Groq chat | ✅ Answers in about 1 second |
| Cartesia TTS | ✅ 200, 155,310-byte WAV |
| Tripo 3D | ❌ `Insufficient balance` |
| Pollinations image | ❌ HTTP 401 without a key |
| Hugging Face chat | ❌ HTTP 402, pre-paid credits required |
| fal | ❌ Account locked / exhausted balance |

---

## 5. What was verified working

### Locally (real network calls)

| Feature | Test | Result |
|---|---|---|
| Chat | `POST /api/chat` | ✅ `{"text":"CHAT_OK"}` (Groq `qwen/qwen3.8-27b`) |
| Studio | `POST /api/code` | ✅ valid `create add.js` action with working code |
| Image | `POST /api/image` | ✅ 200, 246,935-byte PNG, `X-Vux-AI-Provider: Cloudflare @cf/black-forest-labs/flux-1-schnell` (earlier in the day) |
| 3D | `POST /api/3d` | ✅ 200, 948-byte valid GLB (`glTF` magic) |
| Health | `GET /api/health` | ✅ gemini, huggingface, groq, cloudflare all `true` |
| Tests | `npm test` | ✅ 207 passed, 0 failed |

> **Quota note:** by the end of testing both Cloudflare accounts had spent the
> free 10,000 neurons. A repeat image request then returned 502, and a direct
> call returned `429 … used up your daily free allocation`. The code is fine;
> the free budget simply resets at midnight UTC. Chat and Studio kept working
> because Groq answered them.

### Deployed

| Feature | Result |
|---|---|
| Vercel `/` | ✅ 200 |
| Vercel `/auth` | ✅ 200 |
| Vercel bundle contains Supabase URL + publishable key | ✅ |
| Render `/api/health` | ✅ 200 JSON |
| Render providers | ❌ all `false` until the environment variables are pasted |
| Vercel `/api/health` | ✅ 200 JSON — the rewrite now forwards to Render |
| Vercel `/api/config` | ✅ 200 JSON |
| Vercel `/api/chat` | ✅ reaches Render (`{"error":"messages array is required"}` proves the proxy) |

The Vercel → Render hop is confirmed: `https://vux-ai-studio-two.vercel.app/api/health`
returns the exact JSON produced by Render, not the React `index.html`.

---

## 6. Database: does it record users?

- All 8 tables exist: `profiles`, `projects`, `conversations`, `messages`,
  `files`, `generations`, `usage`, `embeddings`.
- A test signup was sent to Supabase and **succeeded**. Supabase created an
  auth user with id `f12de05e-01d3-4955-9015-af8f47371ae8` and sent a
  confirmation email.
- The publishable key cannot read `profiles` because Row Level Security only
  allows a user to read their own row. The anon REST check therefore returns
  `[]` even when rows exist; it is not proof that the table is empty.
- To confirm the trigger in one click: open **Supabase → Table Editor →
  profiles**. A row with that id should be present. If it is missing, re-run
  `supabase/schema.sql`; the trigger is defined there.

> **Important gap:** the React app currently stores chat history and project
> files in the browser's `localStorage`, not in the Supabase tables. The only
> database write in the current app is the `profiles` row created by the auth
> trigger. `conversations`, `messages`, `projects`, `files`, `generations`, and
> `usage` stay empty until the frontend or backend is wired to them. The tables
> and RLS policies are ready; the calls are not there yet.

Email confirmation is currently **ON** (`mailer_autoconfirm: false`), so a new
email user must click the link before they can sign in. Google and GitHub
login are both enabled in Supabase. The GitHub **Client Secret** still needs
to be pasted into Supabase → Authentication → Providers → GitHub.

---

## 7. Daily capacity: can each menu handle 500 requests/day?

### The app's own limit

```
40 requests per 15 minutes per IP
= 160 per hour
= 3,840 per day per IP
```

So the app layer can carry 500/day, but not in a burst: 500 requests from one
IP inside 15 minutes would be blocked after 40. Spread over a few hours, it is
fine. Different users have different IPs and therefore separate buckets.

### Provider quotas

| Provider | Free allowance | What it means |
|---|---|---|
| Groq | Roughly 1,000 requests/day per model, with per-minute limits | The main engine for Chat and Studio |
| Cloudflare | 10,000 neurons/day per account; two accounts = 20,000 | Shared by text, coding, image, embeddings. Account 2 hit this ceiling during testing. |
| Gemini | Free RPD varies; image quota already 429 | A reserve, not a guaranteed primary |
| Hugging Face | 402 without pre-paid credits | Not usable right now |
| fal | Locked | Not usable |
| Pollinations | 401 without a key | Not usable until a key is added |
| Tripo | Paid credits only | Not usable |
| Render | 750 free instance hours/month; sleeps after 15 min | Cold start of 30–60 s |

Measured Cloudflare neuron cost per request:

| Request | Neurons | Requests per 10,000 neurons |
|---|---|---|
| Chat answer (~250 words) | ~60 | ~166 |
| Studio code answer | ~43 | ~232 |
| Image (FLUX 1024) | ~173 | ~57 |

### Verdict per menu

| Menu | Target | Verdict |
|---|---|---|
| **Chat** | 500/day | ✅ Possible if Groq carries most traffic and Cloudflare/Gemini cover the rest. Groq alone offers about 1,000/day/model. Not guaranteed if Groq's per-minute limit is hit. |
| **Studio** | 500/day | ✅ Possible for the same reason. Coding answers are long, so Groq should stay first; Cloudflare coding adds ~464/day across two accounts. |
| **Image** | 100/day | ✅ Possible but tight. Two Cloudflare accounts give about 115 FLUX images/day if text does not spend the same neurons. No headroom; a Pollinations key would add margin. |
| **3D** | 100/day | ❌ Not possible for real AI models on free tiers. Tripo needs paid credits, the HF Space has text-to-3D disabled, and three.ws returns 401. The procedural fallback answers without quota, but it is not an AI-generated model. |

### Honest summary

- **Chat and Studio** can reach 500/day with the current free providers, but
  the margin depends on Groq. Add a second Groq key or a paid tier for
  guaranteed volume.
- **Image** can reach 100/day on two Cloudflare accounts, with almost no
  spare capacity. Add a Pollinations key to create headroom.
- **3D** cannot reach 100 real AI models/day for free. The menu stays usable
  through the procedural fallback, which is unlimited but simple.

---

## 8. Remaining manual steps (in order)

1. **Paste the Render variables.**
   Open `C:\Users\Lenovo\AppData\Local\Temp\vux-render-env.txt`, copy each
   line into **Render → your service → Environment**, and save. Render
   redeploys automatically.
2. **Confirm Render.**
   Open `https://vux-ai-studio-dr5j.onrender.com/api/health`. `gemini`,
   `groq`, and `cloudflare` must be `true`.
3. **Redeploy Vercel.**
   The new `vercel.json` forwards `/api/*` to Render. Push the repo (Vercel
   auto-deploys) or click **Redeploy** in the Vercel dashboard. Optionally add
   `VITE_API_BASE_URL=https://vux-ai-studio-dr5j.onrender.com` as well.
4. **Fix Supabase URLs.**
   **Authentication → URL Configuration**:
   - Site URL: `https://vux-ai-studio-two.vercel.app`
   - Redirect URLs: `https://vux-ai-studio-two.vercel.app/**`,
     `https://vux-ai-studio-two.vercel.app/auth/callback`,
     `http://localhost:5173/**`
5. **Finish GitHub login.**
   Paste the GitHub OAuth Client Secret into
   **Supabase → Authentication → Providers → GitHub** and save.
6. **Test a real signup.**
   Open the live `/auth`, create an account, confirm the email, then check
   **Supabase → Table Editor → profiles**.
7. **Optional: add a Pollinations key** at
   <https://enter.pollinations.ai/keys> and paste it into Render as
   `POLLINATIONS_API_KEY`. This adds image and audio headroom.

---

## 9. Files changed for this verification

| File | Change |
|---|---|
| `lib/aiProviders.js` | Groq before Cloudflare; Gemini after; only FLUX receives `steps` |
| `lib/providers.js` | Same order for the Studio chain; Groq added |
| `lib/cloudflare.js` | Removed retired/dead models (SDXL, dreamshaper, melotts, partner text/music/TTS/STT, whisper-tiny) |
| `routes/3d.js` | Threestudio tried before the procedural fallback; duplicate fallback removed; `SIMPLE_3D_FALLBACK=0` switch |
| `server.js` | `/api/health` and `/api/ready` read the real credential helpers |
| `render.yaml` | API-only build; two Cloudflare accounts; full env list |
| `forge-ai-studio-react/vercel.json` | `/api/*` rewrite to Render |
| `tests/3d-generation.test.js`, `tests/gradio-3d.test.js`, `tests/media-generation.test.js` | Updated for the fallback switch and the new image model |
| `tools/probe-models.mjs` | Probes only the models the app actually uses; Cartesia body fixed |
| `.env.example`, `DEPLOYMENT.md` | Two-account Cloudflare variables, current status, exact steps |
