/**
 * Shared Zod schemas for the AI-detector feature.
 *
 * Client-safe: no server-only imports. Used by the `/api/detect` route
 * handler (server) and the client mutation hook / UI components.
 */
import { z } from 'zod';

/** Calibrated verdict derived from the 0–100 score. */
export const detectionLabelSchema = z.enum([
  'LIKELY_HUMAN',
  'MIXED',
  'LIKELY_AI',
]);

/** Confidence tier derived from the analyzed word count. */
export const detectionConfidenceSchema = z.enum(['LOW', 'MEDIUM', 'HIGH']);

/** Source of the analyzed content. */
export const detectionInputTypeSchema = z.enum(['TEXT', 'PDF', 'DOCX']);

/** Whether a signal points toward AI-generated or human-written text. */
export const signalDirectionSchema = z.enum([
  'AI_LIKE',
  'HUMAN_LIKE',
  'NEUTRAL',
]);

/** JSON request body for text-based detection. */
export const detectTextInputSchema = z.object({
  text: z.string().trim().min(1, 'Text is required.'),
});

/** A single heuristic/LLM signal explaining part of the verdict. */
export const detectionSignalSchema = z.object({
  name: z.string(),
  description: z.string(),
  direction: signalDirectionSchema,
});

/** A paragraph (or excerpt) that contributed to the AI-likeness score. */
export const flaggedParagraphSchema = z.object({
  excerpt: z.string(),
  reason: z.string(),
});

/** Raw structured output expected from the Gemini detection call. */
export const geminiDetectionOutputSchema = z.object({
  score: z.number().int().min(0).max(100),
  summary: z.string().min(1),
  signals: z.array(detectionSignalSchema).min(1),
  flaggedParagraphs: z.array(flaggedParagraphSchema),
});

/** Deterministic text statistics attached to a detection result. */
export const detectionStatsSchema = z.object({
  wordCount: z.number().int(),
  sentenceCount: z.number().int(),
  avgWordsPerSentence: z.number(),
  sentenceLengthVariation: z.number(),
});

/** Fully calibrated detection result returned by `/api/detect`. */
export const detectionResultSchema = z.object({
  inputType: detectionInputTypeSchema,
  fileName: z.string().nullable(),
  wordCount: z.number().int(),
  score: z.number().int().min(0).max(100),
  label: detectionLabelSchema,
  confidence: detectionConfidenceSchema,
  summary: z.string(),
  signals: z.array(detectionSignalSchema),
  flaggedParagraphs: z.array(flaggedParagraphSchema),
  stats: detectionStatsSchema,
  analysisMethod: z.string(),
  modelUsed: z.string(),
  disclaimer: z.string(),
});

/** Standard success envelope for the `/api/detect` response. */
export const detectApiResponseSchema = z.object({
  success: z.literal(true),
  message: z.string(),
  data: detectionResultSchema,
});

/** Shown in the UI and returned with every detection result. */
export const DETECTION_DISCLAIMER =
  'AI detection is probabilistic and heuristic-based. This result is an estimate, not definitive proof of AI generation.';