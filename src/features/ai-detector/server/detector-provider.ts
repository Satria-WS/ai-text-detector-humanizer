/**
 * Port interface for swappable AI detectors.
 *
 * The `/api/detect` route depends only on this interface, so the Gemini
 * adapter can be replaced (or a second detector added) without touching
 * the route handler.
 */
import 'server-only';
import type { CoreTextStats } from '@/lib/text-stats';
import type {
  DetectionConfidence,
  DetectionLabel,
  DetectionSignal,
  FlaggedParagraph,
} from '../types/detection.types';

/** Normalized input handed to a detector implementation. */
export interface DetectorInput {
  /** Extracted, normalized text to analyze. */
  text: string;
  /** Deterministic statistics computed before the LLM call. */
  stats: CoreTextStats;
}

/** Calibrated analysis returned by a detector implementation. */
export interface DetectorAnalysis {
  /** AI-likeness score, 0–100. */
  score: number;
  /** Label calibrated server-side from the score. */
  label: DetectionLabel;
  /** Confidence tier calibrated from the word count. */
  confidence: DetectionConfidence;
  /** Short human-readable explanation of the verdict. */
  summary: string;
  /** Heuristic/LLM signals supporting the verdict. */
  signals: DetectionSignal[];
  /** Paragraph excerpts that drove the score. */
  flaggedParagraphs: FlaggedParagraph[];
}

/** Contract every detector adapter must implement. */
export interface DetectorProvider {
  /** Human-readable identifier (e.g. `gemini:gemini-3.5-flash-lite`). */
  readonly name: string;
  /** Run a single detection pass. Implementations must make exactly one LLM call. */
  analyze(input: DetectorInput): Promise<DetectorAnalysis>;
}