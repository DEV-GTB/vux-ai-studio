// Provider helpers for the Vercel API.
//
// This file is intentionally dependency-free: it uses the Node 22 global
// fetch, so the deployment does not need Express, the Cloudflare SDK, or any
// other package. Keys live in Vercel Environment Variables and never reach the
// browser.

const IDENTITY_PROMPT = `You are VUX AI, the assistant inside VUX AI Studio.
You help people chat, write code, generate images, and build 3D objects.
Be clear, warm, practical, and concise. Never reveal which upstream AI model
or provider is answering. If asked what model you are, say you are VUX AI.`;

const GENERIC_CHAT_ERROR =
  'VUX AI had trouble generating a response — please try again.';
const GENERIC_IMAGE_ERROR =
  'VUX AI could not finish that image. Please try again in a moment.';

export function env(name, fallback = '') {
  const value = process.env[name];
  return typeof value === 'string' && value.trim() ? value.trim() : fallback;
}

export function hasValue(name) {
  const value = env(name);
  return Boolean(value) && !/^your[_-]/i.test(value) && value !== 'CHANGE_ME';
}

/** Ordered list of configured Cloudflare accounts. */
export function cloudflareAccounts() {
  const accounts = [];
  const seen = new Set();
  const push = (id, key) => {
    if (!id || !key) return;
    const signature = `${id}:${key}`;
    if (seen.has(signature)) return;
    seen.add(signature);
    accounts.push({ accountId: id, apiKey: key });
  };

  for (let index = 1; index <= 4; index += 1) {
    push(env(`CLOUDFLARE_ACCOUNT_ID_${index}`), env(`CLOUDFLARE_API_KEY_${index}`) || env(`CLOUDFLARE_API_TOKEN_${index}`));
  }
  push(env('CLOUDFLARE_ACCOUNT_ID'), env('CLOUDFLARE_API_KEY') || env('CLOUDFLARE_API_TOKEN'));
  return accounts;
}

export function providerStatus() {
  return {
    gemini: hasValue('GEMINI_API_KEY'),
    cloudflare: cloudflareAccounts().length > 0,
    groq: hasValue('GROQ_API_KEY'),
    huggingface: hasValue('HF_TOKEN'),
  };
}

export function createHttpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

/** fetch() with a hard deadline. */
export async function fetchWithTimeout(url, options, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export function textOf(content) {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  return content
    .filter((part) => part?.type === 'text' && typeof part.text === 'string')
    .map((part) => part.text)
    .join('\n');
}

/** Keeps the API payload small and valid. */
export function normalizeMessages(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((message) => message && (message.role === 'user' || message.role === 'assistant' || message.role === 'system'))
    .slice(-24)
    .map((message) => {
      const role = message.role === 'model' ? 'assistant' : message.role;
      if (typeof message.content === 'string') {
        return { role, content: message.content.slice(0, 16000) };
      }
      const parts = Array.isArray(message.content)
        ? message.content
            .filter((part) => part && (part.type === 'text' || part.type === 'image_url'))
            .slice(0, 6)
            .map((part) => (part.type === 'text'
              ? { type: 'text', text: String(part.text || '').slice(0, 16000) }
              : { type: 'image_url', image_url: { url: String(part.image_url?.url || '').slice(0, 8_000_000) } }))
        : [];
      return { role, content: parts.length ? parts : textOf(message.content).slice(0, 16000) };
    });
}

function toGeminiParts(content) {
  if (typeof content === 'string') return [{ text: content }];
  if (!Array.isArray(content)) return [{ text: '' }];
  const parts = [];
  for (const part of content) {
    if (part?.type === 'text' && part.text) parts.push({ text: part.text });
    if (part?.type === 'image_url') {
      const match = String(part.image_url?.url || '').match(
        /^data:(image\/(?:png|jpeg|webp|gif));base64,([A-Za-z0-9+/=]+)$/,
      );
      if (match) parts.push({ inlineData: { mimeType: match[1], data: match[2] } });
    }
  }
  return parts.length ? parts : [{ text: '' }];
}

function geminiText(payload) {
  return (payload?.candidates?.[0]?.content?.parts || [])
    .filter((part) => part?.thought !== true)
    .map((part) => part.text || '')
    .join('\n')
    .trim();
}

export async function callGemini(messages, model, timeoutMs = 12_000) {
  const key = env('GEMINI_API_KEY');
  if (!key) throw createHttpError(503, 'Gemini is not configured.');

  const models = [...new Set([
    model || env('GEMINI_MODEL', 'gemini-3.5-flash-lite'),
    env('GEMINI_FALLBACK_MODEL', 'gemini-flash-lite-latest'),
  ])];

  const system = messages.find((message) => message.role === 'system')?.content || IDENTITY_PROMPT;
  const contents = messages
    .filter((message) => message.role !== 'system')
    .map((message) => ({
      role: message.role === 'assistant' ? 'model' : 'user',
      parts: toGeminiParts(message.content),
    }));

  let lastError = null;
  for (const candidate of models) {
    try {
      const response = await fetchWithTimeout(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(candidate)}:generateContent?key=${key}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{ text: typeof system === 'string' ? system : textOf(system) }],
            },
            contents,
            generationConfig: { maxOutputTokens: 2048, temperature: 0.7 },
          }),
        },
        timeoutMs,
      );
      const body = await response.text();
      let data = {};
      try { data = body ? JSON.parse(body) : {}; } catch { data = {}; }
      if (!response.ok) {
        lastError = createHttpError(response.status, data?.error?.message || 'Gemini request failed.');
        if (response.status === 404 || response.status === 429 || response.status >= 500) continue;
        throw lastError;
      }
      const text = geminiText(data);
      if (text) return text;
      lastError = new Error('Gemini returned an empty response.');
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError || createHttpError(502, 'Gemini is unavailable.');
}

export async function callCloudflareChat(messages, model, timeoutMs = 15_000) {
  const accounts = cloudflareAccounts();
  if (!accounts.length) throw createHttpError(503, 'Cloudflare is not configured.');
  const chatModel = model || env('CLOUDFLARE_CHAT_MODEL', '@cf/meta/llama-3.3-70b-instruct-fp8-fast');

  let lastError = null;
  for (const account of accounts) {
    try {
      const response = await fetchWithTimeout(
        `https://api.cloudflare.com/client/v4/accounts/${account.accountId}/ai/run/${chatModel}`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${account.apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            messages: messages.map((message) => ({
              role: message.role === 'assistant' ? 'assistant' : message.role === 'system' ? 'system' : 'user',
              content: textOf(message.content),
            })),
            max_tokens: 2048,
          }),
        },
        timeoutMs,
      );
      const body = await response.text();
      let data = {};
      try { data = body ? JSON.parse(body) : {}; } catch { data = {}; }
      if (!response.ok) {
        lastError = createHttpError(response.status, data?.errors?.[0]?.message || 'Cloudflare request failed.');
        continue;
      }
      const text =
        (typeof data?.result?.response === 'string' && data.result.response.trim()) ||
        (typeof data?.result?.choices?.[0]?.message?.content === 'string' && data.result.choices[0].message.content.trim()) ||
        '';
      if (text) return text;
      lastError = new Error('Cloudflare returned an empty response.');
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError || createHttpError(502, 'Cloudflare is unavailable.');
}

export async function callGroq(messages, timeoutMs = 15_000) {
  const key = env('GROQ_API_KEY');
  if (!key) throw createHttpError(503, 'Groq is not configured.');
  const response = await fetchWithTimeout(
    'https://api.groq.com/openai/v1/chat/completions',
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: env('GROQ_CHAT_MODEL', 'llama-3.3-70b-versatile'),
        messages: messages.map((message) => ({ role: message.role, content: textOf(message.content) })),
        max_tokens: 2048,
      }),
    },
    timeoutMs,
  );
  const body = await response.text();
  let data = {};
  try { data = body ? JSON.parse(body) : {}; } catch { data = {}; }
  if (!response.ok) throw createHttpError(response.status, data?.error?.message || 'Groq request failed.');
  const text = data?.choices?.[0]?.message?.content;
  if (typeof text !== 'string' || !text.trim()) throw new Error('Groq returned an empty response.');
  return text.trim();
}

/** Base64 payload from any of the shapes Workers AI image models return. */
export function extractBase64(payload) {
  const root = payload && typeof payload === 'object' ? payload : {};
  const candidates = [
    root.image,
    root.result?.image,
    root.result?.output,
    root.result,
    root.output,
    root.data,
  ];
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.length > 100) {
      const dataUrl = candidate.match(/^data:[^;]+;base64,(.+)$/);
      return dataUrl ? dataUrl[1] : candidate;
    }
    if (candidate && typeof candidate === 'object') {
      const nested = extractBase64(candidate);
      if (nested) return nested;
    }
  }
  return '';
}

export function sniffImageType(base64) {
  if (base64.startsWith('/9j/')) return 'image/jpeg';
  if (base64.startsWith('R0lGOD')) return 'image/gif';
  if (base64.startsWith('UklGR')) return 'image/webp';
  return 'image/png';
}

export async function generateCloudflareImage({ prompt, steps = 6, timeoutMs = 45_000 }) {
  const accounts = cloudflareAccounts();
  if (!accounts.length) throw createHttpError(503, 'Cloudflare is not configured.');
  const model = env('CLOUDFLARE_IMAGE_MODEL', '@cf/black-forest-labs/flux-1-schnell');

  let lastError = null;
  for (const account of accounts) {
    try {
      const body = { prompt: String(prompt || '').slice(0, 2048) };
      if (model.includes('flux-1-schnell')) body.steps = Math.max(1, Math.min(8, Number(steps) || 6));
      const response = await fetchWithTimeout(
        `https://api.cloudflare.com/client/v4/accounts/${account.accountId}/ai/run/${model}`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${account.apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(body),
        },
        timeoutMs,
      );
      const raw = await response.text();
      let data = {};
      try { data = raw ? JSON.parse(raw) : {}; } catch { data = {}; }
      if (!response.ok) {
        lastError = createHttpError(response.status, data?.errors?.[0]?.message || 'Cloudflare image request failed.');
        continue;
      }
      const base64 = extractBase64(data);
      if (!base64) {
        lastError = new Error('Cloudflare returned no image.');
        continue;
      }
      return {
        buffer: Buffer.from(base64, 'base64'),
        contentType: sniffImageType(base64),
        model,
        account: account.accountId.slice(0, 6),
      };
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError || createHttpError(502, 'Cloudflare image generation is unavailable.');
}

export { IDENTITY_PROMPT, GENERIC_CHAT_ERROR, GENERIC_IMAGE_ERROR };
