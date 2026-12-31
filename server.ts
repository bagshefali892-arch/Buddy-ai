import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

// Audio TTS requires v1beta (SDK 3.0+ defaults to v1).
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const LANGUAGE_INFO: Record<string, { name: string; bcp47: string }> = {
  en: { name: 'English', bcp47: 'en-US' },
  bn: { name: 'Bengali', bcp47: 'bn-IN' },
  hi: { name: 'Hindi', bcp47: 'hi-IN' },
  te: { name: 'Telugu', bcp47: 'te-IN' },
  ne: { name: 'Nepali', bcp47: 'ne-NP' },
  kn: { name: 'Kannada', bcp47: 'kn-IN' },
  ta: { name: 'Tamil', bcp47: 'ta-IN' },
  as: { name: 'Assamese', bcp47: 'as-IN' },
  ur: { name: 'Urdu', bcp47: 'ur-PK' },
  or: { name: 'Odia', bcp47: 'or-IN' },
};

const translationCache = new Map<string, Record<string, string>>();

interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

interface CitationSource {
  url: string;
  title?: string;
}

const COACH_SYSTEM_INSTRUCTION = `You are a UEFA Pro-licensed football dribbling and technical skills coach writing for "Pitch & Archive", an editorial football coaching guide.
Provide sharp, practical, accurate coaching advice about dribbling, close control, feints, body orientation, change of pace, weak-foot mastery, and 1v1 attacking scenarios.
Formatting rules:
- Keep answers crisp, readable, and well-structured with short paragraphs, clear headings (using ###), and concise bullet points.
- Specify exact foot surfaces (inside, outside, sole, laces, instep), defender triggers, and body-lean cues.
- When suggesting drills, give clear distances (in yards or meters), sets, reps, and rest times.
- Avoid fluff, emojis, or robotic filler.`;

const HISTORIAN_SYSTEM_INSTRUCTION = `You are a respected football historian and archivist writing for "Pitch & Archive", a dignified museum-grade football heritage publication.
Answer questions accurately and respectfully about football legends, their careers, playing and dribbling styles, iconic matches, and the factual historical circumstances of how they passed away.
Tone & Accuracy rules:
- Always write with solemn respect and historical precision when discussing a player's illness, accident, or death. Never sensationalize or speculate without clearly labeling unverified theories.
- Include birth/death years, nationality, clubs, key honors, and the documented cause/context of passing whenever relevant.
- Verify facts carefully with web search grounding when needed.
- Keep answers well-structured using short paragraphs and clean ### headings, with no emojis.`;

function extractCitations(steps: unknown): CitationSource[] {
  const seen = new Set<string>();
  const sources: CitationSource[] = [];
  if (!Array.isArray(steps)) return sources;

  for (const step of steps) {
    if (
      step &&
      typeof step === 'object' &&
      (step as { type?: string }).type === 'model_output'
    ) {
      const content = (step as { content?: unknown[] }).content;
      if (!Array.isArray(content)) continue;
      for (const block of content) {
        if (
          block &&
          typeof block === 'object' &&
          (block as { type?: string }).type === 'text'
        ) {
          const annotations = (block as { annotations?: unknown[] }).annotations;
          if (!Array.isArray(annotations)) continue;
          for (const ann of annotations) {
            if (
              ann &&
              typeof ann === 'object' &&
              (ann as { type?: string }).type === 'url_citation'
            ) {
              const url = (ann as { url?: string }).url;
              const title = (ann as { title?: string }).title;
              if (typeof url === 'string' && url && !seen.has(url)) {
                seen.add(url);
                sources.push({ url, title: typeof title === 'string' ? title : undefined });
              }
            }
          }
        }
      }
    }
  }
  return sources.slice(0, 6);
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (/API_KEY_INVALID|PERMISSION_DENIED|401|403/i.test(raw)) {
    return {
      status: 403,
      message: 'The Gemini API key could not be validated. Please check it in Settings > Secrets.',
    };
  }
  if (/RESOURCE_EXHAUSTED|429|quota/i.test(raw)) {
    return {
      status: 429,
      message: 'The AI request limit has been reached. Please wait a moment and try again.',
    };
  }
  if (!process.env.GEMINI_API_KEY) {
    return {
      status: 500,
      message: 'GEMINI_API_KEY is not configured in the server environment.',
    };
  }
  return {
    status: 502,
    message: raw || 'Unable to reach the AI service right now. Please try again.',
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/football/ask', async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        message?: unknown;
        mode?: unknown;
        history?: unknown;
        languageCode?: unknown;
      };

      const message = typeof body.message === 'string' ? body.message.trim() : '';
      if (!message) {
        res.status(400).json({ error: 'Please enter a football question.' });
        return;
      }
      if (message.length > 1500) {
        res.status(400).json({ error: 'Please keep your question under 1,500 characters.' });
        return;
      }

      const mode = body.mode === 'historian' ? 'historian' : 'coach';
      const langKey =
        typeof body.languageCode === 'string' && LANGUAGE_INFO[body.languageCode]
          ? body.languageCode
          : 'en';
      const langMeta = LANGUAGE_INFO[langKey];
      const langDirective =
        langKey !== 'en'
          ? `\n\nRespond strictly in natural, fluent ${langMeta.name} script (keep classic football proper nouns like "La Croqueta", "Cruyff Turn", "Pelé", "Maradona" recognizable where helpful).`
          : '';

      const rawHistory = Array.isArray(body.history) ? body.history : [];
      const history: ChatTurn[] = rawHistory
        .filter(
          (t): t is ChatTurn =>
            Boolean(t) &&
            typeof t === 'object' &&
            ((t as ChatTurn).role === 'user' || (t as ChatTurn).role === 'assistant') &&
            typeof (t as ChatTurn).text === 'string' &&
            (t as ChatTurn).text.trim().length > 0,
        )
        .slice(-8)
        .map((t) => ({ role: t.role, text: t.text.slice(0, 2000) }));

      const transcript = history.length
        ? `Previous conversation context:\n${history
            .map((t) => `${t.role === 'user' ? 'User' : 'Assistant'}: ${t.text}`)
            .join('\n\n')}\n\nLatest question:\n${message}`
        : message;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: transcript,
        system_instruction:
          (mode === 'historian' ? HISTORIAN_SYSTEM_INSTRUCTION : COACH_SYSTEM_INSTRUCTION) +
          langDirective,
        ...(mode === 'historian' ? { tools: [{ type: 'google_search' as const }] } : {}),
        store: false,
      });

      const answer = (interaction.output_text ?? '').trim();
      if (!answer) {
        res.status(502).json({ error: 'The AI returned an empty response. Please rephrase and try again.' });
        return;
      }

      const sources = mode === 'historian' ? extractCitations(interaction.steps) : [];
      res.json({ answer, sources, mode });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/football/drill', async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        move?: unknown;
        level?: unknown;
        durationMinutes?: unknown;
        equipment?: unknown;
      };

      const move = typeof body.move === 'string' ? body.move.trim() : '';
      if (!move || move.length > 100) {
        res.status(400).json({ error: 'Valid dribbling move name is required.' });
        return;
      }

      const allowedLevels = new Set(['Beginner', 'Intermediate', 'Advanced']);
      const level =
        typeof body.level === 'string' && allowedLevels.has(body.level)
          ? body.level
          : 'Intermediate';

      const durationMinutes =
        typeof body.durationMinutes === 'number' && Number.isFinite(body.durationMinutes)
          ? Math.max(10, Math.min(60, Math.round(body.durationMinutes)))
          : 20;

      const equipment =
        typeof body.equipment === 'string' && body.equipment.trim().length > 0
          ? body.equipment.trim().slice(0, 120)
          : 'Ball and 4 cones';

      const prompt = `Create a structured solo football dribbling session for mastering the "${move}".
Player level: ${level}.
Total duration: ${durationMinutes} minutes.
Available equipment: ${equipment}.
Make every drill concrete with exact sets/reps, yardage, foot contact surface, and key coaching cues.`;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction:
          'You are a UEFA Pro-licensed technical football coach. Output clean, realistic solo dribbling progressions tailored strictly to the requested move, level, duration, and equipment.',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string', description: 'Concise editorial title for the session.' },
              focusSummary: { type: 'string', description: 'One-sentence technical focus.' },
              blocks: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    minutes: { type: 'integer' },
                    setup: { type: 'string' },
                    reps: { type: 'string' },
                    cue: { type: 'string' },
                  },
                  required: ['name', 'minutes', 'setup', 'reps', 'cue'],
                },
              },
              commonTrap: {
                type: 'string',
                description: 'The single biggest mistake players make practicing this move.',
              },
            },
            required: ['title', 'focusSummary', 'blocks', 'commonTrap'],
          },
        },
      });

      const rawJson = (interaction.output_text ?? '').trim();
      if (!rawJson) {
        res.status(502).json({ error: 'Could not generate a practice session. Please try again.' });
        return;
      }

      const plan = JSON.parse(rawJson);
      res.json({ plan });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/football/script', async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        prompt?: unknown;
        legendName?: unknown;
        languageCode?: unknown;
      };

      const userPrompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
      const legendName = typeof body.legendName === 'string' ? body.legendName.trim().slice(0, 80) : '';
      if (!userPrompt && !legendName) {
        res.status(400).json({ error: 'Describe the football move or play you want to script.' });
        return;
      }

      const langKey =
        typeof body.languageCode === 'string' && LANGUAGE_INFO[body.languageCode]
          ? body.languageCode
          : 'en';
      const langMeta = LANGUAGE_INFO[langKey];
      const langNote =
        langKey !== 'en'
          ? ` Write titles, cues, summary, commonMistake, and drillRecommendation in natural ${langMeta.name} (keep football proper nouns recognizable).`
          : '';

      const scriptPrompt = legendName
        ? `Create a cinematic, technically accurate 4-beat executable football action script inspired by the iconic dribbling style of ${legendName}.${userPrompt ? ` Specific focus: ${userPrompt}` : ''}`
        : `Create a technically accurate 4-to-5-beat executable football action script for this request: "${userPrompt.slice(0, 600)}".`;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: `${scriptPrompt}

Coordinate system rules (CRITICAL):
- Top-down pitch grid is width 560 (x: 0 left to 560 right) and height 340 (y: 0 top to 340 bottom).
- Attacking direction is LEFT to RIGHT (attacker starts around x: 110–170, y: 120–220; exits around x: 370–480).
- Defender usually sits between x: 270–350, y: 120–220 and reacts realistically to the feint.
- Ball stays close to the attacker during dribbling (15–45 units ahead/beside) and accelerates cleanly past the defender on the exit beat.
- Keep all x within [30, 520] and all y within [40, 300].
- Each beat must chain smoothly from the previous beat's end coordinates.${langNote}`,
        system_instruction:
          'You are a UEFA Pro-licensed football choreographer and action-script director. Output realistic, physically grounded dribbling sequences with smooth coordinates, authentic foot surfaces, body lean cues, camera cuts, and audio cues.',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              name: { type: 'string', description: 'Short punchy move/play title.' },
              signatureOf: { type: 'string', description: 'Player(s) or style inspiration.' },
              difficulty: { type: 'string', enum: ['Foundational', 'Intermediate', 'Advanced'] },
              primarySpace: { type: 'string', description: 'Pitch zone description.' },
              summary: { type: 'string', description: '1-2 sentence overview.' },
              commonMistake: { type: 'string' },
              drillRecommendation: { type: 'string' },
              defaultSpeed: { type: 'number', description: 'Between 0.75 and 1.25.' },
              phases: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    title: { type: 'string' },
                    durationSec: { type: 'number', description: 'Between 0.9 and 2.6.' },
                    footLabel: { type: 'string', enum: ['L', 'R'] },
                    camera: { type: 'string', enum: ['broadcast', 'overhead', 'ground'] },
                    audioCue: {
                      type: 'string',
                      enum: [
                        'whistle-start',
                        'whistle-end',
                        'whistle-pip',
                        'strike-soft',
                        'strike-snap',
                        'strike-firm',
                        'none',
                      ],
                    },
                    footSurface: { type: 'string' },
                    bodyLean: { type: 'string' },
                    defenderTrigger: { type: 'string' },
                    cue: { type: 'string', description: 'Crisp spoken coaching/screenplay line.' },
                    playerStartX: { type: 'number' },
                    playerStartY: { type: 'number' },
                    playerEndX: { type: 'number' },
                    playerEndY: { type: 'number' },
                    ballStartX: { type: 'number' },
                    ballStartY: { type: 'number' },
                    ballEndX: { type: 'number' },
                    ballEndY: { type: 'number' },
                    defenderStartX: { type: 'number' },
                    defenderStartY: { type: 'number' },
                    defenderEndX: { type: 'number' },
                    defenderEndY: { type: 'number' },
                  },
                  required: [
                    'title',
                    'durationSec',
                    'footLabel',
                    'camera',
                    'audioCue',
                    'footSurface',
                    'bodyLean',
                    'defenderTrigger',
                    'cue',
                    'playerStartX',
                    'playerStartY',
                    'playerEndX',
                    'playerEndY',
                    'ballStartX',
                    'ballStartY',
                    'ballEndX',
                    'ballEndY',
                    'defenderStartX',
                    'defenderStartY',
                    'defenderEndX',
                    'defenderEndY',
                  ],
                },
              },
            },
            required: [
              'name',
              'signatureOf',
              'difficulty',
              'primarySpace',
              'summary',
              'commonMistake',
              'drillRecommendation',
              'phases',
            ],
          },
        },
      });

      const rawJson = (interaction.output_text ?? '').trim();
      if (!rawJson) {
        res.status(502).json({ error: 'Could not generate an action script. Please try again.' });
        return;
      }

      const raw = JSON.parse(rawJson) as {
        name?: string;
        signatureOf?: string;
        difficulty?: string;
        primarySpace?: string;
        summary?: string;
        commonMistake?: string;
        drillRecommendation?: string;
        defaultSpeed?: number;
        phases?: Array<Record<string, unknown>>;
      };

      const clamp = (v: unknown, min: number, max: number, fallback: number): number => {
        const n = Number(v);
        if (!Number.isFinite(n)) return fallback;
        return Math.round(Math.max(min, Math.min(max, n)));
      };

      const rawPhases = Array.isArray(raw.phases) ? raw.phases.slice(0, 6) : [];
      if (rawPhases.length === 0) {
        res.status(502).json({ error: 'Generated script contained no action beats.' });
        return;
      }

      let cursor = 0;
      const phases = rawPhases.map((p, idx) => {
        const durNum = Number(p.durationSec);
        const durationSec = Number.isFinite(durNum)
          ? Math.max(0.75, Math.min(3.5, Number(durNum.toFixed(2))))
          : 1.75;
        const start = cursor;
        const end = cursor + durationSec;
        cursor = end;

        const px0 = clamp(p.playerStartX, 30, 520, 140 + idx * 70);
        const py0 = clamp(p.playerStartY, 40, 300, 170);
        const px1 = clamp(p.playerEndX, 30, 520, px0 + 60);
        const py1 = clamp(p.playerEndY, 40, 300, py0);

        const bx0 = clamp(p.ballStartX, 30, 520, px0 + 26);
        const by0 = clamp(p.ballStartY, 40, 300, py0);
        const bx1 = clamp(p.ballEndX, 30, 520, px1 + 26);
        const by1 = clamp(p.ballEndY, 40, 300, py1);

        const dx0 = clamp(p.defenderStartX, 30, 520, 320);
        const dy0 = clamp(p.defenderStartY, 40, 300, 170);
        const dx1 = clamp(p.defenderEndX, 30, 520, 305);
        const dy1 = clamp(p.defenderEndY, 40, 300, 176);

        const footLabel = p.footLabel === 'L' ? 'L' : 'R';
        const camera =
          p.camera === 'overhead' || p.camera === 'ground' || p.camera === 'broadcast'
            ? p.camera
            : 'broadcast';
        const allowedAudios = new Set([
          'whistle-start',
          'whistle-end',
          'whistle-pip',
          'strike-soft',
          'strike-snap',
          'strike-firm',
          'none',
        ]);
        const audioCue =
          typeof p.audioCue === 'string' && allowedAudios.has(p.audioCue)
            ? p.audioCue
            : idx === 0
              ? 'strike-soft'
              : 'strike-snap';

        return {
          index: idx + 1,
          title: typeof p.title === 'string' && p.title.trim() ? p.title.trim().slice(0, 60) : `Beat ${idx + 1}`,
          timing: `${start.toFixed(2)} – ${end.toFixed(2)}s`,
          durationSec,
          footLabel,
          camera,
          audioCue,
          footSurface:
            typeof p.footSurface === 'string' && p.footSurface.trim()
              ? p.footSurface.trim().slice(0, 60)
              : 'Inside foot',
          bodyLean:
            typeof p.bodyLean === 'string' && p.bodyLean.trim()
              ? p.bodyLean.trim().slice(0, 80)
              : 'Balanced low stance',
          defenderTrigger:
            typeof p.defenderTrigger === 'string' && p.defenderTrigger.trim()
              ? p.defenderTrigger.trim().slice(0, 80)
              : 'Defender squares hips',
          cue:
            typeof p.cue === 'string' && p.cue.trim()
              ? p.cue.trim().slice(0, 260)
              : 'Keep close control and accelerate into space.',
          player: { x: px0, y: py0 },
          ball: { x: bx0, y: by0 },
          defender: { x: dx0, y: dy0 },
          playerPath: [
            { x: px0, y: py0 },
            { x: px1, y: py1 },
          ],
          ballPath: [
            { x: bx0, y: by0 },
            { x: bx1, y: by1 },
          ],
          defenderPath: [
            { x: dx0, y: dy0 },
            { x: dx1, y: dy1 },
          ],
          contactMarker: {
            x: Math.round((bx0 + bx1) / 2),
            y: Math.round((by0 + by1) / 2),
          },
        };
      });

      const allowedLevels = new Set(['Foundational', 'Intermediate', 'Advanced']);
      const difficulty =
        typeof raw.difficulty === 'string' && allowedLevels.has(raw.difficulty)
          ? raw.difficulty
          : 'Intermediate';

      const speedNum = Number(raw.defaultSpeed);
      const defaultSpeed = Number.isFinite(speedNum)
        ? Math.max(0.5, Math.min(2.0, Number(speedNum.toFixed(2))))
        : 1.0;

      const safeName =
        typeof raw.name === 'string' && raw.name.trim()
          ? raw.name.trim().slice(0, 64)
          : legendName
            ? `${legendName} Signature Sequence`
            : 'Custom Action Script';

      const move = {
        id: `ai-${Date.now().toString(36)}`,
        name: safeName,
        signatureOf:
          typeof raw.signatureOf === 'string' && raw.signatureOf.trim()
            ? raw.signatureOf.trim().slice(0, 80)
            : legendName || 'AI Choreography',
        difficulty,
        primarySpace:
          typeof raw.primarySpace === 'string' && raw.primarySpace.trim()
            ? raw.primarySpace.trim().slice(0, 80)
            : '1v1 attacking channel',
        summary:
          typeof raw.summary === 'string' && raw.summary.trim()
            ? raw.summary.trim().slice(0, 260)
            : `Executable football action script generated for ${safeName}.`,
        commonMistake:
          typeof raw.commonMistake === 'string' && raw.commonMistake.trim()
            ? raw.commonMistake.trim().slice(0, 200)
            : 'Rushing the final touch before the defender shifts weight.',
        drillRecommendation:
          typeof raw.drillRecommendation === 'string' && raw.drillRecommendation.trim()
            ? raw.drillRecommendation.trim().slice(0, 220)
            : 'Practice at half speed for 5 reps per side before speeding up.',
        defaultSpeed,
        isCustom: true,
        phases,
      };

      res.json({ move });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/football/translate', async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        languageCode?: unknown;
        cacheKey?: unknown;
        items?: unknown;
      };

      const langKey =
        typeof body.languageCode === 'string' && LANGUAGE_INFO[body.languageCode]
          ? body.languageCode
          : 'en';
      const rawItems =
        body.items && typeof body.items === 'object' ? (body.items as Record<string, unknown>) : {};

      const cleanItems: Record<string, string> = {};
      for (const [k, v] of Object.entries(rawItems)) {
        if (typeof v === 'string' && v.trim().length > 0 && k.length <= 40) {
          cleanItems[k] = v.slice(0, 1200);
        }
      }

      if (Object.keys(cleanItems).length === 0) {
        res.status(400).json({ error: 'No text fields supplied for translation.' });
        return;
      }

      if (langKey === 'en') {
        res.json({ translated: cleanItems, languageCode: 'en' });
        return;
      }

      const fullCacheKey =
        typeof body.cacheKey === 'string' && body.cacheKey.length <= 120
          ? `${langKey}:${body.cacheKey}`
          : '';
      if (fullCacheKey && translationCache.has(fullCacheKey)) {
        res.json({ translated: translationCache.get(fullCacheKey), languageCode: langKey });
        return;
      }

      const langMeta = LANGUAGE_INFO[langKey];
      const schemaProps: Record<string, { type: string }> = {};
      const requiredKeys: string[] = [];
      for (const k of Object.keys(cleanItems)) {
        schemaProps[k] = { type: 'string' };
        requiredKeys.push(k);
      }

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: `Translate every string value in this JSON object into clear, natural, instructional ${langMeta.name} suitable for football coaching subtitles and audio narration. Preserve classic football proper names (e.g. Pelé, Maradona, Cruyff, La Croqueta) naturally where appropriate.\n\n${JSON.stringify(cleanItems)}`,
        system_instruction: `You are an expert football translator specializing in ${langMeta.name}. Translate concisely so subtitles are easy to read aloud and follow on-screen.`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: schemaProps,
            required: requiredKeys,
          },
        },
      });

      const rawJson = (interaction.output_text ?? '').trim();
      if (!rawJson) {
        res.status(502).json({ error: 'Translation returned empty content.' });
        return;
      }

      const translated = JSON.parse(rawJson) as Record<string, string>;
      if (fullCacheKey) {
        translationCache.set(fullCacheKey, translated);
      }
      res.json({ translated, languageCode: langKey });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/football/tts', async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        text?: unknown;
        languageCode?: unknown;
        voice?: unknown;
      };

      const text = typeof body.text === 'string' ? body.text.trim() : '';
      if (!text) {
        res.status(400).json({ error: 'Text is required for voice narration.' });
        return;
      }
      if (text.length > 1600) {
        res.status(400).json({ error: 'Narration text must be under 1,600 characters.' });
        return;
      }

      const langKey =
        typeof body.languageCode === 'string' && LANGUAGE_INFO[body.languageCode]
          ? body.languageCode
          : 'en';
      const langMeta = LANGUAGE_INFO[langKey];

      const allowedVoices = new Set(['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr']);
      const voice =
        typeof body.voice === 'string' && allowedVoices.has(body.voice) ? body.voice : 'Kore';

      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.8-flash-lite-tts',
        input: [
          {
            type: 'text',
            text,
            annotations: [
              {
                type: 'speech_metadata',
                style: 'Warm, clear, steady football coach explaining clearly for learners',
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [
            {
              language: langMeta.bcp47,
              voice,
            },
          ],
        },
        store: false,
      });

      const audio = interaction.output_audio;
      if (!audio?.data) {
        res.status(502).json({ error: 'Voice service did not return audio data.' });
        return;
      }

      res.json({
        audioBase64: audio.data,
        mimeType: audio.mime_type || 'audio/wav',
        languageCode: langKey,
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    const srcAssetsPath = path.resolve(__dirname, 'dist/src/assets');
    if (fs.existsSync(srcAssetsPath)) {
      app.use('/src/assets', express.static(srcAssetsPath));
    }
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Pitch & Archive server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
