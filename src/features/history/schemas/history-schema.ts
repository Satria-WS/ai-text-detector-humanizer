/**
 * Shared Zod schemas for the history feature.
 *
 * Client-safe: no server-only imports and no cross-feature imports.
 */
import { z } from 'zod';

export const historyRecordTypeSchema = z.enum(['detection', 'humanization']);

export const historyInputTypeSchema = z.enum(['TEXT', 'PDF', 'DOCX']);

export const historyDetectionLabelSchema = z.enum([
  'LIKELY_HUMAN',
  'MIXED',
  'LIKELY_AI',
]);

export const historyDetectionConfidenceSchema = z.enum(['LOW', 'MEDIUM', 'HIGH']);

export const historySignalDirectionSchema = z.enum([
  'AI_LIKE',
  'HUMAN_LIKE',
  'NEUTRAL',
]);

export const historySignalSchema = z.object({
  name: z.string(),
  description: z.string(),
  direction: historySignalDirectionSchema,
});

export const historyFlaggedParagraphSchema = z.object({
  excerpt: z.string(),
  reason: z.string(),
});

export const historyTextStatsSchema = z.object({
  wordCount: z.number().int().nonnegative(),
  sentenceCount: z.number().int().nonnegative(),
  avgWordsPerSentence: z.number().nonnegative(),
  sentenceLengthVariation: z.number().nonnegative(),
});

export const historyLanguageSchema = z.enum(['id', 'en']);

export const historyToneSchema = z.enum([
  'casual',
  'semi-formal',
  'formal-natural',
]);

export const historyIntensitySchema = z.enum(['light', 'medium', 'strong']);

export const historyChangeSchema = z.object({
  type: z.string(),
  description: z.string(),
});

/** Input payload for persisting a detection result (truncated preview only). */
export const saveDetectionInputSchema = z.object({
  inputType: historyInputTypeSchema,
  fileName: z.string().nullable().default(null),
  wordCount: z.number().int().nonnegative(),
  score: z.number().int().min(0).max(100),
  label: historyDetectionLabelSchema,
  confidence: historyDetectionConfidenceSchema,
  summary: z.string().trim().min(1, 'Summary is required.'),
  signals: z.array(historySignalSchema),
  flaggedParagraphs: z.array(historyFlaggedParagraphSchema),
  stats: historyTextStatsSchema,
  excerptText: z.string().trim().min(1, 'Excerpt text is required.'),
  analysisMethod: z.string().trim().min(1),
  modelUsed: z.string().trim().min(1),
});

/** Input payload for persisting a humanization result (truncated previews only). */
export const saveHumanizationInputSchema = z.object({
  sourceDetectionId: z.string().trim().min(1).nullable().optional(),
  inputType: historyInputTypeSchema,
  fileName: z.string().nullable().default(null),
  language: historyLanguageSchema,
  tone: historyToneSchema,
  intensity: historyIntensitySchema,
  changes: z.array(historyChangeSchema),
  warnings: z.array(z.string()),
  beforeStats: historyTextStatsSchema,
  afterStats: historyTextStatsSchema,
  inputText: z.string().trim().min(1, 'Input text is required.'),
  outputText: z.string().trim().min(1, 'Rewritten text is required.'),
  modelUsed: z.string().trim().min(1),
});

/** Input payload for deleting a detection or humanization record. */
export const deleteRecordInputSchema = z.object({
  id: z.string().trim().min(1, 'Record ID is required.'),
  recordType: historyRecordTypeSchema,
});
