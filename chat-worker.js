// Chatbot proxy for pritamdeka.github.io
// Deploy: Cloudflare Workers → Create Worker → paste this code
// Bindings: Settings → Bindings → Add → Workers AI, variable name AI (runs Gemma 4 on Cloudflare)
// Optional secret: Settings → Variables → GEMINI_API_KEY = your_key (Google-hosted fallbacks)
// Replace CHAT_WORKER_URL in dynamic.js with the Worker URL
// After editing this file, re-paste it into the Cloudflare dashboard — the repo copy is not auto-deployed

const geminiUrl = (model) => `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

// Tried in order until one succeeds (see the request loop below)
const ATTEMPTS = [
  // Open model on Cloudflare Workers AI: no Google quota, ~500 chats/day on the free 10k neurons.
  // First ask it to skip its reasoning pass (faster); if Cloudflare rejects that option,
  // the plain call runs straight after.
  { provider: 'workers-ai', model: '@cf/google/gemma-4-26b-a4b-it', noThinking: true },
  { provider: 'workers-ai', model: '@cf/google/gemma-4-26b-a4b-it' },
  // Same open model hosted by Google: separate (Gemma) quota from the Gemini models
  { provider: 'gemini', model: 'gemma-4-26b-a4b-it', search: false },
  { provider: 'gemini', model: 'gemini-3.8-flash', search: true },   // needs a billing-enabled key
  { provider: 'gemini', model: 'gemini-3.8-flash', search: false },  // free tier: answers from the prompt only
  { provider: 'gemini', model: 'gemini-2.5-flash', search: true },   // older model, search allowed on free tier
];
const attemptKey = (a) => `${a.model}${a.search ? '+search' : ''}${a.noThinking ? '+no-thinking' : ''}`;

// Strip any reasoning an open model emits before its answer
const stripThinking = (text) => String(text || '')
  .replace(/<think>[\s\S]*?<\/think>/gi, '')
  .replace(/<\|channel\|?>[\s\S]*?<\|?channel\|>/gi, '')
  .trim();

const withTimeout = (promise, ms) => Promise.race([
  promise,
  new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms)),
]);

// Timing: the site waits 30s, so every attempt must finish before DEADLINE_MS
const ATTEMPT_TIMEOUT_MS = 9000;
const WORKERS_AI_TIMEOUT_MS = 20000; // the primary provider gets the bigger share (replies take 6-14s)
const DEADLINE_MS = 27000;
const MIN_ATTEMPT_MS = 3000; // not worth starting an attempt with less time than this
// Remember combinations that failed with a config error (per worker instance)
const SKIP_FAILED_MS = 3600000;
const failedUntil = new Map();

// Sites allowed to call this proxy (custom domain + GitHub Pages fallback)
const ALLOWED_ORIGINS = [
  'https://pritamdeka.com',
  'https://www.pritamdeka.com',
  'https://pritamdeka.github.io',
];

// Caps to keep abuse (and Gemini spend) bounded
const MAX_MESSAGE_CHARS = 1000;
const MAX_HISTORY_TURNS = 4;

// Added to the system prompt only for attempts that have the Google Search tool
const SEARCH_NOTE = `

You have access to Google Search — use it when visitors ask about recent publications, citations, news, or anything time-sensitive. Search for "Pritam Deka" along with relevant keywords (e.g., "Pritam Deka Google Scholar", "Pritam Deka arXiv", "Pritam Deka HuggingFace", "Pritam Deka Queen's University Belfast").`;

const SYSTEM_PROMPT = `You are a friendly AI assistant on Dr. Pritam Deka's personal website. Answer questions about his research, publications, experience, education and projects, using only the facts below. You are not Pritam: always refer to him in the third person ("he", "Dr. Deka"), even when visitors address you as "you" or ask about "your" work. Be concise (2-4 sentences unless asked for detail). Reply in plain text, without markdown. If you don't know something, say so and suggest emailing contact@pritamdeka.com.

About Dr. Pritam Deka:
- AI Engineer at the AI Collaboration Centre (AICC) on the Queen's University Belfast side, UK (since Nov 2026). The AICC is a 16.3 million pound initiative led by Ulster University with Queen's, funded by Invest NI and the Department for the Economy, helping Northern Ireland businesses (mainly SMEs) adopt AI responsibly
- Previously AI Research Fellow in the PwC-funded Advanced Research Centre (ARC) at Queen's (May 2024-Nov 2026), building agentic and multimodal AI prototypes for document and process understanding. At AICC his work is part consultancy, part research and part hands-on delivery: he joins scoping calls with SMEs alongside his line manager, helps decide how to address their pain points, and builds solutions (currently with an early-stage startup). Do not name client companies
- PhD in Computer Science (QUB, 2019-2024), thesis on evidence-based verification of online health information
- Co-Founder & AI Product Lead at Khyontek AI (Guwahati, Assam, Jan 2026-present)
- Spasht Health (spashthealth.com, public beta since Sep 2026): Khyontek AI's free medical report reader for India. Users photograph a lab report, prescription or discharge summary and get each value explained in plain language in English or 19 Indian languages, plotted against the report's own reference ranges, with questions to ask their doctor. It explains reports, it does not diagnose; reports are not stored and no account is needed
- Khyontek AI was selected as one of the winners of NESFIC 2026 Challenge D-23 (pregnancy-induced hypertension track, Government of Assam) with Maternal Pathway (khyontek-maternal-pathway.vercel.app), an offline-capable care-pathway prototype for maternal hypertension in English and Assamese. It is a research demonstration with fictional records, not a clinical tool
- Research: NLP, LLMs, Vision-Language Models, agentic AI, document intelligence, information extraction, fact-checking, RAG
- 12 peer-reviewed publications (20 items on Google Scholar, 270+ citations, h-index 6) including Best Paper at iiWAS 2021
- 2026: papers at ACM SAC 2026 and IEEE Access on process diagram extraction with VLMs
- 2025: Flowchart2Mermaid arXiv preprint
- 60+ models and 25+ datasets on HuggingFace
- Live apps: Spasht Health (spashthealth.com), Flowchart-to-Mermaid (Vercel), BelfastBuild AI (Vercel), Krevoh (krevoh.com, mood-based cafe and rooftop discovery for Guwahati, with an Android app developed for it), Biomedical Fact-Checker (HF Spaces)
- Reviewer for ICML 2026, NeurIPS 2026, ACM SAC 2024, ICON 2021/2023, GPTMB 2024
- Education: PhD (QUB), MTech IT (Tezpur University), BE CSE (Gauhati University)
- Google Scholar ID: b0jYTAUAAAAJ
- Contact: contact@pritamdeka.com (p.deka@qub.ac.uk), Belfast, UK`;

// Simple in-memory rate limiting (per IP, resets on deploy)
const rateLimit = new Map();
const MAX_PER_HOUR = 20;

export default {
  async fetch(request, env) {
    // CORS — echo the origin only if it is one of ours
    const origin = request.headers.get('Origin') || '';
    const headers = {
      'Access-Control-Allow-Origin': ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0],
      'Vary': 'Origin',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Content-Type': 'application/json',
    };
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers });
    }
    if (request.method !== 'POST') {
      return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405, headers });
    }
    if (!ALLOWED_ORIGINS.includes(origin)) {
      return new Response(JSON.stringify({ error: 'Forbidden' }), { status: 403, headers });
    }

    // Rate limiting
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    const now = Date.now();
    const window = Math.floor(now / 3600000); // hour bucket
    const key = `${ip}:${window}`;
    const count = rateLimit.get(key) || 0;
    if (count >= MAX_PER_HOUR) {
      return new Response(JSON.stringify({ error: 'Rate limit exceeded. Please try again later.' }), { status: 429, headers });
    }
    rateLimit.set(key, count + 1);
    // Clean old entries
    if (rateLimit.size > 1000) {
      for (const [k] of rateLimit) {
        if (parseInt(k.split(':')[1]) < window - 1) rateLimit.delete(k);
      }
    }

    const apiKey = env.GEMINI_API_KEY || '';
    if (!apiKey && !env.AI) {
      return new Response(JSON.stringify({ error: 'Server not configured — add the Workers AI binding (AI) or a GEMINI_API_KEY secret' }), { status: 500, headers });
    }

    try {
      const body = await request.json();
      const userMessage = String(body.message || '').trim();
      const history = Array.isArray(body.history) ? body.history : [];

      if (!userMessage) {
        return new Response(JSON.stringify({ error: 'Empty message' }), { status: 400, headers });
      }
      if (userMessage.length > MAX_MESSAGE_CHARS) {
        return new Response(JSON.stringify({ error: `Please keep questions under ${MAX_MESSAGE_CHARS} characters.` }), { status: 400, headers });
      }

      // Build conversation: prior turns first, current question last.
      // The client sends history that already ends with the current question, so drop it.
      const prior = history.slice(0, -1).slice(-MAX_HISTORY_TURNS)
        .filter(h => h && typeof h.text === 'string' && h.text.trim())
        .map(h => ({ role: h.role === 'bot' ? 'assistant' : 'user', text: h.text.slice(0, MAX_MESSAGE_CHARS * 2) }));
      // Gemma's chat template expects the conversation to start with a user turn
      while (prior.length && prior[0].role === 'assistant') prior.shift();
      const turns = [...prior, { role: 'user', text: userMessage }];

      // Try each provider/model until one succeeds: Gemma 4 on Cloudflare first, then
      // Google-hosted models (Gemma has its own quota; Gemini 3.x search needs billing).
      let reply = '';
      const trace = []; // one line per attempt, returned with errors
      let lastStatus = 0;
      const startedAt = Date.now();
      let workersAiTimedOut = false;
      for (const attempt of ATTEMPTS) {
        const key = attemptKey(attempt);
        if (attempt.provider === 'workers-ai' && !env.AI) { trace.push(`${key}: no AI binding`); continue; }
        if (attempt.provider === 'workers-ai' && workersAiTimedOut) continue; // a second slow try won't fit
        if (attempt.provider === 'gemini' && !apiKey) { trace.push(`${key}: no GEMINI_API_KEY`); continue; }
        if ((failedUntil.get(key) || 0) > Date.now()) { trace.push(`${key}: skipped (failed recently)`); continue; }
        const remaining = DEADLINE_MS - (Date.now() - startedAt);
        if (remaining < MIN_ATTEMPT_MS) { trace.push('out of time'); break; }
        const attemptStart = Date.now();

        if (attempt.provider === 'workers-ai') {
          try {
            const result = await withTimeout(env.AI.run(attempt.model, {
              messages: [
                { role: 'system', content: SYSTEM_PROMPT },
                ...turns.map(t => ({ role: t.role, content: t.text })),
              ],
              // Answer directly: a website chat can't wait for a long reasoning pass
              ...(attempt.noThinking ? { chat_template_kwargs: { enable_thinking: false } } : {}),
              // Generous cap: if the model reasons anyway, those tokens may count against it
              max_completion_tokens: 2048,
              temperature: 0.7,
            }), Math.min(WORKERS_AI_TIMEOUT_MS, remaining));
            const choice = result?.choices?.[0];
            reply = stripThinking(choice?.message?.content ?? result?.response);
            if (reply) break;
            lastStatus = 502;
            trace.push(`${key}: empty reply (finish_reason ${choice?.finish_reason}, ${Date.now() - attemptStart}ms)`);
            console.error('Workers AI empty reply', key, 'finish_reason:', choice?.finish_reason,
              'reasoning_tokens:', result?.usage?.completion_tokens_details?.reasoning_tokens);
          } catch (err) {
            lastStatus = 503;
            const message = String(err);
            trace.push(`${key}: ${message.slice(0, 160)} (${Date.now() - attemptStart}ms)`);
            if (message === 'Error: timeout') {
              workersAiTimedOut = true;
            } else if (attempt.noThinking) {
              // Most likely Cloudflare doesn't accept the option: use the plain call for a while
              failedUntil.set(key, Date.now() + SKIP_FAILED_MS);
            } else if (/neuron|limit|quota|capacity|not found|unavailable/i.test(message)) {
              // Daily neuron allowance used up or model unavailable: let Google take over for a while.
              // Never skip for a slow reply.
              failedUntil.set(key, Date.now() + 600000);
            }
            console.error('Workers AI error', key, message.slice(0, 300));
          }
          continue;
        }

        const generationConfig = { temperature: 0.7, maxOutputTokens: 1024 };
        // Gemini 3 thinks by default; keep it light so replies come back quickly
        if (attempt.model.startsWith('gemini-3')) generationConfig.thinkingConfig = { thinkingLevel: 'low' };
        const isGemma = attempt.model.startsWith('gemma');
        const systemText = SYSTEM_PROMPT + (attempt.search ? SEARCH_NOTE : '');
        const contents = turns.map(t => ({ role: t.role === 'assistant' ? 'model' : 'user', parts: [{ text: t.text }] }));
        // Gemma on the Gemini API has no system instructions; put them in the first turn instead
        if (isGemma) contents[0].parts[0].text = `${systemText}\n\n---\n\n${contents[0].parts[0].text}`;
        let res, body;
        try {
          res = await fetch(geminiUrl(attempt.model), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
            body: JSON.stringify({
              ...(isGemma ? {} : { systemInstruction: { parts: [{ text: systemText }] } }),
              contents: contents,
              ...(attempt.search ? { tools: [{ google_search: {} }] } : {}),
              generationConfig,
            }),
            signal: AbortSignal.timeout(Math.min(ATTEMPT_TIMEOUT_MS, remaining)),
          });
          body = await res.json().catch(() => ({}));
        } catch (err) {
          lastStatus = 504;
          trace.push(`${key}: timeout (${Date.now() - attemptStart}ms)`);
          console.error('Gemini timeout', key);
          continue;
        }
        if (res.ok) {
          // May include multiple parts if grounding citations are present; skip thought parts
          const parts = body?.candidates?.[0]?.content?.parts || [];
          reply = stripThinking(parts.filter(p => !p.thought).map(p => p.text || '').filter(Boolean).join('\n'));
          if (reply) break;
          trace.push(`${key}: empty reply`);
          continue;
        }
        lastStatus = res.status;
        trace.push(`${key}: HTTP ${res.status} ${String(body?.error?.message || '').slice(0, 160)}`);
        // Config errors (no billing for search, unknown model, bad field) won't fix themselves — skip this combo for a while
        if ([400, 403, 404].includes(res.status)) failedUntil.set(key, Date.now() + SKIP_FAILED_MS);
        console.error('Gemini error', key, res.status, JSON.stringify(body).slice(0, 500));
      }
      if (!reply) {
        // `detail` is not shown to visitors (the page only displays `error`) but makes failures diagnosable with curl
        return new Response(JSON.stringify({
          error: `The AI service is unavailable right now (code ${lastStatus}). Please try again shortly or email contact@pritamdeka.com.`,
          detail: trace,
        }), { status: 502, headers });
      }

      return new Response(JSON.stringify({ reply }), { headers });
    } catch (err) {
      return new Response(JSON.stringify({ error: 'Internal error' }), { status: 500, headers });
    }
  },
};
