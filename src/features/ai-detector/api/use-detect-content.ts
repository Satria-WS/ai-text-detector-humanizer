/**
 * Client-side TanStack Query mutation hook for POST /api/detect.
 */
'use client';

import { useMutation } from '@tanstack/react-query';
import { postApi } from '@/lib/api-client';
import {
  detectApiResponseSchema,
} from '../schemas/detection-schema';
import type { DetectionResult } from '../types/detection.types';

/** Either raw text or an uploaded PDF/DOCX file. */
export type DetectContentInput = { text: string } | { file: File };

/**
 * Run an AI-detection pass against `/api/detect`.
 *
 * Accepts `{ text }` (sent as JSON) or `{ file }` (sent as multipart
 * form-data). Throws {@link ApiClientError} with the server's message,
 * status, and code on failure.
 */
export function useDetectContent() {
  return useMutation({
    mutationFn: async (input: DetectContentInput): Promise<DetectionResult> => {
      let payload: unknown;

      if ('file' in input) {
        const formData = new FormData();
        formData.append('file', input.file);
        payload = await postApi<unknown>('/api/detect', formData);
      } else {
        payload = await postApi<unknown>('/api/detect', { text: input.text });
      }

      return detectApiResponseSchema.parse(payload).data;
    },
  });
}