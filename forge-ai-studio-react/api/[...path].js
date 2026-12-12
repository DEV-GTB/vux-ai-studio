// Vercel serverless API for VUX AI Studio.
//
// One catch-all function serves every /api/* route. It replaces the Render
// backend for the preview: chat, images, 3D, vision, news, health, and the
// small supporting endpoints the UI calls. No Express and no database are
// required, so a 1-2 day deployment is possible on Vercel alone.

import {
  env,
  hasValue,
  providerStatus,
  cloudflareAccounts,
  createHttpError,
  fetchWithTimeout,
  normalizeMessages,
  textOf,
  callGemini,
  callCloudflareChat,
  callGroq,
  generateCloudflareImage,
  GENERIC_CHAT_ERROR,
  GENERIC_IMAGE_ERROR,
} from './_providers.js';
import { generateSimple3DModel } from './_simple3d.js';

export const config = { maxDuration: 60 };

const IMAGE_INTENT = /\b(generate|create|draw|make|render|design|paint|imagine)\b[\s\S]{0,40}\b(image|picture|photo|art|artwork|illustration|logo|poster|wallpaper|visual|scene)\b/i;
const CODING_INTENT = /\b(code|coding|debug|function|script|program|component|react|javascript|typescript|python|node|api|sql|json|html|css|class|import|export|const|let|error|bug|fix)\b/i;

const IDENTITY_ANSWER = 'I am VUX AI, your workspace for chat, code, images, and 3D. What would you like to build today?'

// Best-effort report list for the preview. Serverless instances are recycled,
// so this is a convenience store rather than a database.
const feedbackStore = [];

function sendJson(res, status, payload, headers = {}) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  for (const [key, value] of Object.entries(headers)) res.setHeader(key, value);
  res.end(JSON.stringify(payload));
}

function readBody(req) {
  const raw = req.body;
  if (!raw) return {};
  if (typeof raw === 'object' && !Buffer.isBuffer(raw)) return raw;
  if (Buffer.isBuffer(raw)) {
    try { return JSON.parse(raw.toString('utf8')); } catch { return {}; }
  }
  if (typeof raw === 'string') {
    try { return JSON.parse(raw); } catch { return {}; }
  }
  return {};
}

function requestPath(req) {
  const queryPath = req.query?.path;
  if (Array.isArray(queryPath)) return `/${queryPath.join('/')}`;
  if (typeof queryPath === 'string') return `/${queryPath}`;
  try {
    const url = new URL(req.url, 'http://localhost');
    return url.pathname.replace(/^\/api/, '') || '/';
  } catch {
    return '/';
  }
}

function isIdentityQuestion(text) {
  const value = String(text || '').toLowerCase();
  return /(who are you|what are you|your name|what is vux|who is vux|describe yourself)/.test(value);
}

function dimensionsFor(ratio) {
  return {
    '1:1': { width: 1024, height: 1024 },
    '16:9': { width: 1536, height: 864 },
    '9:16': { width: 864, height: 1536 },
    '4:3': { width: 1365, height: 1024 },
    '3:2': { width: 1216, height: 816 },
    '21:9': { width: 1536, height: 640 },
  }[ratio] || { width: 1024, height: 1024 };
}

function styledImagePrompt(prompt, stylePreset, quality) {
  const qualityLine = {
    fast: 'sharp focus, clean composition',
    standard: 'high detail, sharp focus, cinematic lighting',
    high: 'ultra-detailed, sharp focus, cinematic lighting, professional color grading',
    ultra: '8k, ultra-detailed, sharp focus, cinematic lighting, professional color grading, masterpiece',
  }[quality] || 'ultra-detailed, sharp focus, cinematic lighting';
  const style = String(stylePreset || 'photorealistic').slice(0, 40);
  return `${String(prompt || '').trim()}, ${style} style, ${qualityLine}`;
}

async function runChatAttempts(messages) {
  const latest = [...messages].reverse().find((message) => message.role === 'user');
  const latestText = textOf(latest?.content);
  const coding = CODING_INTENT.test(latestText);

  const attempts = [];
  if (hasValue('GEMINI_API_KEY')) {
    attempts.push({
      label: 'Gemini',
      model: env('GEMINI_MODEL', 'gemini-3.5-flash-lite'),
      timeout: 12_000,
      run: () => callGemini(messages, undefined, 12_000),
    });
  }
  if (cloudflareAccounts().length) {
    attempts.push({
      label: 'Cloudflare',
      model: env('CLOUDFLARE_CHAT_MODEL', '@cf/meta/llama-3.3-70b-instruct-fp8-fast'),
      timeout: 18_000,
      run: () => callCloudflareChat(messages, undefined, 18_000),
    });
  }
  if (hasValue('GROQ_API_KEY')) {
    attempts.push({
      label: 'Groq',
      model: env('GROQ_CHAT_MODEL', 'llama-3.3-70b-versatile'),
      timeout: 18_000,
      run: () => callGroq(messages, 18_000),
    });
  }

  if (!attempts.length) throw createHttpError(503, GENERIC_CHAT_ERROR);

  let lastError = null;
  for (const attempt of attempts) {
    try {
      const text = await attempt.run();
      if (text) {
        return { text, provider: attempt.label, model: attempt.model, coding };
      }
    } catch (error) {
      lastError = error;
      console.warn(`[chat] ${attempt.label} did not answer: ${error?.message || 'provider-error'}`);
    }
  }
  throw lastError || createHttpError(502, GENERIC_CHAT_ERROR);
}

async function handleChat(req, res) {
  const body = readBody(req);
  const messages = normalizeMessages(body.messages);
  if (!messages.length) return sendJson(res, 400, { error: 'messages array is required' });

  const latest = [...messages].reverse().find((message) => message.role === 'user');
  const latestText = textOf(latest?.content);

  if (isIdentityQuestion(latestText) && latestText.length < 240) {
    return sendJson(res, 200, { text: IDENTITY_ANSWER }, { 'X-Vux-AI-Provider': 'VUX AI' });
  }

  // Chat image tool: "make an image of ..." answers with a picture.
  if (IMAGE_INTENT.test(latestText) && !Array.isArray(latest?.content)) {
    try {
      const image = await generateCloudflareImage({
        prompt: styledImagePrompt(latestText, 'digital art', 'high'),
        steps: 6,
        timeoutMs: 50_000,
      });
      return sendJson(res, 200, {
        text: 'Here is your image. It was created for you by VUX AI.',
        image: `data:${image.contentType};base64,${image.buffer.toString('base64')}`,
      }, {
        'X-Vux-AI-Provider': `Cloudflare ${image.model}`,
        'X-Vux-AI-Model': image.model,
      });
    } catch (error) {
      console.warn('[chat] image tool failed:', error?.message || error);
      // Fall through to a text answer instead of failing the chat.
    }
  }

  const system = {
    role: 'system',
    content: `${env('VUX_SYSTEM_PROMPT', '')}\n\nYou are VUX AI. Answer in the language the user writes in. Be concise, accurate, and practical. Never name an upstream model or provider.`.trim(),
  };
  const conversation = [system, ...messages.filter((message) => message.role !== 'system')];

  try {
    const result = await runChatAttempts(conversation);
    return sendJson(res, 200, { text: result.text }, {
      'X-Vux-AI-Provider': result.provider,
      'X-Vux-AI-Model': result.model,
    });
  } catch (error) {
    console.error('[chat] no provider completed the request:', error?.message || error);
    const status = error?.status === 429 ? 429 : 503;
    return sendJson(res, status, { error: GENERIC_CHAT_ERROR });
  }
}

async function handleImage(req, res) {
  const body = readBody(req);
  const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
  if (!prompt) return sendJson(res, 400, { error: 'A prompt is required.' });
  if (prompt.length > 4000) return sendJson(res, 400, { error: 'Please keep the prompt under 4,000 characters.' });

  const quality = String(body.quality || 'high');
  const steps = { fast: 4, standard: 5, high: 8, ultra: 8 }[quality] || 8;

  try {
    const image = await generateCloudflareImage({
      prompt: styledImagePrompt(prompt, body.stylePreset, quality).slice(0, 2048),
      steps,
      timeoutMs: 50_000,
    });
    res.statusCode = 200;
    res.setHeader('Content-Type', image.contentType);
    res.setHeader('Content-Length', String(image.buffer.length));
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Vux-AI-Provider', `Cloudflare ${image.model} (acct ${image.account})`);
    res.setHeader('X-Vux-AI-Model', image.model);
    res.end(image.buffer);
  } catch (error) {
    console.error('[image] generation failed:', error?.message || error);
    const status = error?.status === 429 ? 429 : 502;
    return sendJson(res, status, {
      error: status === 429 ? 'Image generation is busy. Please try again shortly.' : GENERIC_IMAGE_ERROR,
    });
  }
}

async function handle3d(req, res, imageMode) {
  const body = imageMode ? {} : readBody(req);
  const prompt = imageMode ? 'image to 3d object' : String(body.prompt || 'a simple cube');
  try {
    const glb = generateSimple3DModel(prompt);
    res.statusCode = 200;
    res.setHeader('Content-Type', 'model/gltf-binary');
    res.setHeader('Content-Length', String(glb.length));
    res.setHeader('Cache-Control', 'no-store');
    res.end(glb);
  } catch (error) {
    console.error('[3d] generation failed:', error?.message || error);
    return sendJson(res, 500, { error: 'The 3D model could not be created.' });
  }
}

async function handleVision(req, res) {
  const body = readBody(req);
  const imageUrl = String(body.imageUrl || '').trim();
  const message = String(body.message || 'Describe this image.').trim().slice(0, 2000);
  if (!imageUrl) return sendJson(res, 400, { error: 'An image URL is required.' });
  if (!hasValue('GEMINI_API_KEY')) return sendJson(res, 503, { error: 'Image understanding is not configured.' });

  try {
    let dataUrl = imageUrl;
    if (/^https?:\/\//i.test(imageUrl)) {
      const response = await fetchWithTimeout(imageUrl, {}, 15_000);
      if (!response.ok) throw new Error(`Image download failed (${response.status}).`);
      const type = response.headers.get('content-type') || 'image/jpeg';
      const bytes = Buffer.from(await response.arrayBuffer());
      dataUrl = `data:${type};base64,${bytes.toString('base64')}`;
    }
    const match = dataUrl.match(/^data:(image\/(?:png|jpeg|webp|gif));base64,(.+)$/);
    if (!match) return sendJson(res, 400, { error: 'The image must be a PNG, JPEG, WEBP, or GIF.' });

    const reply = await callGemini([
      {
        role: 'user',
        content: [
          { type: 'text', text: message },
          { type: 'image_url', image_url: { url: dataUrl } },
        ],
      },
    ], undefined, 25_000);
    return sendJson(res, 200, { reply });
  } catch (error) {
    console.error('[vision] failed:', error?.message || error);
    return sendJson(res, 502, { error: 'Image understanding could not complete.' });
  }
}

async function handleNews(req, res) {
  const url = new URL(req.url || '/', 'http://localhost');
  const topic = (url.searchParams.get('topic') || 'latest technology news').slice(0, 200);
  if (!hasValue('TAVILY_API_KEY')) return sendJson(res, 200, { news: [] });
  try {
    const response = await fetchWithTimeout('https://api.tavily.com/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        api_key: env('TAVILY_API_KEY'),
        query: topic,
        search_depth: 'basic',
        max_results: 6,
        include_answer: false,
      }),
    }, 15_000);
    const data = await response.json().catch(() => ({}));
    const news = (Array.isArray(data?.results) ? data.results : []).map((result) => ({
      title: result.title || 'Untitled',
      url: result.url || '',
      source: result.url ? safeHost(result.url) : 'Web',
      image: '',
    }));
    return sendJson(res, 200, { news });
  } catch (error) {
    console.warn('[news] failed:', error?.message || error);
    return sendJson(res, 200, { news: [] });
  }
}

function safeHost(value) {
  try { return new URL(value).hostname.replace(/^www\./, ''); } catch { return 'Web'; }
}

export default async function handler(req, res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    return res.end();
  }

  const path = requestPath(req).replace(/\/+$/, '') || '/';
  const method = (req.method || 'GET').toUpperCase();

  try {
    if (path === '/health' || path === '/api/health') {
      const providers = providerStatus();
      return sendJson(res, 200, {
        status: 'ok',
        uptimeSeconds: Math.round(process.uptime()),
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV || 'production',
        providers,
        anyProvider: Object.values(providers).some(Boolean),
      });
    }

    if (path === '/ready' || path === '/api/ready') {
      const providers = providerStatus();
      const ready = Object.values(providers).some(Boolean);
      return sendJson(res, ready ? 200 : 503, { ready, providers, timestamp: new Date().toISOString() });
    }

    if (path === '/config' || path === '/api/config') {
      return sendJson(res, 200, { requiresAccessCode: false });
    }

    if (path === '/chat' || path === '/api/chat') {
      if (method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed.' });
      return await handleChat(req, res);
    }

    if (path === '/image' || path === '/api/image') {
      if (method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed.' });
      return await handleImage(req, res);
    }

    if (path === '/3d' || path === '/api/3d') {
      if (method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed.' });
      return await handle3d(req, res, false);
    }

    if (path === '/3d/image-to-3d' || path === '/api/3d/image-to-3d' || path === '/3d-image') {
      if (method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed.' });
      return await handle3d(req, res, true);
    }

    if (path === '/vision' || path === '/api/vision') {
      if (method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed.' });
      return await handleVision(req, res);
    }

    if (path === '/news' || path === '/api/news') {
      return await handleNews(req, res);
    }

    if (path === '/memory' || path === '/api/memory') {
      return sendJson(res, 200, { memories: [] });
    }

    if (path === '/feedback' || path === '/api/feedback') {
      if (method === 'POST') {
        const body = readBody(req);
        const message = String(body.message || '').trim().slice(0, 4000);
        if (!message) return sendJson(res, 400, { error: 'A report message is required.' });
        const item = {
          id: `f-${Date.now()}`,
          type: body.type === 'bug' ? 'bug' : 'suggestion',
          message,
          username: String(body.username || 'Preview user').slice(0, 60),
          date: new Date().toISOString(),
          emailSent: false,
        };
        feedbackStore.unshift(item);
        if (feedbackStore.length > 50) feedbackStore.length = 50;
        return sendJson(res, 200, { success: true, item });
      }
      return sendJson(res, 200, { items: feedbackStore });
    }

    // Studio runs its files and project analysis in the browser during the
    // preview. Hosted execution is intentionally unavailable, so the client
    // receives a clear answer instead of a generic 404.
    if (path === '/project/info' || path === '/api/project/info' || path === '/project-info') {
      return sendJson(res, 200, {
        type: 'preview',
        framework: null,
        health: { score: null, issues: [], warnings: [] },
        runCommand: null,
        testCommand: null,
        hostedExecution: false,
      });
    }

    if (
      path.startsWith('/workspace')
      || path.startsWith('/api/workspace')
      || path === '/project/fix'
      || path === '/api/project/fix'
      || path === '/project/run'
      || path === '/api/project/run'
      || path === '/project-fix'
      || path === '/project-run'
    ) {
      return sendJson(res, 200, {
        unavailable: true,
        error: 'Hosted workspace execution is unavailable in the preview. Your project stays in this browser.',
        code: 'HOSTED_EXECUTION_DISABLED',
      });
    }

    if (path === '/search/web' || path === '/api/search/web' || path === '/search') {
      const body = readBody(req);
      const query = String(body.query || '').trim();
      if (!query || !hasValue('TAVILY_API_KEY')) return sendJson(res, 200, { results: [] });
      try {
        const response = await fetchWithTimeout('https://api.tavily.com/search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ api_key: env('TAVILY_API_KEY'), query, max_results: 8 }),
        }, 15_000);
        const data = await response.json().catch(() => ({}));
        return sendJson(res, 200, {
          results: (data?.results || []).map((result) => ({
            title: result.title || 'Untitled',
            url: result.url || '',
            snippet: result.content || '',
          })),
        });
      } catch {
        return sendJson(res, 200, { results: [] });
      }
    }

    return sendJson(res, 404, { error: 'Not found.' });
  } catch (error) {
    console.error('[api] unhandled error:', error?.message || error);
    if (!res.headersSent) {
      return sendJson(res, 500, { error: 'VUX AI hit an unexpected error. Please try again.' });
    }
    return res.end();
  }
}
