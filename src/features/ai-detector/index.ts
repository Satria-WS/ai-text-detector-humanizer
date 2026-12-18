/**
 * Public API of the `ai-detector` feature.
 *
 * Client-safe exports ONLY — never re-export anything from `server/`.
 */
export { DetectorPanel } from './components/detector-panel';
export type { DetectorPanelProps } from './components/detector-panel';
export { ScoreGauge } from './components/score-gauge';
export type { ScoreGaugeProps } from './components/score-gauge';
export { SignalList } from './components/signal-list';
export type { SignalListProps } from './components/signal-list';
export { FlaggedParagraphs } from './components/flagged-paragraphs';
export type { FlaggedParagraphsProps } from './components/flagged-paragraphs';
export { useDetectContent } from './api/use-detect-content';
export type { DetectContentInput } from './api/use-detect-content';
export {
  DETECTION_DISCLAIMER,
  detectApiResponseSchema,
  detectionResultSchema,
} from './schemas/detection-schema';
export type {
  DetectionConfidence,
  DetectionInputType,
  DetectionLabel,
  DetectionResult,
  DetectionSignal,
  DetectionStats,
  FlaggedParagraph,
  SignalDirection,
} from './types/detection.types';