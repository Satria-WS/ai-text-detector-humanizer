/**
 * Shared Zod schemas for the text-humanizer feature.
 *
 * Client-safe: no server-only imports. Used by the `/api/humanize` route
 * handler (server) and the client mutation hook / UI components.
 */
import { z } from 'zod';

/** Output language of the rewritten text. */
export const humanizerLanguageSchema = z.enum(['id', 'en']);

/** Target register locked for the rewrite. */
export const humanizerToneSchema = z.enum([
  'casual',
  'semi-formal',
  'formal-natural',
]);

/** How aggressively the style may be transformed. */
export const humanizerIntensitySchema = z.enum([
  'light',
  'medium',
  'strong',
]);

/** Source of the content being humanized. */
export const humanizerInputTypeSchema = z.enum(['TEXT', 'PDF', 'DOCX']);

/** Rewrite options shared by JSON and multipart requests. */
export const humanizeOptionsSchema = z.object({
  language: humanizerLanguageSchema.default('id'),
  tone: humanizerToneSchema.default('semi-formal'),
  intensity: humanizerIntensitySchema.default('medium'),
  preserveFacts: z.boolean().default(true),
});

/** JSON request body for text-based humanization. */
export const humanizeTextInputSchema = z.object({
  text: z.string().trim().min(1, 'Text is required.'),
  options: humanizeOptionsSchema.partial().optional(),
  focusExcerpts: z.array(z.string()).optional(),
});

/** A single style change applied by the humanizer. */
export const humanizerChangeSchema = z.object({
  type: z.string(),
  description: z.string(),
});

/** Raw structured output expected from the Gemini humanize call. */
export const geminiHumanizeOutputSchema = z.object({
  rewrittenText: z.string().min(1),
  changes: z.array(humanizerChangeSchema),
});

/** Deterministic text statistics attached to a humanization result. */
export const humanizerStatsSchema = z.object({
  wordCount: z.number().int(),
  sentenceCount: z.number().int(),
  avgWordsPerSentence: z.number(),
  sentenceLengthVariation: z.number(),
});

/** Before/after deterministic statistics for the metric comparison UI. */
export const statsComparisonSchema = z.object({
  before: humanizerStatsSchema,
  after: humanizerStatsSchema,
});

/** Fully calibrated humanization result returned by `/api/humanize`. */
export const humanizeResultSchema = z.object({
  inputType: humanizerInputTypeSchema,
  fileName: z.string().nullable(),
  language: humanizerLanguageSchema,
  tone: humanizerToneSchema,
  intensity: humanizerIntensitySchema,
  rewrittenText: z.string(),
  changes: z.array(humanizerChangeSchema),
  statsComparison: statsComparisonSchema,
  warnings: z.array(z.string()),
  modelUsed: z.string(),
  disclaimer: z.string(),
});

/** Standard success envelope for the `/api/humanize` response. */
export const humanizeApiResponseSchema = z.object({
  success: z.literal(true),
  message: z.string(),
  data: humanizeResultSchema,
});

/** Shown in the UI and returned with every humanization result. */
export const HUMANIZER_DISCLAIMER =
  'Humanization improves natural rhythm and readability, but it does NOT guarantee bypassing third-party AI detectors.';