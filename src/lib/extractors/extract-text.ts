/**
 * Request-level text extraction dispatcher.
 *
 * Accepts either:
 * - `application/json` bodies shaped as `{ text }`
 * - `multipart/form-data` bodies containing a `file` field (PDF or DOCX)
 *
 * Routes the document through the magic-byte validator and the matching
 * extractor, returning a normalized result for downstream features.
 */
import { ApiError, validateDocumentFile } from '@/lib/file-validator';
import { extractTextFromDocx } from '@/lib/extractors/docx-extractor';
import { extractTextFromPdf } from '@/lib/extractors/pdf-extractor';

export interface ExtractedDocument {
  inputType: 'TEXT' | 'PDF' | 'DOCX';
  fileName: string | null;
  text: string;
}

/**
 * Extract and normalize text from a JSON request body `{ text }`.
 */
async function extractFromJson(request: Request): Promise<ExtractedDocument> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new ApiError('Request body is not valid JSON.', 400, 'INVALID_JSON');
  }

  const text = (body as { text?: unknown })?.text;
  if (typeof text !== 'string' || text.trim().length === 0) {
    throw new ApiError('Field "text" is required and must be a non-empty string.', 400, 'MISSING_TEXT');
  }

  return { inputType: 'TEXT', fileName: null, text: text.trim() };
}

/**
 * Extract text from a multipart/form-data request containing a `file` field.
 */
async function extractFromFormData(request: Request): Promise<ExtractedDocument> {
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    throw new ApiError('Request body is not valid multipart form data.', 400, 'INVALID_FORM_DATA');
  }

  const file = formData.get('file');
  if (!(file instanceof File)) {
    throw new ApiError('Form field "file" is required.', 400, 'MISSING_FILE');
  }

  const { inputType, buffer } = await validateDocumentFile(file);
  const text =
    inputType === 'PDF'
      ? await extractTextFromPdf(buffer)
      : await extractTextFromDocx(buffer);

  return { inputType, fileName: file.name || null, text };
}

/**
 * Extract normalized text from an incoming API request, supporting both
 * JSON (`{ text }`) and multipart form-data (`file`) payloads.
 *
 * Throws {@link ApiError} with HTTP status metadata on invalid input.
 */
export async function extractTextFromRequest(request: Request): Promise<ExtractedDocument> {
  const contentType = request.headers.get('content-type') ?? '';

  let extracted: ExtractedDocument;
  if (contentType.includes('application/json')) {
    extracted = await extractFromJson(request);
  } else if (contentType.includes('multipart/form-data')) {
    extracted = await extractFromFormData(request);
  } else {
    throw new ApiError(
      'Unsupported content type. Send application/json or multipart/form-data.',
      400,
      'UNSUPPORTED_CONTENT_TYPE',
    );
  }

  if (extracted.text.trim().length === 0) {
    throw new ApiError('No readable text could be extracted from the request.', 400, 'EMPTY_TEXT');
  }

  return extracted;
}