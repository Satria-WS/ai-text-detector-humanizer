/**
 * Server-side upload validation: size limits + magic-byte MIME sniffing.
 *
 * Never trust the browser-provided MIME type or file extension — inspect
 * the leading bytes of the actual file content instead.
 */

/** Maximum accepted upload size (4 MB, Vercel-compatible). */
export const MAX_FILE_SIZE_BYTES = 4 * 1024 * 1024;

/**
 * Error carrying an HTTP status code so route handlers can map it
 * directly to a response (400 invalid type, 413 too large, etc.).
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(message: string, status: number, code: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

/** Magic bytes: `%PDF` (0x25 0x50 0x44 0x46). */
const PDF_MAGIC = [0x25, 0x50, 0x44, 0x46];

/** Magic bytes: ZIP local file header `PK` (0x50 0x4B). */
const ZIP_MAGIC = [0x50, 0x4b];

/**
 * ASCII signature of the Word document part inside a DOCX (ZIP) archive.
 * The ZIP/OPC spec mandates forward slashes; real DOCX writers (Word,
 * Google Docs, LibreOffice) always comply.
 */
const DOCX_WORD_SIGNATURE = 'word/';

function startsWithMagic(bytes: Uint8Array, magic: number[]): boolean {
  if (bytes.length < magic.length) return false;
  return magic.every((byte, index) => bytes[index] === byte);
}

/**
 * DOCX files are ZIP archives whose entry names are stored uncompressed in
 * the local file headers, so scanning for the "word/" ASCII signature is a
 * reliable lightweight check that the ZIP actually contains a Word document.
 */
function containsWordSignature(buffer: Buffer): boolean {
  return buffer.includes(Buffer.from(DOCX_WORD_SIGNATURE, 'ascii'));
}

export interface ValidatedDocument {
  inputType: 'PDF' | 'DOCX';
  buffer: Buffer;
}

/**
 * Validate an uploaded document file:
 * 1. Reject empty files and files larger than {@link MAX_FILE_SIZE_BYTES}.
 * 2. Sniff magic bytes to determine the real document type.
 *
 * Throws {@link ApiError} with HTTP status metadata:
 * - `413` when the file is too large.
 * - `400` when the file is empty or not a valid PDF/DOCX.
 */
export async function validateDocumentFile(file: File): Promise<ValidatedDocument> {
  if (file.size === 0) {
    throw new ApiError('Uploaded file is empty.', 400, 'EMPTY_FILE');
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new ApiError(
      'File is too large. Maximum allowed size is 4 MB.',
      413,
      'FILE_TOO_LARGE',
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  if (startsWithMagic(buffer, PDF_MAGIC)) {
    return { inputType: 'PDF', buffer };
  }

  if (startsWithMagic(buffer, ZIP_MAGIC)) {
    if (containsWordSignature(buffer)) {
      return { inputType: 'DOCX', buffer };
    }
    throw new ApiError(
      'The uploaded ZIP file does not contain a Word document.',
      400,
      'INVALID_FILE_TYPE',
    );
  }

  throw new ApiError(
    'Unsupported file type. Only PDF and DOCX documents are accepted.',
    400,
    'INVALID_FILE_TYPE',
  );
}