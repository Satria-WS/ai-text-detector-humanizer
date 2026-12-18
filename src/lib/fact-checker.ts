/**
 * Fact preservation checker for the humanizer.
 *
 * Extracts "hard facts" (numbers, years, percentages, URLs) from the
 * original text and verifies they still appear in the rewritten text.
 * Pure TypeScript — deterministic, no side effects.
 */

/** URLs (http/https). */
const URL_PATTERN = /https?:\/\/[^\s<>"')\]]+/g;

/** Percentages, e.g. "45%", "12,5 %", "3.14%". */
const PERCENT_PATTERN = /\b\d+(?:[.,]\d+)?\s?%/g;

/** 4-digit years in a plausible range (1800–2099). */
const YEAR_PATTERN = /\b(?:1[89]\d{2}|20\d{2})\b/g;

/**
 * General numbers with 2+ digits or decimals (e.g. "1,250", "3.14", "99").
 * Single isolated digits are ignored to avoid noise.
 */
const NUMBER_PATTERN = /\b\d{2,}(?:[.,]\d+)*\b|\b\d+[.,]\d+\b/g;

interface FactToken {
  /** The raw token as it appears in the source text. */
  token: string;
  /** Human-readable category for the warning message. */
  category: 'URL' | 'percentage' | 'year' | 'number';
}

/**
 * Extract unique fact tokens from a text, categorized.
 * Tokens already matched by a more specific pattern (URL / percentage /
 * year) are not reported again as generic numbers.
 */
function extractFactTokens(text: string): FactToken[] {
  const tokens: FactToken[] = [];
  const seen = new Set<string>();

  const collect = (pattern: RegExp, category: FactToken['category']) => {
    for (const match of text.matchAll(pattern)) {
      // Strip trailing sentence punctuation (e.g. a URL at the end of a sentence).
      const token = match[0].trim().replace(/[.,;:!?]+$/, '');
      if (!token || seen.has(token)) continue;
      seen.add(token);
      tokens.push({ token, category });
    }
  };

  collect(URL_PATTERN, 'URL');
  collect(PERCENT_PATTERN, 'percentage');
  collect(YEAR_PATTERN, 'year');

  // Generic numbers: scan a copy of the text with percentages and years
  // removed, so those tokens are not reported twice.
  const stripped = text
    .replace(PERCENT_PATTERN, ' ')
    .replace(YEAR_PATTERN, ' ');
  for (const match of stripped.matchAll(NUMBER_PATTERN)) {
    const token = match[0].trim();
    if (!token || seen.has(token)) continue;
    seen.add(token);
    tokens.push({ token, category: 'number' });
  }

  return tokens;
}

/**
 * Check whether a fact token still appears in the rewritten text.
 * Numbers are compared with punctuation-normalized variants so that
 * "1,250" still matches "1250" and vice versa.
 */
function isFactPresent(token: string, rewrittenText: string): boolean {
  if (rewrittenText.includes(token)) return true;

  // Punctuation-normalized comparison for numeric tokens.
  const normalize = (value: string) => value.replace(/[.,\s%]/g, '');
  const normalizedToken = normalize(token);
  if (normalizedToken.length === 0) return true;

  return normalize(rewrittenText).includes(normalizedToken);
}

/**
 * Compare the original text against the rewritten text and return warning
 * strings for every fact token (numbers, years, percentages, URLs) present
 * in the original but missing from the rewrite.
 *
 * Returns an empty array when all facts are preserved.
 */
export function findMissingFacts(originalText: string, rewrittenText: string): string[] {
  const tokens = extractFactTokens(originalText);
  const warnings: string[] = [];

  for (const { token, category } of tokens) {
    if (!isFactPresent(token, rewrittenText)) {
      warnings.push(`Missing ${category.toLowerCase()}: "${token}"`);
    }
  }

  return warnings;
}