/**
 * Inferred TypeScript types for the AI-detector feature.
 *
 * Client-safe: derived purely from the shared Zod schemas.
 */
import type { z } from 'zod';
import type {
  detectionConfidenceSchema,
  detectionInputTypeSchema,
  detectionLabelSchema,
  detectionResultSchema,
  detectionSignalSchema,
  detectionStatsSchema,
  flaggedParagraphSchema,
  signalDirectionSchema,
} from '../schemas/detection-schema';

export type DetectionLabel = z.infer<typeof detectionLabelSchema>;
export type DetectionConfidence = z.infer<typeof detectionConfidenceSchema>;
export type DetectionInputType = z.infer<typeof detectionInputTypeSchema>;
export type SignalDirection = z.infer<typeof signalDirectionSchema>;
export type DetectionSignal = z.infer<typeof detectionSignalSchema>;
export type FlaggedParagraph = z.infer<typeof flaggedParagraphSchema>;
export type DetectionStats = z.infer<typeof detectionStatsSchema>;
export type DetectionResult = z.infer<typeof detectionResultSchema>;