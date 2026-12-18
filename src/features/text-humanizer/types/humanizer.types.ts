/**
 * Inferred TypeScript types for the text-humanizer feature.
 *
 * Client-safe: derived purely from the shared Zod schemas.
 */
import type { z } from 'zod';
import type {
  geminiHumanizeOutputSchema,
  humanizeOptionsSchema,
  humanizeResultSchema,
  humanizerChangeSchema,
  humanizerInputTypeSchema,
  humanizerIntensitySchema,
  humanizerLanguageSchema,
  humanizerStatsSchema,
  humanizerToneSchema,
  statsComparisonSchema,
} from '../schemas/humanizer-schema';

export type HumanizerLanguage = z.infer<typeof humanizerLanguageSchema>;
export type HumanizerTone = z.infer<typeof humanizerToneSchema>;
export type HumanizerIntensity = z.infer<typeof humanizerIntensitySchema>;
export type HumanizerInputType = z.infer<typeof humanizerInputTypeSchema>;
export type HumanizeOptions = z.infer<typeof humanizeOptionsSchema>;
export type HumanizerChange = z.infer<typeof humanizerChangeSchema>;
export type GeminiHumanizeOutput = z.infer<typeof geminiHumanizeOutputSchema>;
export type HumanizerStats = z.infer<typeof humanizerStatsSchema>;
export type StatsComparison = z.infer<typeof statsComparisonSchema>;
export type HumanizeResult = z.infer<typeof humanizeResultSchema>;