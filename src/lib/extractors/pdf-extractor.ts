/**
 * PDF text extraction via unpdf (server-side, Node.js runtime only).
 */
import { extractText } from 'unpdf';

/**
 * Extract plain text from a PDF buffer.
 *
 * Throws a clear error when the PDF contains no readable text, which
 * typically means it is a scanned image PDF (OCR would be required).
 */
export async function extractTextFromPdf(buffer: Buffer): Promise<string> {
  let result;
  try {
    result = await extractText(new Uint8Array(buffer), { mergePages: true });
  } catch {
    throw new Error('Failed to read the PDF file. The document may be corrupted or password-protected.');
  }

  const text = result.text.replace(/\r\n?/g, '\n').trim();
  if (text.length === 0) {
    throw new Error('PDF contains no readable text; likely a scanned image.');
  }

  return text;
}