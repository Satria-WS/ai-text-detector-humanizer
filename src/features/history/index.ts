/**
 * Public API of the `history` feature.
 *
 * Client-safe exports ONLY — never re-export anything from `server/`.
 */
export { HistoryTable } from './components/history-table';
export type { HistoryTableProps } from './components/history-table';
export { HistoryDetailCard } from './components/history-detail-card';
export type { HistoryDetailCardProps } from './components/history-detail-card';
export {
  deleteRecordInputSchema,
  historyRecordTypeSchema,
  saveDetectionInputSchema,
  saveHumanizationInputSchema,
} from './schemas/history-schema';
export type {
  DeleteRecordInput,
  HistoryChange,
  HistoryDetailRecord,
  HistoryDetectionConfidence,
  HistoryDetectionItem,
  HistoryDetectionLabel,
  HistoryFlaggedParagraph,
  HistoryHumanizationItem,
  HistoryInputType,
  HistoryIntensity,
  HistoryLanguage,
  HistoryListItem,
  HistoryRecordType,
  HistorySignal,
  HistorySignalDirection,
  HistoryTextStats,
  HistoryTone,
  PaginatedHistoryResult,
  SaveDetectionInput,
  SaveHumanizationInput,
} from './types/history.types';
