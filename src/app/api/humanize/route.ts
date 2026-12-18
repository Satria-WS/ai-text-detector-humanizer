/**
 * POST /api/humanize — style rewrite / text humanizer.
 *
 * Accepts JSON `{ text, options?, focusExcerpts? }` or multipart form-data
 * `{ file, language, tone, intensity, preserveFacts }`, extracts and
 * validates the text, then runs exactly one Gemini humanization call.
 *
 * Deviation (same as /api/detect): `export const runtime = 'nodejs'` is
 * omitted — it is rejected by `nextConfig.cacheComponents` in Next.js 16.5.3
 * (Node is the default runtime anyway).
 */
import { z } from 'zod';
import { ApiError as GenAiApiError } from '@google/genai';
import { env } from '@/config/env';
import { ApiError } from '@/lib/file-validator';
import { extractTextFromRequest } from '@/lib/extractors/extract-text';
import { computeTextStats } from '@/lib/text-stats';
import {
  HUMANIZER_DISCLAIMER,
  humanizeResultSchema,
  humanizeTextInputSchema,
  humanizeOptionsSchema,
} from '@/features/text-humanizer/schemas/humanizer-schema';
import { humanizeWithGemini } from '@/features/text-humanizer/server/gemini-humanizer';

/** MVP word-count guardrail to protect the Gemini Free Tier quota. */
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

  console.error('[api/humanize] Unexpected error:', error);
  return Response.json(
    {
      success: false,
      message: 'An unexpected error occurred while rewriting the text.',
      code: 'INTERNAL_ERROR',
    },
    { status: 500 },
  );
}

/** Parse rewrite options from multipart form fields (all optional). */
function parseFormOptions(formData: FormData): z.infer<typeof humanizeOptionsSchema> {
  const preserveFactsRaw = formData.get('preserveFacts');
  return humanizeOptionsSchema.parse({
    language: formData.get('language') ?? undefined,
    tone: formData.get('tone') ?? undefined,
    intensity: formData.get('intensity') ?? undefined,
    preserveFacts:
      preserveFactsRaw === null ? undefined : preserveFactsRaw === 'true',
  });
}

interface ParsedHumanizeRequest {
  text: string;
  inputType: 'TEXT' | 'PDF' | 'DOCX';
  fileName: string | null;
  options: z.infer<typeof humanizeOptionsSchema>;
  focusExcerpts?: string[];
}

/** Parse and validate the incoming request (JSON or multipart). */
async function parseRequest(request: Request): Promise<ParsedHumanizeRequest> {
  const contentType = request.headers.get('content-type') ?? '';

  if (contentType.includes('application/json')) {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new ApiError('Request body is not valid JSON.', 400, 'INVALID_JSON');
    }

    const parsed = humanizeTextInputSchema.parse(body);
    const options = humanizeOptionsSchema.parse(parsed.options ?? {});
    return {
      text: parsed.text,
      inputType: 'TEXT',
      fileName: null,
      options,
      focusExcerpts: parsed.focusExcerpts,
    };
  }

  if (contentType.includes('multipart/form-data')) {
    // Clone before extraction so the options fields can be read afterwards
    // (the request body can only be consumed once).
    const clone = request.clone();
    const extracted = await extractTextFromRequest(request);
    const formData = await clone.formData();
    return {
      text: extracted.text,
      inputType: extracted.inputType,
      fileName: extracted.fileName,
      options: parseFormOptions(formData),
    };
  }

  throw new ApiError(
    'Unsupported content type. Send application/json or multipart/form-data.',
    400,
    'UNSUPPORTED_CONTENT_TYPE',
  );
}

export async function POST(request: Request): Promise<Response> {
  try {
    // 1. Parse & validate the request (JSON or multipart, magic-byte checked).
    const parsed = await parseRequest(request);

    // 2. MVP word-count guardrail.
    const beforeStats = computeTextStats(parsed.text);
    if (beforeStats.wordCount > MAX_WORD_COUNT) {
      throw new ApiError(
        `Text is too long. Maximum ${MAX_WORD_COUNT} words per request (received ${beforeStats.wordCount}).`,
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

    // 3. Single Gemini humanization call (stats + fact warnings computed locally).
    const output = await humanizeWithGemini({
      text: parsed.text,
      options: parsed.options,
      focusExcerpts: parsed.focusExcerpts,
    });

    // 4. Validate the fully assembled result before responding.
    const result = humanizeResultSchema.parse({
      inputType: parsed.inputType,
      fileName: parsed.fileName,
      language: parsed.options.language,
      tone: parsed.options.tone,
      intensity: parsed.options.intensity,
      rewrittenText: output.rewrittenText,
      changes: output.changes,
      statsComparison: {
        before: output.beforeStats,
        after: output.afterStats,
      },
      warnings: output.warnings,
      modelUsed: env.GEMINI_HUMANIZE_MODEL,
      disclaimer: HUMANIZER_DISCLAIMER,
    });

    return Response.json({
      success: true,
      message: 'Humanization completed.',
      data: result,
    });
  } catch (error) {
    return toErrorResponse(error);
  }
}