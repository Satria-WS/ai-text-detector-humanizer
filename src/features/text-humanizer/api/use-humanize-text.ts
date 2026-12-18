/**
 * Client-side TanStack Query mutation hook for POST /api/humanize.
 */
'use client';

import { useMutation } from '@tanstack/react-query';
import { postApi } from '@/lib/api-client';
import {
  humanizeApiResponseSchema,
} from '../schemas/humanizer-schema';
import type {
  HumanizeOptions,
  HumanizeResult,
} from '../types/humanizer.types';

/** Either raw text or an uploaded PDF/DOCX file, plus rewrite options. */
export type HumanizeTextInput = {
  text: string;
  options?: Partial<HumanizeOptions>;
  focusExcerpts?: string[];
};

export type HumanizeFileInput = {
  file: File;
  options?: Partial<HumanizeOptions>;
};

export type HumanizeContentInput = HumanizeTextInput | HumanizeFileInput;

/** Append defined option fields to a FormData payload. */
function appendOptions(formData: FormData, options?: Partial<HumanizeOptions>) {
  if (!options) return;
  if (options.language !== undefined) formData.append('language', options.language);
  if (options.tone !== undefined) formData.append('tone', options.tone);
  if (options.intensity !== undefined) formData.append('intensity', options.intensity);
  if (options.preserveFacts !== undefined) {
    formData.append('preserveFacts', String(options.preserveFacts));
  }
}

/**
 * Run a humanization pass against `/api/humanize`.
 *
 * Accepts `{ text, options?, focusExcerpts? }` (sent as JSON) or
 * `{ file, options? }` (sent as multipart form-data). Throws
 * {@link ApiClientError} with the server's message, status, and code on
 * failure.
 */
export function useHumanizeText() {
  return useMutation({
    mutationFn: async (input: HumanizeContentInput): Promise<HumanizeResult> => {
      let payload: unknown;

      if ('file' in input) {
        const formData = new FormData();
        formData.append('file', input.file);
        appendOptions(formData, input.options);
        payload = await postApi<unknown>('/api/humanize', formData);
      } else {
        payload = await postApi<unknown>('/api/humanize', {
          text: input.text,
          options: input.options,
          focusExcerpts: input.focusExcerpts,
        });
      }

      return humanizeApiResponseSchema.parse(payload).data;
    },
  });
}