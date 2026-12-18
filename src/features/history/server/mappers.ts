/**
 * Server-only Prisma row mappers for the history feature.
 *
 * Parses `*Json` string columns with `safeJsonParse` and normalizes legacy/seed
 * shapes so UI components never receive raw JSON strings.
 */
import 'server-only';
import type { DetectionRecord, HumanizationRecord } from '@prisma/client';
import { safeJsonParse } from '@/lib/utils';
import {
  historyDetectionConfidenceSchema,
  historyDetectionLabelSchema,
  historyFlaggedParagraphSchema,
  historyInputTypeSchema,
  historyIntensitySchema,
  historyLanguageSchema,
  historyTextStatsSchema,
  historyToneSchema,
} from '../schemas/history-schema';
import type {
  HistoryChange,
  HistoryDetectionItem,
  HistoryFlaggedParagraph,
  HistoryHumanizationItem,
  HistoryListItem,
  HistorySignal,
  HistorySignalDirection,
  HistoryTextStats,
} from '../types/history.types';

const DEFAULT_STATS: HistoryTextStats = {
  wordCount: 0,
  sentenceCount: 0,
  avgWordsPerSentence: 0,
  sentenceLengthVariation: 0,
};

function severityToDirection(severity: unknown): HistorySignalDirection {
  if (severity === 'high') return 'AI_LIKE';
  if (severity === 'low') return 'HUMAN_LIKE';
  return 'NEUTRAL';
}

function parseSignals(raw: string): HistorySignal[] {
  const parsed = safeJsonParse<unknown[]>(raw, []);
  if (!Array.isArray(parsed)) return [];

  return parsed
    .map((item): HistorySignal | null => {
      if (!item || typeof item !== 'object') return null;
      const record = item as Record<string, unknown>;

      // Standard structured output shape from `/api/detect`
      if (typeof record.name === 'string' && typeof record.description === 'string') {
        const direction =
          record.direction === 'AI_LIKE' ||
          record.direction === 'HUMAN_LIKE' ||
          record.direction === 'NEUTRAL'
            ? record.direction
            : 'NEUTRAL';
        return {
          name: record.name,
          description: record.description,
          direction,
        };
      }

      // Seed / legacy shape: { signal, detail, severity }
      if (typeof record.signal === 'string' && typeof record.detail === 'string') {
        return {
          name: record.signal,
          description: record.detail,
          direction: severityToDirection(record.severity),
        };
      }

      return null;
    })
    .filter((item): item is HistorySignal => item !== null);
}

function parseFlaggedParagraphs(raw: string): HistoryFlaggedParagraph[] {
  const parsed = safeJsonParse<unknown[]>(raw, []);
  if (!Array.isArray(parsed)) return [];

  return parsed
    .map((item) => historyFlaggedParagraphSchema.safeParse(item))
    .filter((res) => res.success)
    .map((res) => res.data);
}

function parseStats(raw: string): HistoryTextStats {
  const parsed = safeJsonParse<unknown>(raw, DEFAULT_STATS);
  const validated = historyTextStatsSchema.safeParse(parsed);
  return validated.success ? validated.data : DEFAULT_STATS;
}

function parseChanges(raw: string): HistoryChange[] {
  const parsed = safeJsonParse<unknown[]>(raw, []);
  if (!Array.isArray(parsed)) return [];

  return parsed
    .map((item): HistoryChange | null => {
      // Seed / legacy shape: string[]
      if (typeof item === 'string' && item.trim()) {
        return { type: 'Style rewrite', description: item };
      }
      if (!item || typeof item !== 'object') return null;
      const record = item as Record<string, unknown>;
      if (typeof record.type === 'string' && typeof record.description === 'string') {
        return { type: record.type, description: record.description };
      }
      return null;
    })
    .filter((item): item is HistoryChange => item !== null);
}

function parseWarnings(raw: string): string[] {
  const parsed = safeJsonParse<unknown[]>(raw, []);
  if (!Array.isArray(parsed)) return [];
  return parsed.filter((item): item is string => typeof item === 'string');
}

/** Map a Prisma `DetectionRecord` row to a clean `HistoryDetectionItem`. */
export function mapDetectionRecord(row: DetectionRecord): HistoryDetectionItem {
  const inputType = historyInputTypeSchema.catch('TEXT').parse(row.inputType);
  const label = historyDetectionLabelSchema.catch('MIXED').parse(row.label);
  const confidence = historyDetectionConfidenceSchema.catch('MEDIUM').parse(row.confidence);

  return {
    id: row.id,
    inputType,
    fileName: row.fileName,
    wordCount: row.wordCount,
    score: row.score,
    label,
    confidence,
    summary: row.summary,
    signals: parseSignals(row.signalsJson),
    flaggedParagraphs: parseFlaggedParagraphs(row.flaggedParagraphsJson),
    stats: parseStats(row.statsJson),
    excerptPreview: row.excerptPreview,
    analysisMethod: row.analysisMethod,
    modelUsed: row.modelUsed,
    createdAt: row.createdAt.toISOString(),
  };
}

type HumanizationRowWithSource = HumanizationRecord & {
  sourceDetection?: Pick<DetectionRecord, 'id' | 'score' | 'label'> | null;
};

/** Map a Prisma `HumanizationRecord` row to a clean `HistoryHumanizationItem`. */
export function mapHumanizationRecord(
  row: HumanizationRowWithSource,
): HistoryHumanizationItem {
  const inputType = historyInputTypeSchema.catch('TEXT').parse(row.inputType);
  const language = historyLanguageSchema.catch('id').parse(row.language);
  const tone = historyToneSchema.catch('semi-formal').parse(row.tone);
  const intensity = historyIntensitySchema.catch('medium').parse(row.intensity);

  return {
    id: row.id,
    sourceDetectionId: row.sourceDetectionId,
    sourceDetection: row.sourceDetection
      ? {
          id: row.sourceDetection.id,
          score: row.sourceDetection.score,
          label: historyDetectionLabelSchema
            .catch('MIXED')
            .parse(row.sourceDetection.label),
        }
      : null,
    inputType,
    fileName: row.fileName,
    language,
    tone,
    intensity,
    changes: parseChanges(row.changesJson),
    warnings: parseWarnings(row.warningsJson),
    beforeStats: parseStats(row.beforeStatsJson),
    afterStats: parseStats(row.afterStatsJson),
    inputPreview: row.inputPreview,
    outputPreview: row.outputPreview,
    modelUsed: row.modelUsed,
    createdAt: row.createdAt.toISOString(),
  };
}

/** Convert a mapped detection item into a unified `/history` list summary row. */
export function detectionToListItem(item: HistoryDetectionItem): HistoryListItem {
  return {
    id: item.id,
    recordType: 'detection',
    inputType: item.inputType,
    fileName: item.fileName,
    preview: item.excerptPreview,
    score: item.score,
    label: item.label,
    tone: null,
    intensity: null,
    language: null,
    wordCount: item.wordCount,
    modelUsed: item.modelUsed,
    createdAt: item.createdAt,
  };
}

/** Convert a mapped humanization item into a unified `/history` list summary row. */
export function humanizationToListItem(item: HistoryHumanizationItem): HistoryListItem {
  return {
    id: item.id,
    recordType: 'humanization',
    inputType: item.inputType,
    fileName: item.fileName,
    preview: item.outputPreview,
    score: null,
    label: null,
    tone: item.tone,
    intensity: item.intensity,
    language: item.language,
    wordCount: item.afterStats.wordCount,
    modelUsed: item.modelUsed,
    createdAt: item.createdAt,
  };
}
