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

app.use(express.json({ limit: '15mb' }));

// CORS headers for PWA manifests, icons, and Capacitor Android app requests
app.use((req, res, next) => {
  const origin = req.headers.origin;
  const allowedOrigins = new Set([
    'http://localhost',
    'https://localhost',
    'capacitor://localhost',
    'http://localhost:3000',
    'http://127.0.0.1:3000'
  ]);

  if (origin && allowedOrigins.has(origin)) {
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

function getGenAIClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'YOUR_GEMINI_API_KEY') {
    return null;
  }
  const useVertex = process.env.GOOGLE_GENAI_USE_VERTEXAI === 'true';
  return new GoogleGenAI(useVertex ? { apiKey, vertexai: true } : { apiKey });
}

function getOpenAICompatConfig(): { baseUrl: string; apiKey: string } | null {
  const baseUrl = process.env.LLM_BASE_URL?.trim().replace(/\/+$/, '');
  const apiKey = process.env.LLM_API_KEY?.trim();
  if (!baseUrl || !apiKey) return null;
  return { baseUrl, apiKey };
}

async function resolveOpenAIModel(baseUrl: string, apiKey: string): Promise<string> {
  const explicit = process.env.LLM_MODEL?.trim();
  if (explicit) return explicit;
  if (cachedOpenAIModel) return cachedOpenAIModel;

  try {
    const res = await fetch(`${baseUrl}/models`, {
      headers: { Authorization: `Bearer ${apiKey}` }
    });
    if (res.ok) {
      const data = (await res.json()) as { data?: Array<{ id?: string }> };
      const firstId = data?.data?.[0]?.id?.trim();
      if (firstId) {
        cachedOpenAIModel = firstId;
        return firstId;
      }
    }
  } catch {
    // Fall back to default model identifier if /models listing isn't supported
  }
  return 'default';
}

function parseJsonResponse<T>(raw: string): T {
  const cleaned = raw
    .trim()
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
    throw new Error('AI returned invalid JSON.');
  }
}

interface AICompletionInput {
  systemInstruction?: string;
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  image?: { base64: string; mimeType: string };
  temperature?: number;
  jsonMode?: boolean;
}

class HttpStatusError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function normalizeGeminiError(err: unknown): HttpStatusError {
  if (err instanceof HttpStatusError) {
    return err;
  }
  let status = extractHttpStatus(err);
  let message = err instanceof Error ? err.message : 'AI inference failed.';

  if (message.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(message) as {
        error?: { code?: number; message?: string };
      };
      if (typeof parsed?.error?.code === 'number' && status === 500) {
        status = parsed.error.code;
      }
      if (typeof parsed?.error?.message === 'string' && parsed.error.message.trim()) {
        message = parsed.error.message.trim();
      }
    } catch {
      // Keep original message if not valid JSON
    }
  }

  return new HttpStatusError(status, message);
}

async function runAICompletion(input: AICompletionInput): Promise<string> {
  const configuredModel = process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash';
  const openAIConfig = getOpenAICompatConfig();
  if (openAIConfig) {
    const { baseUrl, apiKey } = openAIConfig;
    const model = await resolveOpenAIModel(baseUrl, apiKey);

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

    const executeChat = async (withResponseFormat: boolean) => {
      const body: Record<string, unknown> = {
        model,
        messages: openAIMessages,
        temperature: input.temperature ?? 0.7
      };
      if (withResponseFormat) {
        body.response_format = { type: 'json_object' };
      }

      return fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`
        },
        body: JSON.stringify(body)
      });
    };

    let response = await executeChat(Boolean(input.jsonMode));
    if (!response.ok && input.jsonMode && response.status === 400) {
      response = await executeChat(false);
    }

    const payload = (await response.json().catch(() => ({}))) as {
      error?: { message?: string } | string;
      choices?: Array<{ message?: { content?: string } }>;
    };

    if (!response.ok) {
      const errMsg =
        typeof payload?.error === 'string'
          ? payload.error
          : payload?.error?.message || `LLM provider failed (${response.status})`;
      throw new HttpStatusError(response.status, errMsg);
    }

    const text = payload?.choices?.[0]?.message?.content?.trim();
    if (!text) {
      throw new HttpStatusError(500, 'AI provider returned an empty response.');
    }
    return text;
  }

  const ai = getGenAIClient();
  if (!ai) {
    throw new HttpStatusError(
      503,
      'No AI provider configured. Set LLM_BASE_URL + LLM_API_KEY or GEMINI_API_KEY in .env.'
    );
  }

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
      const normalized = normalizeGeminiError(err);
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
    'Always ground advice in standard nutrition science (Mifflin-St Jeor, USDA FoodData Central, WHO BMI ranges).',
    'Include a brief reminder when appropriate that you provide educational guidance, not licensed medical diagnosis.',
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
    'Keep answers practical, structured with bullet points when helpful, and tailored to the user targets above.'
  ].join('\n');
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
      res.status(400).json({ error: 'No valid messages provided.' });
      return;
    }

    const reply = await runAICompletion({
      systemInstruction: buildCoachSystemInstruction(profile),
      messages: validMessages,
      temperature: 0.7
    });

    res.json({
      reply,
      conversationId,
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    const status = extractHttpStatus(err);
    const message = err instanceof Error ? err.message : 'AI chat inference failed.';
    res.status(status).json({ error: message });
  }
});

app.post('/api/analyze-meal', async (req: Request, res: Response) => {
  try {
    const { imageBase64, mimeType = 'image/jpeg', notes = '' } = req.body || {};
    if (!imageBase64 || typeof imageBase64 !== 'string') {
      res.status(400).json({ error: 'imageBase64 is required.' });
      return;
    }

    const cleanBase64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;

    const prompt = `Analyze this meal photo as a clinical nutritionist. ${notes ? `User notes: "${notes}".` : ''}
Return ONLY valid JSON matching this exact schema:
{
  "mealName": "string",
  "items": [
    {
      "name": "string",
      "portion": "string (e.g. 150g / 1 cup)",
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
  "nutritionInsights": "string (concise actionable insight)"
}`;

    const raw = await runAICompletion({
      messages: [{ role: 'user', content: prompt }],
      image: { base64: cleanBase64, mimeType },
      temperature: 0.3,
      jsonMode: true
    });

    const parsed = parseJsonResponse(raw);
    res.json(parsed);
  } catch (err) {
    const status = extractHttpStatus(err);
    const message = err instanceof Error ? err.message : 'Meal photo analysis failed.';
    res.status(status).json({ error: message });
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
      temperature: 0.6,
      jsonMode: true
    });

    const parsed = parseJsonResponse(raw);
    res.json(parsed);
  } catch (err) {
    const status = extractHttpStatus(err);
    const message = err instanceof Error ? err.message : 'Meal plan generation failed.';
    res.status(status).json({ error: message });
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
      jsonMode: true
    });

    const parsed = parseJsonResponse(raw);
    res.json(parsed);
  } catch (err) {
    const status = extractHttpStatus(err);
    const message = err instanceof Error ? err.message : 'Workout plan generation failed.';
    res.status(status).json({ error: message });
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
