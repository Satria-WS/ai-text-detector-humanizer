/**
 * POST /api/detect — AI content detection.
 *
 * Accepts JSON `{ text }` or multipart form-data `{ file }` (PDF/DOCX),
 * extracts and validates the text, computes deterministic stats, then runs
 * exactly one Gemini detection call via the DetectorProvider port.
 */
import { z } from 'zod';
import { ApiError as GenAiApiError } from '@google/genai';
import { env } from '@/config/env';
import { ApiError } from '@/lib/file-validator';
import { extractTextFromRequest } from '@/lib/extractors/extract-text';
import { computeTextStats } from '@/lib/text-stats';
import {
  DETECTION_DISCLAIMER,
  detectionResultSchema,
} from '@/features/ai-detector/schemas/detection-schema';
import { geminiDetector } from '@/features/ai-detector/server/gemini-detector';

/** MVP word-count guardrails to protect the Gemini Free Tier quota. */
const MIN_WORD_COUNT = 50;
const MAX_WORD_COUNT = 2000;

/** Map any thrown error to a standardized JSON error response. */
function toErrorResponse(error: unknown): Response {
  // Validation / extraction errors carrying HTTP status metadata.
  if (error instanceof ApiError) {
    return Response.json(
      { success: false, message: error.message, code: error.code },
      { status: error.status },
    );
  }

  // Zod validation failures (request body or model output).
  if (error instanceof z.ZodError) {
    return Response.json(
      {
        success: false,
        message: 'Validation failed.',
        code: 'VALIDATION_ERROR',
        errors: error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  // Gemini API errors: surface quota / overload / auth states clearly.
  if (error instanceof GenAiApiError) {
    if (error.status === 401 || error.status === 403) {
      return Response.json(
        {
          success: false,
          message:
            'Gemini API key is missing or invalid. Set GEMINI_API_KEY in .env.',
          code: 'GEMINI_AUTH_FAILED',
        },
        { status: 502 },
      );
    }
    if (error.status === 429) {
      return Response.json(
        {
          success: false,
          message:
            'Gemini quota exceeded (Free Tier rate limit). Please wait a minute and try again.',
          code: 'GEMINI_QUOTA_EXCEEDED',
        },
        { status: 429 },
      );
    }
    if (error.status === 503) {
      return Response.json(
        {
          success: false,
          message:
            'Gemini service is temporarily overloaded. Please try again shortly.',
          code: 'GEMINI_SERVICE_BUSY',
        },
        { status: 503 },
      );
    }
  }

  console.error('[api/detect] Unexpected error:', error);
  return Response.json(
    {
      success: false,
      message: 'An unexpected error occurred while analyzing the text.',
      code: 'INTERNAL_ERROR',
    },
    { status: 500 },
  );
}

export async function POST(request: Request): Promise<Response> {
  try {
    // 1. Extract & normalize text (JSON or multipart, magic-byte validated).
    const extracted = await extractTextFromRequest(request);

    // 2. Deterministic stats + MVP word-count guardrails.
    const stats = computeTextStats(extracted.text);

    if (stats.wordCount < MIN_WORD_COUNT) {
      throw new ApiError(
        `Text is too short for reliable detection. Minimum ${MIN_WORD_COUNT} words (received ${stats.wordCount}).`,
        400,
        'TEXT_TOO_SHORT',
      );
    }
    if (stats.wordCount > MAX_WORD_COUNT) {
      throw new ApiError(
        `Text is too long. Maximum ${MAX_WORD_COUNT} words per request (received ${stats.wordCount}).`,
        400,
        'TEXT_TOO_LONG',
      );
    }

    // Fail fast with a clear message when the Gemini key is not configured.
    if (!env.GEMINI_API_KEY) {
      throw new ApiError(
        'Gemini API key is missing. Set GEMINI_API_KEY in .env.',
        502,
        'GEMINI_AUTH_FAILED',
      );
    }

    // 3. Single Gemini detection call through the DetectorProvider port.
    const analysis = await geminiDetector.analyze({
      text: extracted.text,
      stats,
    });

    // 4. Validate the fully calibrated result before responding.
    const result = detectionResultSchema.parse({
      inputType: extracted.inputType,
      fileName: extracted.fileName,
      wordCount: stats.wordCount,
      score: analysis.score,
      label: analysis.label,
      confidence: analysis.confidence,
      summary: analysis.summary,
      signals: analysis.signals,
      flaggedParagraphs: analysis.flaggedParagraphs,
      stats,
      analysisMethod: 'gemini-structured-output',
      modelUsed: env.GEMINI_DETECT_MODEL,
      disclaimer: DETECTION_DISCLAIMER,
    });

    return Response.json({
      success: true,
      message: 'Detection completed.',
      data: result,
    });
  } catch (error) {
    return toErrorResponse(error);
  }
}