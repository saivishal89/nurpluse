import express, { Request, Response } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { GoogleGenAI } from '@google/genai';

const app = express();
export const PORT = Number(process.env.PORT) || 3000;
const SESSION_COOKIE_NAME = 'nutripulse_session';
const OAUTH_STATE_COOKIE = 'nutripulse_oauth_state';
let cachedOpenAIModel: string | null = null;

interface AuthSessionUser {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
}

function getForwardedProto(req: Request): string {
  const raw = req.headers['x-forwarded-proto'];
  const first = Array.isArray(raw) ? raw[0] : raw;
  return first?.split(',')[0]?.trim().toLowerCase() || req.protocol;
}

function isHttpsRequest(req: Request): boolean {
  return req.secure || getForwardedProto(req) === 'https';
}

function getGoogleOAuthConfig(req?: Request) {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) return null;

  const vercelOrigin = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '';
  const reqOrigin = req ? `${getForwardedProto(req)}://${req.get('host')}` : '';

  const baseOrigin =
    process.env.APP_URL?.trim().replace(/\/+$/, '') ||
    reqOrigin ||
    vercelOrigin ||
    `http://localhost:${PORT}`;

  return {
    clientId,
    clientSecret,
    redirectUri: process.env.GOOGLE_REDIRECT_URI?.trim() || `${baseOrigin}/api/auth/google/callback`
  };
}

function getSessionSecret(): string {
  return (
    process.env.SESSION_SECRET?.trim() ||
    process.env.GOOGLE_CLIENT_SECRET?.trim() ||
    process.env.LLM_API_KEY?.trim() ||
    'nutripulse-local-dev-secret'
  );
}

function parseCookies(req: Request): Record<string, string> {
  const raw = req.headers.cookie;
  if (!raw) return {};
  const result: Record<string, string> = {};
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    result[key] = val;
  }
  return result;
}

function signSessionToken(user: AuthSessionUser): string {
  const payload = Buffer.from(JSON.stringify({ user, exp: Date.now() + 7 * 86400 * 1000 })).toString(
    'base64url'
  );
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(token: string | undefined): AuthSessionUser | null {
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      user?: AuthSessionUser;
      exp?: number;
    };
    if (!decoded.user || !decoded.exp || decoded.exp < Date.now()) return null;
    return decoded.user;
  } catch {
    return null;
  }
}

function isAllowedOrigin(origin: string): boolean {
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) return true;
  if (origin === 'capacitor://localhost' || origin === 'ionic://localhost') return true;
  const appOrigin = process.env.APP_URL?.trim().replace(/\/+$/, '');
  if (appOrigin && origin === appOrigin) return true;
  const vercelOrigin = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '';
  if (vercelOrigin && origin === vercelOrigin) return true;
  return false;
}

// CORS headers BEFORE body parsing so even 400/413 errors return proper CORS + JSON headers
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && isAllowedOrigin(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  } else if (
    req.path === '/manifest.webmanifest' ||
    req.path === '/manifest.json' ||
    req.path.endsWith('.png') ||
    req.path.endsWith('.svg')
  ) {
    res.setHeader('Access-Control-Allow-Origin', '*');
  }

  if (req.method === 'OPTIONS') {
    res.sendStatus(204);
    return;
  }
  next();
});

app.use(express.json({ limit: '6mb' }));

app.use((err: unknown, req: Request, res: Response, next: express.NextFunction) => {
  if (!err) {
    next();
    return;
  }
  const errObj = err as { type?: string; status?: number; message?: string };
  if (errObj.type === 'entity.too.large' || errObj.status === 413) {
    console.error(`[NutriPulse API] ${req.path} rejected (413): Payload too large`);
    res.status(413).json({
      error: 'Uploaded photo is too large. Please upload a smaller image or retake it.'
    });
    return;
  }
  if (errObj.type === 'entity.parse.failed' || err instanceof SyntaxError) {
    console.error(`[NutriPulse API] ${req.path} rejected (400): Malformed JSON payload`);
    res.status(400).json({ error: 'Invalid request payload format.' });
    return;
  }
  next(err);
});

app.get(['/manifest.webmanifest', '/manifest.json'], (req: Request, res: Response) => {
  const filename = req.path.replace(/^\//, '');
  const publicPath = path.resolve(process.cwd(), 'public', filename);
  const distPath = path.resolve(process.cwd(), 'dist', filename);
  const target = fs.existsSync(publicPath) ? publicPath : distPath;

  if (!fs.existsSync(target)) {
    res.status(404).json({ error: 'Manifest not found' });
    return;
  }

  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
  res.sendFile(target);
});

const DEFAULT_GROQ_BASE_URL = 'https://api.groq.com/openai/v1';
const DEFAULT_GROQ_TEXT_MODEL = 'openai/gpt-oss-120b';
const DEFAULT_GROQ_VISION_MODEL = 'qwen/qwen3.8-27b';
const AI_REQUEST_TIMEOUT_MS = 25000;

interface OpenAICompatConfig {
  provider: 'groq' | 'openai-compat';
  baseUrl: string;
  apiKey: string;
  textModel: string;
  visionModel: string;
  fallbackTextModels: string[];
  fallbackVisionModels: string[];
}

function getGenAIClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'YOUR_GEMINI_API_KEY') {
    return null;
  }
  const useVertex = process.env.GOOGLE_GENAI_USE_VERTEXAI === 'true';
  return new GoogleGenAI(useVertex ? { apiKey, vertexai: true } : { apiKey });
}

function getOpenAICompatConfig(): OpenAICompatConfig | null {
  const groqKey = process.env.GROQ_API_KEY?.trim();
  if (groqKey) {
    const baseUrl =
      process.env.GROQ_BASE_URL?.trim().replace(/\/+$/, '') || DEFAULT_GROQ_BASE_URL;
    const textModel =
      process.env.GROQ_TEXT_MODEL?.trim() ||
      process.env.GROQ_MODEL?.trim() ||
      DEFAULT_GROQ_TEXT_MODEL;
    const visionModel =
      process.env.GROQ_VISION_MODEL?.trim() || DEFAULT_GROQ_VISION_MODEL;
    return {
      provider: 'groq',
      baseUrl,
      apiKey: groqKey,
      textModel,
      visionModel,
      fallbackTextModels: Array.from(
        new Set([textModel, DEFAULT_GROQ_TEXT_MODEL, 'qwen/qwen3.8-27b', 'openai/gpt-oss-20b'])
      ),
      fallbackVisionModels: Array.from(new Set([visionModel, DEFAULT_GROQ_VISION_MODEL]))
    };
  }

  const baseUrl = process.env.LLM_BASE_URL?.trim().replace(/\/+$/, '');
  const apiKey = process.env.LLM_API_KEY?.trim();
  if (!baseUrl || !apiKey) return null;

  const explicitModel = process.env.LLM_MODEL?.trim() || '';
  const explicitVision = process.env.LLM_VISION_MODEL?.trim() || explicitModel;
  return {
    provider: baseUrl.includes('groq.com') ? 'groq' : 'openai-compat',
    baseUrl,
    apiKey,
    textModel: explicitModel || DEFAULT_GROQ_TEXT_MODEL,
    visionModel: explicitVision || DEFAULT_GROQ_VISION_MODEL,
    fallbackTextModels: explicitModel ? [explicitModel] : [],
    fallbackVisionModels: explicitVision ? [explicitVision] : []
  };
}

async function resolveOpenAICandidates(
  config: OpenAICompatConfig,
  isVision: boolean
): Promise<string[]> {
  if (isVision && config.fallbackVisionModels.length > 0) {
    return config.fallbackVisionModels;
  }
  if (!isVision && config.fallbackTextModels.length > 0) {
    return config.fallbackTextModels;
  }
  if (cachedOpenAIModel) return [cachedOpenAIModel];

  try {
    const res = await fetch(`${config.baseUrl}/models`, {
      headers: { Authorization: `Bearer ${config.apiKey}` }
    });
    if (res.ok) {
      const data = (await res.json()) as { data?: Array<{ id?: string }> };
      const firstId = data?.data?.[0]?.id?.trim();
      if (firstId) {
        cachedOpenAIModel = firstId;
        return [firstId];
      }
    }
  } catch {
    // Fall back to default model identifier if /models listing isn't supported
  }
  return ['default'];
}

function stripThinkingTags(raw: string): string {
  return raw.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
}

function parseJsonResponse<T>(raw: string): T {
  const cleaned = stripThinkingTags(raw)
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1)) as T;
    }
    throw new HttpStatusError(502, 'AI returned an unreadable response format. Please retry.');
  }
}

interface AICompletionInput {
  systemInstruction?: string;
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  image?: { base64: string; mimeType: string };
  temperature?: number;
  jsonMode?: boolean;
  maxTokens?: number;
}

class HttpStatusError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function extractReadableErrorText(rawMessage: string, status: number): string {
  const trimmed = (rawMessage || '').trim();
  if (!trimmed) {
    return 'AI service failed to respond. Please retry.';
  }

  let extracted = trimmed;
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as {
        error?: { code?: number; message?: string } | string;
        message?: string;
      };
      if (typeof parsed?.error === 'string') {
        extracted = parsed.error;
      } else if (typeof parsed?.error?.message === 'string') {
        extracted = parsed.error.message;
      } else if (typeof parsed?.message === 'string') {
        extracted = parsed.message;
      }
    } catch {
      // keep trimmed
    }
  }

  if (status === 401) {
    return 'AI API authentication failed on the server. Please verify the API key configuration.';
  }
  if (status === 403 || extracted.includes('PERMISSION_DENIED') || extracted.includes('has not been used in project')) {
    return 'Configured AI service is unavailable or disabled on the server.';
  }
  if (status === 429 || /rate limit|too many requests|quota/i.test(extracted)) {
    return 'AI service is momentarily busy (rate limit). Please wait a few seconds and tap Retry.';
  }
  if (status === 408 || status === 504 || /timed out|timeout|aborted/i.test(extracted)) {
    return 'The AI request timed out. Please tap Retry.';
  }
  if (status === 413 || /payload too large|entity too large|request entity/i.test(extracted)) {
    return 'The meal photo is too large. Please try a smaller photo.';
  }
  if (/fetch failed|ENOTFOUND|ECONNREFUSED|network/i.test(extracted)) {
    return 'Unable to reach the AI provider. Please verify connectivity and tap Retry.';
  }
  if (/JSON at position|Expected ','|Unexpected token/i.test(extracted)) {
    return 'AI returned an incomplete response format. Please tap Retry.';
  }
  if (extracted.includes('messages[0].content must be a string')) {
    return 'Configured AI model does not support photo analysis.';
  }

  // Never leak giant URLs or raw Google/OpenAI internal payloads to frontend users
  if (extracted.length > 220 || extracted.includes('http://') || extracted.includes('https://')) {
    return 'AI service returned an unexpected error. Please tap Retry.';
  }
  return extracted;
}

function normalizeAIError(err: unknown): HttpStatusError {
  if (err instanceof HttpStatusError) {
    return new HttpStatusError(err.status, extractReadableErrorText(err.message, err.status));
  }
  if (err && typeof err === 'object' && (err as { name?: string }).name === 'AbortError') {
    return new HttpStatusError(504, 'The AI request timed out. Please tap Retry.');
  }

  let status = extractHttpStatus(err);
  let rawMessage = err instanceof Error ? err.message : 'AI inference failed.';
  if (/fetch failed|ENOTFOUND|ECONNREFUSED/i.test(rawMessage) && status === 500) {
    status = 502;
  }

  if (rawMessage.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(rawMessage) as {
        error?: { code?: number; status?: number; message?: string };
      };
      if (typeof parsed?.error?.code === 'number' && status === 500) {
        status = parsed.error.code;
      }
      if (typeof parsed?.error?.message === 'string' && parsed.error.message.trim()) {
        rawMessage = parsed.error.message.trim();
      }
    } catch {
      // Keep original message if not valid JSON
    }
  }

  return new HttpStatusError(status, extractReadableErrorText(rawMessage, status));
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = AI_REQUEST_TIMEOUT_MS
): Promise<globalThis.Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function runAICompletion(input: AICompletionInput): Promise<string> {
  const isVision = Boolean(input.image);
  const openAIConfig = getOpenAICompatConfig();

  if (openAIConfig) {
    const { baseUrl, apiKey } = openAIConfig;
    const modelCandidates = await resolveOpenAICandidates(openAIConfig, isVision);

    const openAIMessages: Array<{ role: string; content: unknown }> = [];
    if (input.systemInstruction) {
      openAIMessages.push({ role: 'system', content: input.systemInstruction });
    }

    input.messages.forEach((m, idx) => {
      const isLastUser = idx === input.messages.length - 1 && m.role === 'user';
      if (isLastUser && input.image) {
        openAIMessages.push({
          role: 'user',
          content: [
            { type: 'text', text: m.content },
            {
              type: 'image_url',
              image_url: { url: `data:${input.image.mimeType};base64,${input.image.base64}` }
            }
          ]
        });
      } else {
        openAIMessages.push({ role: m.role, content: m.content });
      }
    });

    const executeChat = async (model: string, withResponseFormat: boolean) => {
      const requestedMax = input.maxTokens ?? (input.jsonMode ? 3200 : 2048);
      const maxTokens = model.includes('qwen3.8') ? Math.min(requestedMax, 800) : requestedMax;
      const body: Record<string, unknown> = {
        model,
        messages: openAIMessages,
        temperature: input.temperature ?? 0.7,
        max_completion_tokens: maxTokens
      };
      if (withResponseFormat) {
        body.response_format = { type: 'json_object' };
      }

      return fetchWithTimeout(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`
        },
        body: JSON.stringify(body)
      });
    };

    let lastError: HttpStatusError | null = null;
    for (let i = 0; i < modelCandidates.length; i += 1) {
      const model = modelCandidates[i];
      try {
        let response = await executeChat(model, Boolean(input.jsonMode));
        if (!response.ok && input.jsonMode && response.status === 400) {
          response = await executeChat(model, false);
        }

        let rawBody = await response.text();
        let payload: {
          error?: { message?: string; code?: string } | string;
          choices?: Array<{ message?: { content?: string } }>;
        } = {};
        try {
          payload = JSON.parse(rawBody);
        } catch {
          // handle non-JSON upstream failure cleanly below
        }

        // If Groq asks for a short rate-limit pause (<= 2.5s), honor it once cleanly before failing/falling back
        if (response.status === 429) {
          const rawErrMsg =
            typeof payload?.error === 'string' ? payload.error : payload?.error?.message || '';
          const waitMatch = rawErrMsg.match(/try again in (\d+(?:\.\d+)?)(ms|s)/i);
          if (waitMatch) {
            const val = Number(waitMatch[1]);
            const waitMs = waitMatch[2].toLowerCase() === 's' ? val * 1000 : val;
            if (Number.isFinite(waitMs) && waitMs > 0 && waitMs <= 2500) {
              await new Promise((r) => setTimeout(r, Math.ceil(waitMs) + 120));
              response = await executeChat(model, Boolean(input.jsonMode));
              rawBody = await response.text();
              try {
                payload = JSON.parse(rawBody);
              } catch {
                payload = {};
              }
            }
          }
        }

        if (!response.ok) {
          const upstreamErr =
            typeof payload?.error === 'string'
              ? payload.error
              : payload?.error?.message || `AI provider error (${response.status})`;
          console.error(
            `[NutriPulse API] ${openAIConfig.provider} model=${model} status=${response.status}: ${upstreamErr}`
          );
          const candidateErr = new HttpStatusError(
            response.status,
            extractReadableErrorText(upstreamErr, response.status)
          );
          lastError = candidateErr;
          const isRetryable =
            response.status === 404 || response.status === 429 || response.status >= 500;
          if (!isRetryable || i === modelCandidates.length - 1) {
            throw candidateErr;
          }
          continue;
        }

        const rawContent = payload?.choices?.[0]?.message?.content || '';
        const text = stripThinkingTags(rawContent);
        if (!text) {
          console.error(`[NutriPulse API] ${openAIConfig.provider} model=${model} returned empty content`);
          const emptyErr = new HttpStatusError(502, 'AI returned an empty response. Please retry.');
          lastError = emptyErr;
          if (i === modelCandidates.length - 1) {
            throw emptyErr;
          }
          continue;
        }
        if (input.jsonMode) {
          // Validate JSON cleanly before accepting; retry fallback model if truncated or malformed
          parseJsonResponse(text);
        }
        return text;
      } catch (err) {
        const normalized = normalizeAIError(err);
        lastError = normalized;
        const isRetryable =
          normalized.status === 404 ||
          normalized.status === 408 ||
          normalized.status === 429 ||
          normalized.status >= 500;
        if (!isRetryable || i === modelCandidates.length - 1) {
          throw normalized;
        }
      }
    }

    throw lastError ?? new HttpStatusError(500, 'AI inference failed.');
  }

  const ai = getGenAIClient();
  if (!ai) {
    throw new HttpStatusError(
      503,
      'No AI provider configured on server. Set GROQ_API_KEY in environment.'
    );
  }

  const configuredModel = process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash';
  const contents = input.messages.map((m, idx) => {
    const isLastUser = idx === input.messages.length - 1 && m.role === 'user';
    const parts: Array<Record<string, unknown>> = [];
    if (isLastUser && input.image) {
      parts.push({ inlineData: { data: input.image.base64, mimeType: input.image.mimeType } });
    }
    parts.push({ text: m.content });
    return {
      role: m.role === 'assistant' ? 'model' : 'user',
      parts
    };
  });

  const modelCandidates = Array.from(
    new Set([configuredModel, 'gemini-3.5-flash', 'gemini-3.5-flash-lite'])
  );

  let lastError: HttpStatusError | null = null;
  for (let i = 0; i < modelCandidates.length; i += 1) {
    const model = modelCandidates[i];
    try {
      const response = await ai.models.generateContent({
        model,
        contents,
        config: {
          ...(input.systemInstruction ? { systemInstruction: input.systemInstruction } : {}),
          ...(input.jsonMode ? { responseMimeType: 'application/json' } : {}),
          temperature: input.temperature ?? 0.7
        }
      });

      const text = response.text?.trim();
      if (!text) {
        throw new HttpStatusError(500, 'AI returned an empty response.');
      }
      return text;
    } catch (err) {
      const rawErrMsg = err instanceof Error ? err.message : String(err);
      console.error(`[NutriPulse API] gemini model=${model} failed: ${rawErrMsg}`);
      const normalized = normalizeAIError(err);
      lastError = normalized;
      const isRetryable =
        normalized.status === 404 || normalized.status === 429 || normalized.status >= 500;
      if (!isRetryable || i === modelCandidates.length - 1) {
        throw normalized;
      }
    }
  }

  throw lastError ?? new HttpStatusError(500, 'AI inference failed.');
}

function extractHttpStatus(err: unknown): number {
  if (err && typeof err === 'object') {
    const anyErr = err as Record<string, unknown>;
    if (typeof anyErr.status === 'number' && anyErr.status >= 400 && anyErr.status < 600) {
      return anyErr.status;
    }
    if (typeof anyErr.code === 'number' && anyErr.code >= 400 && anyErr.code < 600) {
      return anyErr.code;
    }
  }
  return 500;
}

function buildCoachSystemInstruction(profile: Record<string, unknown> = {}): string {
  const allergies = Array.isArray(profile.allergiesList) && profile.allergiesList.length > 0
    ? profile.allergiesList.join(', ')
    : (profile.allergies as string) || 'None specified';

  return [
    'You are NutriPulse AI Coach — a knowledgeable, empathetic, evidence-based nutrition and fitness coach.',
    'Always ground advice in standard nutrition science (Mifflin-St Jeor, USDA FoodData Central, WHO BMI classifications).',
    'STRICT WHO BMI RANGES (never mislabel): Underweight < 18.5 | Normal 18.5–24.9 | Overweight 25.0–29.9 | Obese >= 30.0.',
    'Include a brief note when relevant that your advice is educational guidance, not licensed medical diagnosis.',
    '',
    'USER PROFILE & TARGETS:',
    `- Name: ${profile.name || 'User'}`,
    `- Age / Gender: ${profile.age || 28} yrs / ${profile.gender || 'other'}`,
    `- Height / Weight / Target Weight: ${profile.heightCm || 172} cm / ${profile.weightKg || 72} kg / ${profile.targetWeightKg || 68} kg`,
    `- BMI: ${profile.bmi || 'N/A'} (${profile.bmiCategory || 'N/A'})`,
    `- Goal: ${profile.goal || 'recomp'} | Activity: ${profile.activityLevel || 'moderate'}`,
    `- Daily Targets: ${profile.targetCalories || 2200} kcal | Protein ${profile.proteinGrams || 160}g | Carbs ${profile.carbsGrams || 220}g | Fat ${profile.fatGrams || 65}g | Fiber ${profile.fiberGrams || 30}g | Water ${profile.waterTargetMl || 2750}ml`,
    `- Dietary Preference: ${profile.dietaryPreference || 'balanced'}`,
    `- Cuisine Preference: ${profile.cuisinePreference || 'Global / Mixed'}`,
    `- Dislikes: ${profile.foodDislikes || 'None'}`,
    `- STRICT ALLERGEN EXCLUSIONS (NEVER RECOMMEND THESE): ${allergies}`,
    '',
    'OUTPUT ARCHITECTURE & FORMATTING RULES (FOLLOW STRICTLY):',
    '1. NEVER output raw LaTeX/math syntax (no \\[, \\], \\(, \\), \\frac, \\text, \\approx, or $...$). Write clean Unicode arithmetic instead, e.g. 83 ÷ (1.70 × 1.70) = 28.7.',
    '2. NEVER output Markdown hashes (#, ##, ###), Markdown pipe tables (|---|---|), horizontal dividers (---), or triple backticks.',
    '3. Organize every answer cleanly into clear sections with plain Section Titles (e.g. "BMI & Health Overview:"), clean "Label: Value" lines, "• " bullet points, and numbered action steps (1. ..., 2. ...).',
    '4. Be thorough, clear, practical, and tailored directly to the user targets above.'
  ].join('\n');
}

app.get('/api/health', (_req: Request, res: Response) => {
  const openAI = getOpenAICompatConfig();
  const hasGemini = Boolean(getGenAIClient());
  res.json({
    ok: Boolean(openAI || hasGemini),
    provider: openAI ? openAI.provider : hasGemini ? 'gemini' : 'none',
    textModel: openAI ? openAI.textModel : hasGemini ? 'gemini-3.5-flash' : null,
    visionModel: openAI ? openAI.visionModel : hasGemini ? 'gemini-3.5-flash' : null
  });
});

function toNonNegativeNumber(value: unknown, fallback = 0): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num) || num < 0) return fallback;
  return num;
}

interface RawScanItem {
  name?: unknown;
  quantity?: unknown;
  unit?: unknown;
  portion?: unknown;
  cookingMethod?: unknown;
  calories?: unknown;
  protein?: unknown;
  carbs?: unknown;
  fat?: unknown;
  fiber?: unknown;
}

interface RawScanPayload {
  mealName?: unknown;
  items?: unknown;
  totalCalories?: unknown;
  totalProtein?: unknown;
  totalCarbs?: unknown;
  totalFat?: unknown;
  totalFiber?: unknown;
  healthScore?: unknown;
  tags?: unknown;
  nutritionInsights?: unknown;
}

app.post('/api/chat', async (req: Request, res: Response) => {
  try {
    const { messages = [], profile = {}, conversationId = 'default' } = req.body || {};
    const recentMessages = Array.isArray(messages) ? messages.slice(-12) : [];

    const validMessages = recentMessages
      .filter((m: { content?: string }) => typeof m?.content === 'string' && m.content.trim().length > 0)
      .map((m: { role?: string; content: string }) => ({
        role: (m.role === 'assistant' || m.role === 'model' ? 'assistant' : 'user') as 'user' | 'assistant',
        content: m.content
      }));

    if (validMessages.length === 0) {
      res.status(400).json({ error: 'Please enter a message first.' });
      return;
    }

    const reply = await runAICompletion({
      systemInstruction: buildCoachSystemInstruction(profile),
      messages: validMessages,
      temperature: 0.65,
      maxTokens: 2048
    });

    res.json({
      reply,
      conversationId,
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    const normalized = normalizeAIError(err);
    console.error(`[NutriPulse API] /api/chat error (${normalized.status}): ${normalized.message}`);
    res.status(normalized.status).json({ error: normalized.message });
  }
});

app.post('/api/analyze-meal', async (req: Request, res: Response) => {
  try {
    const {
      imageBase64,
      mimeType = 'image/jpeg',
      notes = '',
      mealType = 'meal'
    } = req.body || {};

    if (!imageBase64 || typeof imageBase64 !== 'string') {
      res.status(400).json({ error: 'Please select or capture a meal photo first.' });
      return;
    }

    const cleanBase64 = (imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64).trim();
    if (!cleanBase64 || cleanBase64.length < 32) {
      res.status(400).json({ error: 'Selected photo appears invalid or empty.' });
      return;
    }

    if (cleanBase64.length > 4_800_000) {
      res.status(413).json({
        error: 'Meal photo is too large for analysis. Please crop or retake a smaller photo.'
      });
      return;
    }

    const safeMimeType = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'].includes(
      String(mimeType).toLowerCase()
    )
      ? String(mimeType).toLowerCase() === 'image/jpg'
        ? 'image/jpeg'
        : String(mimeType).toLowerCase()
      : 'image/jpeg';

    const cleanNotes = typeof notes === 'string' ? notes.trim() : '';
    const cleanMealType = typeof mealType === 'string' ? mealType.trim() : 'meal';

    const prompt = `Analyze this ${cleanMealType} meal photo as a clinical nutritionist using USDA FoodData Central and ICMR-NIN reference nutrition values.
${cleanNotes ? `USER NOTES (HIGH PRIORITY — account accurately for stated item counts, weights, ingredients, and cooking oils/methods): "${cleanNotes}".` : 'No additional notes provided; infer visible portions and preparation carefully.'}

STRICT CALCULATION RULES:
1. Identify each distinct food item, its exact quantity/count (e.g., if 3 eggs, quantity = 3, unit = "large eggs", calories/protein/fat calculated for ALL 3 eggs combined, e.g., ~215-240 kcal boiled or ~270-310 kcal scrambled/fried in oil/butter depending on visible preparation).
2. Account for visible preparation method (boiled, steamed, pan-fried, deep-fried, curried, grilled, raw) and cooking fats/sauces when estimating calories and macros.
3. "carbs" MUST be total dietary carbohydrates and ALWAYS >= "fiber" (pure meats, eggs, oils, mayo, butter have 0g fiber; vegetables, legumes, grains have realistic USDA/ICMR fiber). Keep calories aligned with Atwater macros (calories ≈ protein×4 + carbs×4 + fat×9) and totalCalories/totalProtein/totalCarbs/totalFat/totalFiber equal to the sum of items.

Return ONLY valid JSON matching this exact schema:
{
  "mealName": "string",
  "items": [
    {
      "name": "string (concise dish/ingredient name)",
      "quantity": number,
      "unit": "string (e.g. eggs, g, ml, cup, pieces, slice)",
      "portion": "string (e.g. 3 large boiled eggs ~150g)",
      "cookingMethod": "string (e.g. boiled, grilled, pan-fried, steamed)",
      "calories": number,
      "protein": number,
      "carbs": number,
      "fat": number,
      "fiber": number
    }
  ],
  "totalCalories": number,
  "totalProtein": number,
  "totalCarbs": number,
  "totalFat": number,
  "totalFiber": number,
  "healthScore": number (1-100),
  "tags": ["string"],
  "nutritionInsights": "string (1 concise sentence, under 25 words)"
}`;

    const raw = await runAICompletion({
      messages: [{ role: 'user', content: prompt }],
      image: { base64: cleanBase64, mimeType: safeMimeType },
      temperature: 0.2,
      jsonMode: true,
      maxTokens: 500
    });

    const parsed = parseJsonResponse<RawScanPayload>(raw);
    const rawItems = Array.isArray(parsed.items) ? (parsed.items as RawScanItem[]) : [];

    const normalizedItems = rawItems
      .map((item) => {
        const name = typeof item?.name === 'string' && item.name.trim() ? item.name.trim() : 'Detected item';
        const quantity = Math.max(0.1, Number(toNonNegativeNumber(item?.quantity, 1).toFixed(2)));
        const unit = typeof item?.unit === 'string' && item.unit.trim() ? item.unit.trim() : 'serving';
        const cookingMethod =
          typeof item?.cookingMethod === 'string' && item.cookingMethod.trim()
            ? item.cookingMethod.trim()
            : '';
        const portion =
          typeof item?.portion === 'string' && item.portion.trim()
            ? item.portion.trim()
            : `${quantity} ${unit}`;

        const protein = Number(toNonNegativeNumber(item?.protein, 0).toFixed(1));
        const rawCarbs = Number(toNonNegativeNumber(item?.carbs, 0).toFixed(1));
        const fiber = Number(toNonNegativeNumber(item?.fiber, 0).toFixed(1));
        const carbs = Number(Math.max(rawCarbs, fiber).toFixed(1));
        const fat = Number(toNonNegativeNumber(item?.fat, 0).toFixed(1));
        const rawCalories = Math.round(toNonNegativeNumber(item?.calories, 0));
        const atwaterKcal = protein * 4 + Math.max(0, carbs - fiber) * 4 + fiber * 2 + fat * 9;
        const calories =
          rawCalories === 0 && atwaterKcal > 5
            ? Math.round(atwaterKcal)
            : atwaterKcal > 20 && rawCalories > 20 && Math.abs(rawCalories - atwaterKcal) > Math.max(40, atwaterKcal * 0.25)
              ? Math.round(atwaterKcal)
              : rawCalories;

        return {
          name,
          quantity,
          unit,
          portion,
          ...(cookingMethod ? { cookingMethod } : {}),
          calories,
          protein,
          carbs,
          fat,
          fiber
        };
      })
      .filter((item) => item.name.length > 0);

    if (normalizedItems.length === 0) {
      throw new HttpStatusError(
        422,
        'Could not identify clear food items in this photo. Please add brief Meal Notes or upload a clearer photo.'
      );
    }

    const totalCalories = Math.round(
      normalizedItems.reduce((sum, i) => sum + i.calories, 0) ||
        toNonNegativeNumber(parsed.totalCalories, 0)
    );
    const totalProtein = Number(
      (
        normalizedItems.reduce((sum, i) => sum + i.protein, 0) ||
        toNonNegativeNumber(parsed.totalProtein, 0)
      ).toFixed(1)
    );
    const totalCarbs = Number(
      (
        normalizedItems.reduce((sum, i) => sum + i.carbs, 0) ||
        toNonNegativeNumber(parsed.totalCarbs, 0)
      ).toFixed(1)
    );
    const totalFat = Number(
      (
        normalizedItems.reduce((sum, i) => sum + i.fat, 0) ||
        toNonNegativeNumber(parsed.totalFat, 0)
      ).toFixed(1)
    );
    const totalFiber = Number(
      (
        normalizedItems.reduce((sum, i) => sum + i.fiber, 0) ||
        toNonNegativeNumber(parsed.totalFiber, 0)
      ).toFixed(1)
    );

    const healthScore = Math.min(100, Math.max(1, Math.round(toNonNegativeNumber(parsed.healthScore, 70))));
    const tags = Array.isArray(parsed.tags)
      ? parsed.tags.filter((t): t is string => typeof t === 'string' && t.trim().length > 0).slice(0, 6)
      : [];

    res.json({
      mealName:
        typeof parsed.mealName === 'string' && parsed.mealName.trim()
          ? parsed.mealName.trim()
          : 'Analyzed Meal',
      items: normalizedItems,
      totalCalories,
      totalProtein,
      totalCarbs,
      totalFat,
      totalFiber,
      healthScore,
      tags,
      nutritionInsights:
        typeof parsed.nutritionInsights === 'string' ? parsed.nutritionInsights.trim() : ''
    });
  } catch (err) {
    const normalized = normalizeAIError(err);
    console.error(`[NutriPulse API] /api/analyze-meal error (${normalized.status}): ${normalized.message}`);
    res.status(normalized.status).json({ error: normalized.message });
  }
});

app.post('/api/generate-meal-plan', async (req: Request, res: Response) => {
  try {
    const { profile = {} } = req.body || {};
    const allergies = Array.isArray(profile.allergiesList) && profile.allergiesList.length > 0
      ? profile.allergiesList.join(', ')
      : profile.allergies || 'None';

    const prompt = `Generate a personalized 7-day meal prep plan for this user.
- Dietary preference: ${profile.dietaryPreference || 'balanced'} (STRICTLY adhere to this)
- STRICT ALLERGENS TO EXCLUDE COMPLETELY: ${allergies}
- Dislikes: ${profile.foodDislikes || 'None'}
- Cuisine style: ${profile.cuisinePreference || 'Global / Balanced'}
- Max cooking time per meal: ${profile.cookingTimeMinutes || 30} minutes
- Meals per day: ${profile.mealsPerDay || 4}
- Daily targets: ${profile.targetCalories || 2200} kcal, ${profile.proteinGrams || 160}g protein, ${profile.carbsGrams || 220}g carbs, ${profile.fatGrams || 65}g fat, ${profile.fiberGrams || 30}g fiber
- Keep descriptions concise (under 10 words), max 4 ingredients per meal, 3 batchPrepTips, and 3 items per grocery category so JSON stays compact.

Return ONLY valid JSON matching:
{
  "id": "string",
  "generatedAt": "ISO timestamp",
  "dietaryMode": "string",
  "dailyTargetCalories": number,
  "days": [
    {
      "day": "Monday",
      "totalCalories": number,
      "totalProtein": number,
      "totalCarbs": number,
      "totalFat": number,
      "meals": [
        {
          "id": "string",
          "type": "breakfast" | "lunch" | "dinner" | "snack",
          "name": "string",
          "description": "string",
          "prepTimeMinutes": number,
          "calories": number,
          "protein": number,
          "carbs": number,
          "fat": number,
          "fiber": number,
          "ingredients": ["string"]
        }
      ]
    }
  ],
  "batchPrepTips": ["string"],
  "groceryList": [
    {
      "category": "Produce" | "Proteins" | "Pantry & Grains" | "Dairy & Alternatives" | "Spices & Oils",
      "items": [
        { "name": "string", "quantity": "string", "checked": false }
      ]
    }
  ]
}`;

    const raw = await runAICompletion({
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.5,
      jsonMode: true,
      maxTokens: 8192
    });

    const parsed = parseJsonResponse(raw);
    res.json(parsed);
  } catch (err) {
    const normalized = normalizeAIError(err);
    console.error(`[NutriPulse API] /api/generate-meal-plan error (${normalized.status}): ${normalized.message}`);
    res.status(normalized.status).json({ error: normalized.message });
  }
});

app.post('/api/generate-workout-plan', async (req: Request, res: Response) => {
  try {
    const { profile = {} } = req.body || {};
    const prompt = `Generate a personalized 7-day workout split (including active recovery/rest days) for this user:
- Goal: ${profile.goal || 'recomp'}
- Experience Level: ${profile.experienceLevel || 'intermediate'}
- Equipment Available: ${profile.equipment || 'full_gym'}
- Training Days / Schedule: ${profile.trainingSchedule || '4-5 days/week'}
- Age / BMI: ${profile.age || 28} / ${profile.bmi || 24}

Return ONLY valid JSON matching:
{
  "id": "string",
  "generatedAt": "ISO timestamp",
  "splitName": "string",
  "days": [
    {
      "day": "Monday",
      "focus": "string",
      "isRestDay": boolean,
      "durationMinutes": number,
      "estimatedCaloriesBurned": number,
      "exercises": [
        {
          "id": "string",
          "name": "string",
          "sets": number,
          "reps": "string",
          "restSeconds": number,
          "notes": "string",
          "completedSets": 0
        }
      ]
    }
  ]
}`;

    const raw = await runAICompletion({
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.5,
      jsonMode: true,
      maxTokens: 5000
    });

    const parsed = parseJsonResponse(raw);
    res.json(parsed);
  } catch (err) {
    const normalized = normalizeAIError(err);
    console.error(`[NutriPulse API] /api/generate-workout-plan error (${normalized.status}): ${normalized.message}`);
    res.status(normalized.status).json({ error: normalized.message });
  }
});

// Google OAuth 2.0 endpoints
app.get('/api/auth/me', (req: Request, res: Response) => {
  const cookies = parseCookies(req);
  const user = verifySessionToken(cookies[SESSION_COOKIE_NAME]);
  const oauth = getGoogleOAuthConfig(req);
  res.json({
    authenticated: Boolean(user),
    googleOAuthConfigured: Boolean(oauth),
    user
  });
});

app.get('/api/auth/google', (req: Request, res: Response) => {
  const oauth = getGoogleOAuthConfig(req);
  if (!oauth) {
    res.status(503).send('Google OAuth is not configured on the server.');
    return;
  }

  const state = crypto.randomBytes(16).toString('hex');
  res.cookie(OAUTH_STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttpsRequest(req),
    maxAge: 10 * 60 * 1000
  });

  const params = new URLSearchParams({
    client_id: oauth.clientId,
    redirect_uri: oauth.redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    access_type: 'online',
    prompt: 'select_account',
    state
  });

  res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
});

app.get('/api/auth/google/callback', async (req: Request, res: Response) => {
  const oauth = getGoogleOAuthConfig(req);
  if (!oauth) {
    res.redirect('/?auth_error=oauth_not_configured');
    return;
  }

  const { code, state, error } = req.query;
  const cookies = parseCookies(req);

  if (error || typeof code !== 'string') {
    res.redirect(`/?auth_error=${encodeURIComponent(String(error || 'missing_code'))}`);
    return;
  }

  if (!state || state !== cookies[OAUTH_STATE_COOKIE]) {
    res.redirect('/?auth_error=invalid_state');
    return;
  }

  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: oauth.clientId,
        client_secret: oauth.clientSecret,
        redirect_uri: oauth.redirectUri,
        grant_type: 'authorization_code'
      }).toString()
    });

    const tokenData = (await tokenRes.json()) as {
      access_token?: string;
      error?: string;
      error_description?: string;
    };

    if (!tokenRes.ok || !tokenData.access_token) {
      res.redirect(
        `/?auth_error=${encodeURIComponent(tokenData.error_description || tokenData.error || 'token_exchange_failed')}`
      );
      return;
    }

    const userRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` }
    });

    const profile = (await userRes.json()) as {
      sub?: string;
      name?: string;
      email?: string;
      picture?: string;
    };

    if (!userRes.ok || !profile.sub || !profile.email) {
      res.redirect('/?auth_error=userinfo_failed');
      return;
    }

    const sessionToken = signSessionToken({
      uid: `google:${profile.sub}`,
      displayName: profile.name || profile.email.split('@')[0],
      email: profile.email,
      photoURL: profile.picture
    });

    res.clearCookie(OAUTH_STATE_COOKIE);
    res.cookie(SESSION_COOKIE_NAME, sessionToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isHttpsRequest(req),
      maxAge: 7 * 24 * 60 * 60 * 1000
    });
    res.redirect('/');
  } catch {
    res.redirect('/?auth_error=oauth_callback_exception');
  }
});

app.post('/api/auth/logout', (_req: Request, res: Response) => {
  res.clearCookie(SESSION_COOKIE_NAME);
  res.json({ ok: true });
});

export default app;
