/**
 * Gemini adapter for the text humanizer / style rewriter.
 *
 * Makes exactly ONE call to `genAI.models.generateContent` per humanization
 * (Free Tier quota protection) using Structured Output, then computes
 * before/after deterministic stats and fact-preservation warnings locally
 * (zero extra LLM cost).
 */
import 'server-only';
import { env } from '@/config/env';
import { findMissingFacts } from '@/lib/fact-checker';
import { genAI } from '@/lib/gemini';
import { computeTextStats } from '@/lib/text-stats';
import { geminiHumanizeOutputSchema } from '../schemas/humanizer-schema';
import type {
  HumanizeOptions,
  HumanizerChange,
  HumanizerIntensity,
  HumanizerTone,
} from '../types/humanizer.types';

/** Normalized input handed to the humanizer service. */
export interface HumanizerInput {
  /** Extracted, normalized text to rewrite. */
  text: string;
  /** Rewrite options (language, tone, intensity, preserveFacts). */
  options: HumanizeOptions;
  /** Optional excerpts the user wants extra attention on (e.g. flagged paragraphs). */
  focusExcerpts?: string[];
}

/** Result of a single humanization pass. */
export interface HumanizerOutput {
  /** The rewritten text. */
  rewrittenText: string;
  /** Style changes applied by the model. */
  changes: HumanizerChange[];
  /** Deterministic stats of the original text. */
  beforeStats: ReturnType<typeof computeTextStats>;
  /** Deterministic stats of the rewritten text. */
  afterStats: ReturnType<typeof computeTextStats>;
  /** Fact-preservation warnings (missing numbers, years, %, URLs). */
  warnings: string[];
}

const TONE_DESCRIPTIONS: Record<HumanizerTone, string> = {
  casual: 'Relaxed, conversational register — like explaining to a friend. Contractions and informal phrasing are welcome.',
  'semi-formal': 'Balanced professional register — clear and polished, but still natural and personal. No stiff corporate phrasing.',
  'formal-natural': 'Formal register that still reads like a human wrote it — precise and respectful, without robotic or bureaucratic phrasing.',
};

const INTENSITY_DESCRIPTIONS: Record<HumanizerIntensity, string> = {
  light: 'Make only subtle adjustments: smooth out the most formulaic phrases and slightly vary sentence rhythm. Keep the original structure and most wording intact.',
  medium: 'Rewrite at the sentence level: vary rhythm, replace clichés, and rephrase formulaic passages while keeping the same paragraph structure and all facts.',
  strong: 'Transform the text substantially: restructure sentences and paragraphs for a natural human flow, while strictly preserving every fact, name, number, quote, and technical term.',
};

const HUMANIZER_SYSTEM_PROMPT = `You are an expert writing coach and style rewriter.
Rewrite the provided text so it reads as natural, human-written prose while preserving its core meaning and all facts.

STRICT STYLE RULES:
1. Vary sentence rhythm: mix short, punchy sentences with longer, flowing ones. Avoid uniform sentence lengths.
2. NEVER use formulaic transitions or filler phrases, in any language. Examples to avoid:
   - Indonesian: "secara keseluruhan", "penting untuk dicatat", "di sisi lain", "perlu diketahui", "dalam hal ini", "dapat disimpulkan", "tak dapat dipungkiri", "saat ini", "seiring berjalannya waktu".
   - English: "in conclusion", "it is important to note", "on the other hand", "furthermore", "moreover", "additionally", "in today's world", "delve into", "leverage", "tapestry", "navigate the complexities".
3. Lock the requested register exactly — do not drift toward a more formal or more casual tone than specified.
4. NEVER invent facts. Never alter names, numbers, dates, percentages, quotes, or technical terms.
5. Prefer concrete, specific wording over generic hedging. Use active voice where natural.
6. Keep the output in the requested language.
7. Preserve the original meaning completely — do not add opinions, do not remove information.

Respond with JSON only:
- "rewrittenText": the full rewritten text (same paragraph structure unless intensity is "strong").
- "changes": 3–6 short entries describing what you changed; each has a "type" (e.g. "rhythm", "vocabulary", "transitions", "structure") and a one-sentence "description".`;

/** JSON Schema sent to Gemini via `responseJsonSchema` (Structured Output). */
const RESPONSE_JSON_SCHEMA = {
  type: 'object',
  properties: {
    rewrittenText: {
      type: 'string',
      description: 'The full rewritten text in the requested language.',
    },
    changes: {
      type: 'array',
      description: '3–6 short entries describing the style changes applied.',
      items: {
        type: 'object',
        properties: {
          type: { type: 'string', description: 'Change category (e.g. rhythm, vocabulary).' },
          description: { type: 'string', description: 'One-sentence description of the change.' },
        },
        required: ['type', 'description'],
      },
    },
  },
  required: ['rewrittenText', 'changes'],
} as const;

/** Build the user prompt with locked tone/intensity rules and focus excerpts. */
function buildPrompt(input: HumanizerInput): string {
  const lines = [
    HUMANIZER_SYSTEM_PROMPT,
    '',
    'REWRITE SETTINGS:',
    `- Language: ${input.options.language === 'id' ? 'Indonesian (Bahasa Indonesia)' : 'English'}`,
    `- Tone: ${input.options.tone} — ${TONE_DESCRIPTIONS[input.options.tone]}`,
    `- Intensity: ${input.options.intensity} — ${INTENSITY_DESCRIPTIONS[input.options.intensity]}`,
    `- Preserve facts: ${input.options.preserveFacts ? 'YES — every number, year, percentage, URL, name, and quote must remain' : 'Still preserve all facts; this flag only relaxes stylistic strictness.'}`,
  ];

  if (input.focusExcerpts && input.focusExcerpts.length > 0) {
    lines.push(
      '',
      'FOCUS EXCERPTS (these passages were flagged as AI-like — pay extra attention to them):',
      ...input.focusExcerpts.map((excerpt) => `- "${excerpt}"`),
    );
  }

  lines.push('', 'TEXT TO REWRITE:', input.text);

  return lines.join('\n');
}

/**
 * Run a single Gemini humanization pass with Structured Output, then compute
 * before/after stats and fact-preservation warnings locally.
 *
 * Throws on empty/invalid model responses; Gemini HTTP errors (429/503)
 * propagate to the route handler for mapping.
 */
export async function humanizeWithGemini(input: HumanizerInput): Promise<HumanizerOutput> {
  const response = await genAI.models.generateContent({
    model: env.GEMINI_HUMANIZE_MODEL,
    contents: buildPrompt(input),
    config: {
      responseMimeType: 'application/json',
      responseJsonSchema: RESPONSE_JSON_SCHEMA,
      temperature: 0.7,
    },
  });

  const raw = response.text;
  if (!raw || raw.trim().length === 0) {
    throw new Error('Gemini returned an empty humanization response.');
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(raw);
  } catch {
    throw new Error('Gemini returned malformed JSON for the humanization output.');
  }

  const output = geminiHumanizeOutputSchema.parse(parsedJson);
  const rewrittenText = output.rewrittenText.trim();

  const beforeStats = computeTextStats(input.text);
  const afterStats = computeTextStats(rewrittenText);
  const warnings = findMissingFacts(input.text, rewrittenText);

  return {
    rewrittenText,
    changes: output.changes,
    beforeStats,
    afterStats,
    warnings,
  };
}
