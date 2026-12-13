import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { GoogleGenAI } from '@google/genai';

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

app.use(express.json({ limit: '15mb' }));

// CORS headers for PWA manifests & icons (Bubblewrap / PWABuilder compatibility)
app.use((req, res, next) => {
  if (
    req.path === '/manifest.webmanifest' ||
    req.path === '/manifest.json' ||
    req.path.endsWith('.png') ||
    req.path.endsWith('.svg')
  ) {
    res.setHeader('Access-Control-Allow-Origin', '*');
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
  return new GoogleGenAI({ apiKey });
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
  const ai = getGenAIClient();
  if (!ai) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is missing or unconfigured on the server. Add it to .env to enable AI coaching.'
    });
    return;
  }

  try {
    const { messages = [], profile = {}, conversationId = 'default' } = req.body || {};
    const recentMessages = Array.isArray(messages) ? messages.slice(-12) : [];

    const contents = recentMessages
      .filter((m: { content?: string }) => typeof m?.content === 'string' && m.content.trim().length > 0)
      .map((m: { role?: string; content: string }) => ({
        role: m.role === 'assistant' || m.role === 'model' ? 'model' : 'user',
        parts: [{ text: m.content }]
      }));

    if (contents.length === 0) {
      res.status(400).json({ error: 'No valid messages provided.' });
      return;
    }

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents,
      config: {
        systemInstruction: buildCoachSystemInstruction(profile),
        temperature: 0.7
      }
    });

    const reply = response.text?.trim();
    if (!reply) {
      res.status(500).json({ error: 'AI returned an empty response.' });
      return;
    }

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
  const ai = getGenAIClient();
  if (!ai) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is missing or unconfigured on the server. Add it to .env to enable photo analysis.'
    });
    return;
  }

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

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: [
        {
          role: 'user',
          parts: [
            { inlineData: { data: cleanBase64, mimeType } },
            { text: prompt }
          ]
        }
      ],
      config: {
        responseMimeType: 'application/json',
        temperature: 0.3
      }
    });

    const raw = response.text?.trim();
    if (!raw) {
      res.status(500).json({ error: 'Empty analysis returned from Gemini.' });
      return;
    }

    const parsed = JSON.parse(raw);
    res.json(parsed);
  } catch (err) {
    const status = extractHttpStatus(err);
    const message = err instanceof Error ? err.message : 'Meal photo analysis failed.';
    res.status(status).json({ error: message });
  }
});

app.post('/api/generate-meal-plan', async (req: Request, res: Response) => {
  const ai = getGenAIClient();
  if (!ai) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is missing or unconfigured on the server. Add it to .env to generate AI meal plans.'
    });
    return;
  }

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

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: {
        responseMimeType: 'application/json',
        temperature: 0.6
      }
    });

    const raw = response.text?.trim();
    if (!raw) {
      res.status(500).json({ error: 'Empty meal plan returned from Gemini.' });
      return;
    }

    const parsed = JSON.parse(raw);
    res.json(parsed);
  } catch (err) {
    const status = extractHttpStatus(err);
    const message = err instanceof Error ? err.message : 'Meal plan generation failed.';
    res.status(status).json({ error: message });
  }
});

app.post('/api/generate-workout-plan', async (req: Request, res: Response) => {
  const ai = getGenAIClient();
  if (!ai) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is missing or unconfigured on the server. Add it to .env to generate AI workout plans.'
    });
    return;
  }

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

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: {
        responseMimeType: 'application/json',
        temperature: 0.5
      }
    });

    const raw = response.text?.trim();
    if (!raw) {
      res.status(500).json({ error: 'Empty workout plan returned from Gemini.' });
      return;
    }

    const parsed = JSON.parse(raw);
    res.json(parsed);
  } catch (err) {
    const status = extractHttpStatus(err);
    const message = err instanceof Error ? err.message : 'Workout plan generation failed.';
    res.status(status).json({ error: message });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (isProd) {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NutriPulse AI server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
