/**
 * DOCX text extraction via mammoth (server-side, Node.js runtime only).
 */
import mammoth from 'mammoth';

/**
 * Normalize extracted raw text:
 * - Unify line endings.
 * - Collapse runs of spaces/tabs.
 * - Collapse 3+ consecutive blank lines into a single paragraph break.
 */
function normalizeWhitespace(text: string): string {
  return text
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/ ?\n ?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Extract plain text from a DOCX buffer.
 * Throws if the buffer is not a readable Word document.
 */
export async function extractTextFromDocx(buffer: Buffer): Promise<string> {
  let result;
  try {
    result = await mammoth.extractRawText({ buffer });
  } catch {
    throw new Error('Failed to read the DOCX file. The document may be corrupted.');
  }

  const text = normalizeWhitespace(result.value);
  if (text.length === 0) {
    throw new Error('The DOCX file contains no readable text.');
  }

  return text;
}