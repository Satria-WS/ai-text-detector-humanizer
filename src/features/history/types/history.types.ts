/**
 * Domain TypeScript types for the history feature.
 *
 * UI components consume these clean domain types and never see raw Prisma
 * `*Json` string columns.
 */
import type { z } from 'zod';
import type {
  deleteRecordInputSchema,
  historyChangeSchema,
  historyDetectionConfidenceSchema,
  historyDetectionLabelSchema,
  historyFlaggedParagraphSchema,
  historyInputTypeSchema,
  historyIntensitySchema,
  historyLanguageSchema,
  historyRecordTypeSchema,
  historySignalDirectionSchema,
  historySignalSchema,
  historyTextStatsSchema,
  historyToneSchema,
  saveDetectionInputSchema,
  saveHumanizationInputSchema,
} from '../schemas/history-schema';

export type HistoryRecordType = z.infer<typeof historyRecordTypeSchema>;
export type HistoryInputType = z.infer<typeof historyInputTypeSchema>;
export type HistoryDetectionLabel = z.infer<typeof historyDetectionLabelSchema>;
export type HistoryDetectionConfidence = z.infer<typeof historyDetectionConfidenceSchema>;
export type HistorySignalDirection = z.infer<typeof historySignalDirectionSchema>;
export type HistorySignal = z.infer<typeof historySignalSchema>;
export type HistoryFlaggedParagraph = z.infer<typeof historyFlaggedParagraphSchema>;
export type HistoryTextStats = z.infer<typeof historyTextStatsSchema>;
export type HistoryLanguage = z.infer<typeof historyLanguageSchema>;
export type HistoryTone = z.infer<typeof historyToneSchema>;
export type HistoryIntensity = z.infer<typeof historyIntensitySchema>;
export type HistoryChange = z.infer<typeof historyChangeSchema>;

export type SaveDetectionInput = z.infer<typeof saveDetectionInputSchema>;
export type SaveHumanizationInput = z.infer<typeof saveHumanizationInputSchema>;
export type DeleteRecordInput = z.infer<typeof deleteRecordInputSchema>;

/** Clean domain representation of a saved DetectionRecord. */
export interface HistoryDetectionItem {
  id: string;
  inputType: HistoryInputType;
  fileName: string | null;
  wordCount: number;
  score: number;
  label: HistoryDetectionLabel;
  confidence: HistoryDetectionConfidence;
  summary: string;
  signals: HistorySignal[];
  flaggedParagraphs: HistoryFlaggedParagraph[];
  stats: HistoryTextStats;
  excerptPreview: string;
  analysisMethod: string;
  modelUsed: string;
  createdAt: string;
}

/** Clean domain representation of a saved HumanizationRecord. */
export interface HistoryHumanizationItem {
  id: string;
  sourceDetectionId: string | null;
  sourceDetection: {
    id: string;
    score: number;
    label: HistoryDetectionLabel;
  } | null;
  inputType: HistoryInputType;
  fileName: string | null;
  language: HistoryLanguage;
  tone: HistoryTone;
  intensity: HistoryIntensity;
  changes: HistoryChange[];
  warnings: string[];
  beforeStats: HistoryTextStats;
  afterStats: HistoryTextStats;
  inputPreview: string;
  outputPreview: string;
  modelUsed: string;
  createdAt: string;
}

/** Unified summary item displayed in the `/history` table. */
export interface HistoryListItem {
  id: string;
  recordType: HistoryRecordType;
  inputType: HistoryInputType;
  fileName: string | null;
  preview: string;
  score: number | null;
  label: HistoryDetectionLabel | null;
  tone: HistoryTone | null;
  intensity: HistoryIntensity | null;
  language: HistoryLanguage | null;
  wordCount: number;
  modelUsed: string;
  createdAt: string;
}

/** Discriminated union returned by `getHistoryById`. */
export type HistoryDetailRecord =
  | { recordType: 'detection'; record: HistoryDetectionItem }
  | { recordType: 'humanization'; record: HistoryHumanizationItem };

/** Paginated history response returned by `getHistory`. */
export interface PaginatedHistoryResult {
  items: HistoryListItem[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
